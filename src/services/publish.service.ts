import "server-only";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  affiliateLinks,
  contentPosts,
  mediaAssets,
  postTargets,
  products,
  publishLogs,
} from "@/db/schema";
import { goUrl, publicBaseUrl } from "@/lib/config";
import { IntegrationError, redact } from "@/lib/integrations/http";
import {
  socialAdapter,
  type AccountAuth,
  type PublishRequest,
} from "@/lib/integrations/social";
import { composeCaption } from "@/lib/sebar/captions";
import { MAX_PUBLISH_ATTEMPTS, type Platform } from "@/lib/sebar/constants";
import { localDate, startOfLocalDay } from "@/lib/sebar/format";
import { PLATFORM_LABEL } from "@/lib/sebar/labels";
import { mediaNeed } from "@/lib/sebar/targets";
import { getAccountAuth } from "./accounts.service";
import { notify, recordAudit } from "./audit.service";
import {
  creatorTimezone,
  dailyPostLimit,
  recomputeContentStatus,
} from "./content.service";
import { getSettings } from "./profile.service";

// What the worker should do with the job after one step.
export type JobOutcome = { kind: "done" } | { kind: "retry"; delayMs: number };
const DONE: JobOutcome = { kind: "done" };

// Waits between publish attempts (PRD: retry maksimal 3 kali). Tests shorten
// them with PUBLISH_RETRY_DELAYS_MS, e.g. "500,1000".
function retryDelays() {
  const custom = process.env.PUBLISH_RETRY_DELAYS_MS?.split(",")
    .map(Number)
    .filter((value) => value > 0);
  return custom?.length ? custom : [60_000, 300_000];
}
const pollDelay = () => (socialAdapter().mode === "mock" ? 1_500 : 15_000);
const MAX_POLLS = 80;
const DAY = 86_400_000;

async function loadTarget(targetId: string) {
  const [row] = await db
    .select({
      id: postTargets.id,
      userId: postTargets.userId,
      contentPostId: postTargets.contentPostId,
      platform: postTargets.platform,
      targetType: postTargets.targetType,
      idempotencyKey: postTargets.idempotencyKey,
      containerId: postTargets.containerId,
      status: postTargets.status,
      attempts: postTargets.attempts,
      scheduledAt: postTargets.scheduledAt,
      title: contentPosts.title,
      contentStatus: contentPosts.status,
      captionInstagram: contentPosts.captionInstagram,
      captionFacebook: contentPosts.captionFacebook,
      captionThreads: contentPosts.captionThreads,
      linkCode: affiliateLinks.redirectCode,
      mediaType: mediaAssets.type,
      mediaStatus: mediaAssets.status,
      mediaUrl: mediaAssets.publicUrl,
      productImages: products.imageUrls,
    })
    .from(postTargets)
    .innerJoin(contentPosts, eq(contentPosts.id, postTargets.contentPostId))
    .leftJoin(
      affiliateLinks,
      eq(affiliateLinks.id, contentPosts.affiliateLinkId),
    )
    .leftJoin(mediaAssets, eq(mediaAssets.id, contentPosts.mediaAssetId))
    .leftJoin(products, eq(products.id, contentPosts.productId))
    .where(eq(postTargets.id, targetId))
    .limit(1);
  return row ? { ...row, platform: row.platform as Platform } : null;
}
type TargetRow = NonNullable<Awaited<ReturnType<typeof loadTarget>>>;

const absolute = (url: string) =>
  /^https?:\/\//.test(url) ? url : `${publicBaseUrl()}${url}`;

function buildRequest(row: TargetRow): PublishRequest {
  const caption = {
    instagram: row.captionInstagram,
    facebook: row.captionFacebook,
    threads: row.captionThreads,
  }[row.platform];
  const video =
    row.mediaType === "video" && row.mediaStatus === "ready" && row.mediaUrl
      ? row.mediaUrl
      : null;
  const images = (row.productImages ?? []).map(absolute);
  const need = mediaNeed(row.platform, row.targetType);
  const useVideo = need === "video" || (need === "any" && video);
  const useImages =
    need === "image" || need === "images" || (need === "any" && !video);
  return {
    targetType: row.targetType,
    caption: composeCaption(caption),
    mediaUrl: useVideo ? video : useImages ? (images[0] ?? null) : null,
    mediaKind: useVideo ? "video" : useImages ? "image" : null,
    imageUrls: need === "images" ? images : [],
    linkUrl: row.linkCode ? goUrl(row.linkCode) : null,
    containerId: row.containerId,
    idempotencyKey: row.idempotencyKey,
    title: row.title,
  };
}

async function writeLog(
  row: TargetRow,
  attempt: number,
  status: string,
  httpStatus: number | null,
  requestSummary: Record<string, unknown>,
  responseSummary: Record<string, unknown>,
) {
  await db.insert(publishLogs).values({
    userId: row.userId,
    postTargetId: row.id,
    attempt,
    status,
    httpStatus,
    requestSummary: redact(requestSummary) as Record<string, unknown>,
    responseSummary: redact(responseSummary) as Record<string, unknown>,
  });
}

// Moves a post to 08.00 tomorrow when today's platform quota is used up.
async function postponeIfOverQuota(row: TargetRow, account: AccountAuth) {
  const [settings, timezone] = await Promise.all([
    getSettings(row.userId),
    creatorTimezone(row.userId),
  ]);
  const today = startOfLocalDay(localDate(new Date(), timezone), timezone);
  const [published] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(postTargets)
    .where(
      and(
        eq(postTargets.userId, row.userId),
        eq(postTargets.platform, row.platform),
        eq(postTargets.status, "published"),
        gte(postTargets.publishedAt, today),
        lt(postTargets.publishedAt, new Date(today.getTime() + DAY)),
      ),
    );
  let reason: string | null = null;
  if (published.count >= dailyPostLimit(row.platform, settings))
    reason = "Batas post harian di pengaturan sudah tercapai.";
  const adapter = socialAdapter();
  if (!reason && adapter.mode === "live") {
    const quota = await adapter.quota(account).catch(() => null);
    if (quota && quota.used >= quota.limit)
      reason = `Kuota ${PLATFORM_LABEL[row.platform]} (${quota.limit}/24 jam) sudah habis.`;
  }
  if (!reason) return 0;
  const next = new Date(today.getTime() + DAY + 8 * 3_600_000);
  await db
    .update(postTargets)
    .set({ scheduledAt: next, status: "pending" })
    .where(eq(postTargets.id, row.id));
  await writeLog(
    row,
    row.attempts,
    "postponed",
    null,
    { platform: row.platform },
    { reason, next_run: next.toISOString() },
  );
  await notify(
    row.userId,
    "quota_postponed",
    "Publikasi dipindah ke besok",
    `${reason} "${row.title}" untuk ${PLATFORM_LABEL[row.platform]} dijadwalkan ulang ke besok pukul 08.00.`,
  );
  return next.getTime() - Date.now();
}

async function finalFailure(row: TargetRow, attempt: number, message: string) {
  await db
    .update(postTargets)
    .set({
      status: "failed",
      lastError: message.slice(0, 500),
      containerId: null,
      attempts: attempt,
    })
    .where(eq(postTargets.id, row.id));
  await recordAudit(
    row.userId,
    "target.failed",
    "post_target",
    row.id,
    { platform: row.platform, error: message.slice(0, 200) },
    { source: "worker" },
  );
  await recomputeContentStatus(row.contentPostId);
  return DONE;
}

// One step of publishing a target: start an attempt, poll a processing
// container, or finish. Containers are reused while polling so a retry never
// creates a duplicate post.
export async function processPublishTarget(
  targetId: string,
): Promise<JobOutcome> {
  const row = await loadTarget(targetId);
  if (!row || !["pending", "processing"].includes(row.status)) return DONE;
  const early = row.scheduledAt.getTime() - Date.now();
  if (early > 5_000) return { kind: "retry", delayMs: early };

  const account = await getAccountAuth(row.userId, row.platform);
  if (!account)
    return finalFailure(
      row,
      Math.max(row.attempts, 1),
      `Akun ${PLATFORM_LABEL[row.platform]} belum terhubung atau tokennya kedaluwarsa. Hubungkan ulang lalu coba lagi.`,
    );

  if (!row.containerId) {
    const wait = await postponeIfOverQuota(row, account);
    if (wait > 0) return { kind: "retry", delayMs: wait };
  }
  const attempt = row.containerId
    ? Math.max(row.attempts, 1)
    : row.attempts + 1;
  if (!row.containerId) {
    await db
      .update(postTargets)
      .set({ status: "processing", attempts: attempt })
      .where(eq(postTargets.id, row.id));
    await recomputeContentStatus(row.contentPostId);
  }

  const request = buildRequest(row);
  const requestSummary = {
    platform: row.platform,
    target_type: row.targetType,
    media: request.mediaKind ?? "text",
    caption_length: request.caption.length,
    idempotency_key: row.idempotencyKey,
  };
  try {
    const step = await socialAdapter().publish(account, request);
    if (step.state === "processing") {
      const [polls] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(publishLogs)
        .where(
          and(
            eq(publishLogs.postTargetId, row.id),
            eq(publishLogs.attempt, attempt),
            eq(publishLogs.status, "processing"),
          ),
        );
      if (polls.count >= MAX_POLLS)
        throw new IntegrationError("Platform terlalu lama memproses video.", {
          code: "CONTAINER_TIMEOUT",
          retryable: true,
        });
      await db
        .update(postTargets)
        .set({ containerId: step.containerId, status: "processing" })
        .where(eq(postTargets.id, row.id));
      await writeLog(
        row,
        attempt,
        "processing",
        200,
        step.request,
        step.response,
      );
      return { kind: "retry", delayMs: pollDelay() };
    }
    await db
      .update(postTargets)
      .set({
        status: "published",
        externalPostId: step.externalPostId,
        permalink: step.permalink,
        publishedAt: new Date(),
        lastError: null,
      })
      .where(eq(postTargets.id, row.id));
    await writeLog(row, attempt, "published", 200, step.request, step.response);
    await recordAudit(
      row.userId,
      "target.published",
      "post_target",
      row.id,
      { platform: row.platform, externalPostId: step.externalPostId },
      { source: "worker" },
    );
    await recomputeContentStatus(row.contentPostId);
    return DONE;
  } catch (error) {
    const info = error instanceof IntegrationError ? error.info : {};
    const message = error instanceof Error ? error.message : "Publikasi gagal.";
    const retryable =
      error instanceof IntegrationError ? info.retryable !== false : true;
    await writeLog(
      row,
      attempt,
      "failed",
      info.status ?? null,
      requestSummary,
      info.summary ?? { error: { message: message.slice(0, 300) } },
    );
    if (retryable && attempt < MAX_PUBLISH_ATTEMPTS) {
      const delays = retryDelays();
      await db
        .update(postTargets)
        .set({
          status: "pending",
          lastError: message.slice(0, 500),
          containerId: null,
        })
        .where(eq(postTargets.id, row.id));
      await recomputeContentStatus(row.contentPostId);
      return {
        kind: "retry",
        delayMs: delays[Math.min(attempt - 1, delays.length - 1)],
      };
    }
    return finalFailure(row, attempt, message);
  }
}
