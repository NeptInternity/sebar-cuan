import "server-only";
import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lt,
  notInArray,
  sql,
} from "drizzle-orm";
import { db } from "@/db";
import {
  affiliateLinks,
  clickEvents,
  contentPosts,
  mediaAssets,
  postTargets,
  products,
  profiles,
  publishLogs,
  socialAccounts,
} from "@/db/schema";
import { goDisplayUrl } from "@/lib/config";
import { conflict, notFound, ServiceError } from "@/lib/errors";
import { socialAdapter } from "@/lib/integrations/social";
import { captionIssues, type CaptionSet } from "@/lib/sebar/captions";
import {
  PLATFORM_DAILY_POST_CAP,
  PLATFORMS,
  type Platform,
} from "@/lib/sebar/constants";
import { localDate, startOfLocalDay } from "@/lib/sebar/format";
import { PLATFORM_LABEL, TARGET_TYPE_LABEL } from "@/lib/sebar/labels";
import { contentStatusFor, mediaNeed } from "@/lib/sebar/targets";
import type {
  CreateContentInput,
  ListContentInput,
  TargetInput,
  UpdateContentInput,
} from "@/validators/content";
import { getAccountAuth } from "./accounts.service";
import { notify, recordAudit } from "./audit.service";
import {
  cancelJobs,
  enqueueJob,
  rescheduleJob,
  type Executor,
} from "./jobs.service";
import {
  getSettings,
  isUniqueViolation,
  type CreatorSettings,
} from "./profile.service";

const MINUTE = 60_000;
const DAY = 86_400_000;

// ---------- Shared lookups ----------

export async function creatorTimezone(userId: string) {
  const [row] = await db
    .select({ timezone: profiles.timezone })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);
  return row?.timezone ?? "Asia/Jakarta";
}

export function dailyPostLimit(platform: Platform, settings: CreatorSettings) {
  return platform === "instagram"
    ? Math.min(
        settings.limits.instagramPostDailyLimit,
        PLATFORM_DAILY_POST_CAP.instagram,
      )
    : PLATFORM_DAILY_POST_CAP[platform];
}

async function scheduledOnDay(
  userId: string,
  platform: Platform,
  day: Date,
  timezone: string,
  excludeIds: string[] = [],
) {
  const start = startOfLocalDay(localDate(day, timezone), timezone);
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(postTargets)
    .where(
      and(
        eq(postTargets.userId, userId),
        eq(postTargets.platform, platform),
        notInArray(postTargets.status, ["cancelled", "failed", "draft"]),
        gte(postTargets.scheduledAt, start),
        lt(postTargets.scheduledAt, new Date(start.getTime() + DAY)),
        excludeIds.length ? notInArray(postTargets.id, excludeIds) : undefined,
      ),
    );
  return row.count;
}

const scheduleProblem = (at: Date) =>
  at.getTime() < Date.now() - MINUTE
    ? "Jadwal sudah lewat."
    : at.getTime() > Date.now() + 90 * DAY
      ? "Jadwal maksimal 90 hari ke depan."
      : null;

async function assertDailyLimit(
  userId: string,
  platforms: Platform[],
  at: Date,
  excludeIds: string[] = [],
) {
  const [settings, timezone] = await Promise.all([
    getSettings(userId),
    creatorTimezone(userId),
  ]);
  for (const platform of platforms) {
    const limit = dailyPostLimit(platform, settings);
    if (
      (await scheduledOnDay(userId, platform, at, timezone, excludeIds)) + 1 >
      limit
    )
      throw new ServiceError(
        "limit",
        "DAILY_POST_LIMIT",
        `Batas ${limit} post ${PLATFORM_LABEL[platform]} per hari sudah tercapai untuk tanggal itu. Pilih hari lain.`,
      );
  }
}

type Refs = {
  product: { id: string; name: string; imageUrls: string[] } | null;
  link: { id: string; code: string; isActive: boolean } | null;
  media: { id: string; status: string; type: string } | null;
};

async function loadRefs(
  userId: string,
  ids: {
    productId?: string | null;
    affiliateLinkId?: string | null;
    mediaAssetId?: string | null;
  },
): Promise<Refs> {
  let product: Refs["product"] = null;
  let link: Refs["link"] = null;
  let media: Refs["media"] = null;
  if (ids.productId) {
    [product] = await db
      .select({
        id: products.id,
        name: products.name,
        imageUrls: products.imageUrls,
      })
      .from(products)
      .where(and(eq(products.id, ids.productId), eq(products.userId, userId)))
      .limit(1);
    if (!product) throw notFound("Produk tidak ditemukan di katalog kamu.");
  }
  if (ids.affiliateLinkId) {
    [link] = await db
      .select({
        id: affiliateLinks.id,
        code: affiliateLinks.redirectCode,
        isActive: affiliateLinks.isActive,
      })
      .from(affiliateLinks)
      .where(
        and(
          eq(affiliateLinks.id, ids.affiliateLinkId),
          eq(affiliateLinks.userId, userId),
        ),
      )
      .limit(1);
    if (!link) throw notFound("Link affiliate tidak ditemukan.");
  }
  if (ids.mediaAssetId) {
    [media] = await db
      .select({
        id: mediaAssets.id,
        status: mediaAssets.status,
        type: mediaAssets.type,
      })
      .from(mediaAssets)
      .where(
        and(
          eq(mediaAssets.id, ids.mediaAssetId),
          eq(mediaAssets.userId, userId),
        ),
      )
      .limit(1);
    if (!media) throw notFound("Video tidak ditemukan.");
  }
  return { product: product ?? null, link: link ?? null, media: media ?? null };
}

// Everything a post needs before it may be queued: captions, accounts, media,
// schedule window and the per-platform daily cap.
async function assertPublishable(
  userId: string,
  input: {
    captions: CaptionSet;
    targets: TargetInput[];
    refs: Refs;
    scheduledAt: Date;
    excludeTargetIds?: string[];
  },
) {
  const details: { field: string; message: string }[] = [];
  const platforms = input.targets.map((target) => target.platform);
  const goDisplay = input.refs.link ? goDisplayUrl(input.refs.link.code) : null;
  for (const issue of captionIssues(input.captions, platforms, goDisplay))
    details.push({
      field: `captions.${issue.platform}`,
      message: issue.message,
    });
  if (input.refs.link && !input.refs.link.isActive)
    details.push({
      field: "affiliateLinkId",
      message: "Link affiliate ini sudah dinonaktifkan.",
    });

  const accounts = await db
    .select({
      platform: socialAccounts.platform,
      status: socialAccounts.status,
      expiresAt: socialAccounts.tokenExpiresAt,
    })
    .from(socialAccounts)
    .where(eq(socialAccounts.userId, userId));
  const images = input.refs.product?.imageUrls.length ?? 0;
  const videoReady =
    input.refs.media?.type === "video" && input.refs.media.status === "ready";
  for (const target of input.targets) {
    const account = accounts.find((row) => row.platform === target.platform);
    const label = PLATFORM_LABEL[target.platform];
    const field = `targets.${target.platform}`;
    if (
      !account ||
      account.status !== "active" ||
      (account.expiresAt && account.expiresAt.getTime() <= Date.now())
    )
      details.push({
        field,
        message: `Hubungkan akun ${label} dulu di halaman Akun.`,
      });
    const format = TARGET_TYPE_LABEL[target.targetType] ?? target.targetType;
    const need = mediaNeed(target.platform, target.targetType);
    if (need === "video" && !videoReady)
      details.push({
        field,
        message: `${label} ${format} butuh video yang sudah siap.`,
      });
    if (need === "image" && images < 1)
      details.push({
        field,
        message: `${label} ${format} butuh gambar produk.`,
      });
    if (need === "images" && images < 2)
      details.push({
        field,
        message: `${label} ${format} butuh minimal 2 gambar produk.`,
      });
    if (need === "any" && !videoReady && images < 1)
      details.push({
        field,
        message: `${label} ${format} butuh video atau gambar produk.`,
      });
  }

  const problem = scheduleProblem(input.scheduledAt);
  if (problem) details.push({ field: "scheduledAt", message: problem });
  if (details.length)
    throw new ServiceError(
      "invalid",
      "CONTENT_NOT_READY",
      "Konten belum siap dipublikasikan.",
      details,
    );
  await assertDailyLimit(
    userId,
    platforms,
    input.scheduledAt,
    input.excludeTargetIds,
  );
}

const enqueuePublish = (
  userId: string,
  targetId: string,
  runAt: Date,
  executor: Executor,
) =>
  enqueueJob(
    {
      type: "publish_target",
      userId,
      payload: { targetId },
      runAt,
      dedupeKey: `publish:${targetId}`,
      maxAttempts: 25,
    },
    executor,
  );

const captionsOf = (post: {
  captionInstagram: string;
  captionFacebook: string;
  captionThreads: string;
}): CaptionSet => ({
  instagram: post.captionInstagram,
  facebook: post.captionFacebook,
  threads: post.captionThreads,
});

// ---------- Status ----------

export async function recomputeContentStatus(
  contentId: string,
  executor: Executor = db,
) {
  const [post] = await executor
    .select({
      userId: contentPosts.userId,
      title: contentPosts.title,
      status: contentPosts.status,
    })
    .from(contentPosts)
    .where(eq(contentPosts.id, contentId))
    .limit(1);
  if (!post) return null;
  const targets = await executor
    .select({
      status: postTargets.status,
      scheduledAt: postTargets.scheduledAt,
      publishedAt: postTargets.publishedAt,
    })
    .from(postTargets)
    .where(eq(postTargets.contentPostId, contentId));
  const next = contentStatusFor(targets);
  if (next === post.status) return next;
  const published = targets
    .map((target) => target.publishedAt?.getTime() ?? 0)
    .filter(Boolean);
  await executor
    .update(contentPosts)
    .set({
      status: next,
      publishedAt: published.length ? new Date(Math.max(...published)) : null,
    })
    .where(eq(contentPosts.id, contentId));
  const messages: Record<string, [string, string]> = {
    published: [
      "Konten terbit",
      `"${post.title}" sudah terbit di semua platform.`,
    ],
    partial: [
      "Sebagian gagal",
      `"${post.title}" terbit sebagian. Cek platform yang gagal lalu coba lagi.`,
    ],
    failed: [
      "Publikasi gagal",
      `"${post.title}" gagal dipublikasikan. Cek riwayat untuk detailnya.`,
    ],
  };
  if (messages[next])
    await notify(
      post.userId,
      `content_${next}`,
      messages[next][0],
      messages[next][1],
      executor,
    );
  return next;
}

// ---------- Read ----------

type TargetSummary = {
  id: string;
  platform: Platform;
  targetType: string;
  status: string;
  attempts: number;
  scheduledAt: string;
  publishedAt: string | null;
  permalink: string | null;
  lastError: string | null;
};

const targetsJson = sql<
  TargetSummary[]
>`(select coalesce(json_agg(json_build_object(
    'id', ${postTargets.id}, 'platform', ${postTargets.platform}, 'targetType', ${postTargets.targetType},
    'status', ${postTargets.status}, 'attempts', ${postTargets.attempts}, 'scheduledAt', ${postTargets.scheduledAt},
    'publishedAt', ${postTargets.publishedAt}, 'permalink', ${postTargets.permalink}, 'lastError', ${postTargets.lastError}
  ) order by ${postTargets.platform}), '[]'::json) from ${postTargets} where ${postTargets.contentPostId} = ${contentPosts.id})`;

const contentFields = {
  id: contentPosts.id,
  title: contentPosts.title,
  status: contentPosts.status,
  scheduledAt: contentPosts.scheduledAt,
  publishedAt: contentPosts.publishedAt,
  createdAt: contentPosts.createdAt,
  updatedAt: contentPosts.updatedAt,
  productId: contentPosts.productId,
  productName: products.name,
  productImage: sql<string | null>`${products.imageUrls}->>0`,
  affiliateLinkId: contentPosts.affiliateLinkId,
  linkCode: affiliateLinks.redirectCode,
  mediaAssetId: contentPosts.mediaAssetId,
  mediaStatus: mediaAssets.status,
  mediaUrl: mediaAssets.publicUrl,
  targets: targetsJson,
  captionInstagram: contentPosts.captionInstagram,
  captionFacebook: contentPosts.captionFacebook,
  captionThreads: contentPosts.captionThreads,
  clicks: sql<number>`(select count(*)::int from ${clickEvents} where ${clickEvents.contentPostId} = ${contentPosts.id} and not ${clickEvents.isBot})`,
};

const decorate = <
  T extends { linkCode: string | null } & Parameters<typeof captionsOf>[0],
>({
  captionInstagram,
  captionFacebook,
  captionThreads,
  ...row
}: T) => ({
  ...row,
  captions: captionsOf({ captionInstagram, captionFacebook, captionThreads }),
  goDisplay: row.linkCode ? goDisplayUrl(row.linkCode) : null,
});

function contentQuery() {
  return db
    .select(contentFields)
    .from(contentPosts)
    .leftJoin(products, eq(products.id, contentPosts.productId))
    .leftJoin(
      affiliateLinks,
      eq(affiliateLinks.id, contentPosts.affiliateLinkId),
    )
    .leftJoin(mediaAssets, eq(mediaAssets.id, contentPosts.mediaAssetId));
}

export async function listContent(userId: string, input: ListContentInput) {
  const rows = await contentQuery()
    .where(
      and(
        eq(contentPosts.userId, userId),
        input.status ? eq(contentPosts.status, input.status) : undefined,
        input.q ? ilike(contentPosts.title, `%${input.q}%`) : undefined,
        input.platform
          ? sql`exists (select 1 from ${postTargets} where ${postTargets.contentPostId} = ${contentPosts.id} and ${postTargets.platform} = ${input.platform})`
          : undefined,
      ),
    )
    .orderBy(
      desc(
        sql`coalesce(${contentPosts.scheduledAt}, ${contentPosts.createdAt})`,
      ),
      desc(contentPosts.id),
    )
    .limit(input.limit + 1)
    .offset(input.offset);
  return {
    data: rows.slice(0, input.limit).map(decorate),
    meta: {
      limit: input.limit,
      offset: input.offset,
      hasMore: rows.length > input.limit,
    },
  };
}

export async function getContent(userId: string, id: string) {
  const [row] = await contentQuery()
    .where(and(eq(contentPosts.id, id), eq(contentPosts.userId, userId)))
    .limit(1);
  return row ? decorate(row) : null;
}

async function findByRequest(userId: string, clientRequestId: string) {
  const [row] = await db
    .select({ id: contentPosts.id })
    .from(contentPosts)
    .where(
      and(
        eq(contentPosts.userId, userId),
        eq(contentPosts.clientRequestId, clientRequestId),
      ),
    )
    .limit(1);
  return row?.id ?? null;
}

// ---------- Write ----------

// A repeated request with the same clientRequestId returns the first result,
// so double-clicking "Publikasikan" can never post twice.
export async function createContent(userId: string, input: CreateContentInput) {
  const existing = await findByRequest(userId, input.clientRequestId);
  if (existing)
    return { replayed: true, content: (await getContent(userId, existing))! };
  const refs = await loadRefs(userId, input);
  const now = new Date();
  const runAt = input.action === "schedule" ? input.scheduledAt! : now;
  if (input.action !== "draft")
    await assertPublishable(userId, {
      captions: input.captions,
      targets: input.targets,
      refs,
      scheduledAt: runAt,
    });
  const targetStatus = input.action === "draft" ? "draft" : "pending";
  try {
    const id = await db.transaction(async (tx) => {
      const [post] = await tx
        .insert(contentPosts)
        .values({
          userId,
          title: input.title,
          status: "draft",
          productId: input.productId ?? null,
          affiliateLinkId: input.affiliateLinkId ?? null,
          mediaAssetId: input.mediaAssetId ?? null,
          captionInstagram: input.captions.instagram,
          captionFacebook: input.captions.facebook,
          captionThreads: input.captions.threads,
          clientRequestId: input.clientRequestId,
          scheduledAt:
            input.action === "draft" ? (input.scheduledAt ?? null) : runAt,
        })
        .returning({ id: contentPosts.id });
      const targets = await tx
        .insert(postTargets)
        .values(
          input.targets.map((target) => ({
            userId,
            contentPostId: post.id,
            platform: target.platform,
            targetType: target.targetType,
            idempotencyKey: `${post.id}:${target.platform}`,
            status: targetStatus,
            scheduledAt:
              input.action === "draft" ? (input.scheduledAt ?? now) : runAt,
          })),
        )
        .returning({ id: postTargets.id });
      if (input.action !== "draft") {
        for (const target of targets)
          await enqueuePublish(userId, target.id, runAt, tx);
        await recomputeContentStatus(post.id, tx);
      }
      const action = {
        draft: "content.drafted",
        publish: "content.publish_requested",
        schedule: "content.scheduled",
      }[input.action];
      await recordAudit(
        userId,
        action,
        "content_post",
        post.id,
        {
          platforms: input.targets.map((target) => target.platform),
          scheduledAt: runAt.toISOString(),
        },
        {},
        tx,
      );
      return post.id;
    });
    return { replayed: false, content: (await getContent(userId, id))! };
  } catch (error) {
    if (isUniqueViolation(error)) {
      const raced = await findByRequest(userId, input.clientRequestId);
      if (raced)
        return { replayed: true, content: (await getContent(userId, raced))! };
    }
    throw error;
  }
}

async function loadPost(userId: string, id: string) {
  const [post] = await db
    .select()
    .from(contentPosts)
    .where(and(eq(contentPosts.id, id), eq(contentPosts.userId, userId)))
    .limit(1);
  if (!post) return null;
  const targets = await db
    .select({
      id: postTargets.id,
      platform: postTargets.platform,
      targetType: postTargets.targetType,
      status: postTargets.status,
    })
    .from(postTargets)
    .where(eq(postTargets.contentPostId, id))
    .orderBy(asc(postTargets.platform));
  return {
    post,
    targets: targets as {
      id: string;
      platform: Platform;
      targetType: string;
      status: string;
    }[],
  };
}

export async function updateContent(
  userId: string,
  id: string,
  input: UpdateContentInput,
) {
  const loaded = await loadPost(userId, id);
  if (!loaded) return null;
  const { post, targets } = loaded;
  const scheduled = post.status === "scheduled";
  if (post.status !== "draft" && !scheduled)
    throw conflict(
      "CONTENT_LOCKED",
      "Konten yang sedang atau sudah dipublikasikan tidak bisa diubah.",
    );
  if (
    scheduled &&
    targets.some(
      (target) => target.status !== "pending" && target.status !== "cancelled",
    )
  )
    throw conflict(
      "CONTENT_LOCKED",
      "Sebagian konten sudah diproses. Konten tidak bisa diubah lagi.",
    );
  if (scheduled && input.targets)
    throw conflict(
      "TARGETS_LOCKED",
      "Batalkan jadwal dulu untuk mengganti platform.",
    );

  const ids = {
    productId: input.productId === undefined ? post.productId : input.productId,
    affiliateLinkId:
      input.affiliateLinkId === undefined
        ? post.affiliateLinkId
        : input.affiliateLinkId,
    mediaAssetId:
      input.mediaAssetId === undefined ? post.mediaAssetId : input.mediaAssetId,
  };
  const refs = await loadRefs(userId, ids);
  const captions = { ...captionsOf(post), ...(input.captions ?? {}) };
  const activeTargets = targets.filter(
    (target) => target.status !== "cancelled",
  );
  const scheduledAt = input.scheduledAt ?? post.scheduledAt ?? new Date();
  if (scheduled)
    await assertPublishable(userId, {
      captions,
      targets: activeTargets,
      refs,
      scheduledAt,
      excludeTargetIds: activeTargets.map((target) => target.id),
    });

  await db.transaction(async (tx) => {
    await tx
      .update(contentPosts)
      .set({
        title: input.title ?? post.title,
        ...ids,
        captionInstagram: captions.instagram,
        captionFacebook: captions.facebook,
        captionThreads: captions.threads,
        scheduledAt: input.scheduledAt ?? post.scheduledAt,
      })
      .where(eq(contentPosts.id, id));
    if (input.targets) {
      await tx.delete(postTargets).where(eq(postTargets.contentPostId, id));
      await tx.insert(postTargets).values(
        input.targets.map((target) => ({
          userId,
          contentPostId: id,
          platform: target.platform,
          targetType: target.targetType,
          idempotencyKey: `${id}:${target.platform}`,
          status: "draft",
          scheduledAt,
        })),
      );
    } else if (input.scheduledAt) {
      const moved = await tx
        .update(postTargets)
        .set({ scheduledAt: input.scheduledAt })
        .where(
          and(
            eq(postTargets.contentPostId, id),
            inArray(postTargets.status, ["draft", "pending"]),
          ),
        )
        .returning({ id: postTargets.id });
      if (scheduled)
        for (const target of moved)
          await rescheduleJob(`publish:${target.id}`, input.scheduledAt, tx);
    }
    if (scheduled) await recomputeContentStatus(id, tx);
    await recordAudit(
      userId,
      "content.updated",
      "content_post",
      id,
      { fields: Object.keys(input) },
      {},
      tx,
    );
  });
  return getContent(userId, id);
}

export async function publishContent(
  userId: string,
  id: string,
  input: { action: "publish" | "schedule"; scheduledAt?: Date },
) {
  const loaded = await loadPost(userId, id);
  if (!loaded) return null;
  const { post, targets } = loaded;
  if (
    !targets.length ||
    targets.some(
      (target) => target.status !== "draft" && target.status !== "cancelled",
    )
  )
    throw conflict(
      "ALREADY_QUEUED",
      "Konten ini sudah dijadwalkan atau dipublikasikan.",
    );
  const runAt = input.action === "schedule" ? input.scheduledAt! : new Date();
  const refs = await loadRefs(userId, post);
  await assertPublishable(userId, {
    captions: captionsOf(post),
    targets,
    refs,
    scheduledAt: runAt,
  });
  await db.transaction(async (tx) => {
    await tx
      .update(contentPosts)
      .set({ scheduledAt: runAt })
      .where(eq(contentPosts.id, id));
    const queued = await tx
      .update(postTargets)
      .set({
        status: "pending",
        attempts: 0,
        lastError: null,
        containerId: null,
        scheduledAt: runAt,
      })
      .where(eq(postTargets.contentPostId, id))
      .returning({ id: postTargets.id });
    for (const target of queued)
      await enqueuePublish(userId, target.id, runAt, tx);
    await recomputeContentStatus(id, tx);
    await recordAudit(
      userId,
      input.action === "schedule"
        ? "content.scheduled"
        : "content.publish_requested",
      "content_post",
      id,
      { scheduledAt: runAt.toISOString() },
      {},
      tx,
    );
  });
  return getContent(userId, id);
}

export async function cancelContent(userId: string, id: string) {
  const loaded = await loadPost(userId, id);
  if (!loaded) return null;
  await db.transaction(async (tx) => {
    const cancelled = await tx
      .update(postTargets)
      .set({ status: "cancelled" })
      .where(
        and(
          eq(postTargets.contentPostId, id),
          inArray(postTargets.status, ["pending", "draft"]),
        ),
      )
      .returning({ id: postTargets.id });
    if (!cancelled.length)
      throw conflict(
        "NOTHING_TO_CANCEL",
        "Tidak ada jadwal yang bisa dibatalkan.",
      );
    for (const target of cancelled)
      await cancelJobs(`publish:${target.id}`, tx);
    await recomputeContentStatus(id, tx);
    await recordAudit(
      userId,
      "content.cancelled",
      "content_post",
      id,
      { targets: cancelled.length },
      {},
      tx,
    );
  });
  return getContent(userId, id);
}

export async function deleteContent(userId: string, id: string) {
  const loaded = await loadPost(userId, id);
  if (!loaded) return false;
  if (!["draft", "cancelled", "failed"].includes(loaded.post.status))
    throw conflict(
      "CONTENT_LOCKED",
      "Hanya draft, konten batal, atau gagal yang bisa dihapus.",
    );
  await db
    .delete(contentPosts)
    .where(and(eq(contentPosts.id, id), eq(contentPosts.userId, userId)));
  await recordAudit(userId, "content.deleted", "content_post", id, {
    title: loaded.post.title,
  });
  return true;
}

// ---------- Targets ----------

async function loadTarget(userId: string, targetId: string) {
  const [row] = await db
    .select({
      id: postTargets.id,
      contentPostId: postTargets.contentPostId,
      platform: postTargets.platform,
      targetType: postTargets.targetType,
      status: postTargets.status,
    })
    .from(postTargets)
    .where(and(eq(postTargets.id, targetId), eq(postTargets.userId, userId)))
    .limit(1);
  return row ? { ...row, platform: row.platform as Platform } : null;
}

export async function retryTarget(userId: string, targetId: string) {
  const target = await loadTarget(userId, targetId);
  if (!target) return null;
  if (target.status !== "failed")
    throw conflict(
      "NOT_FAILED",
      "Hanya target yang gagal yang bisa dicoba lagi.",
    );
  if (!(await getAccountAuth(userId, target.platform)))
    throw new ServiceError(
      "invalid",
      "ACCOUNT_NOT_CONNECTED",
      `Hubungkan ulang akun ${PLATFORM_LABEL[target.platform]} dulu.`,
    );
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .update(postTargets)
      .set({
        status: "pending",
        attempts: 0,
        lastError: null,
        containerId: null,
        scheduledAt: now,
      })
      .where(eq(postTargets.id, targetId));
    await enqueuePublish(userId, targetId, now, tx);
    await recomputeContentStatus(target.contentPostId, tx);
    await recordAudit(
      userId,
      "target.retry",
      "post_target",
      targetId,
      { platform: target.platform },
      {},
      tx,
    );
  });
  return getContent(userId, target.contentPostId);
}

export async function rescheduleTarget(
  userId: string,
  targetId: string,
  scheduledAt: Date,
) {
  const target = await loadTarget(userId, targetId);
  if (!target) return null;
  if (target.status !== "pending")
    throw conflict(
      "TARGET_LOCKED",
      "Hanya jadwal yang belum diproses yang bisa dipindah.",
    );
  const problem = scheduleProblem(scheduledAt);
  if (problem) throw new ServiceError("invalid", "SCHEDULE_INVALID", problem);
  await assertDailyLimit(userId, [target.platform], scheduledAt, [targetId]);
  await db.transaction(async (tx) => {
    await tx
      .update(postTargets)
      .set({ scheduledAt })
      .where(eq(postTargets.id, targetId));
    await rescheduleJob(`publish:${targetId}`, scheduledAt, tx);
    await tx
      .update(contentPosts)
      .set({
        scheduledAt: sql`(select min(${postTargets.scheduledAt}) from ${postTargets} where ${postTargets.contentPostId} = ${target.contentPostId} and ${postTargets.status} <> 'cancelled')`,
      })
      .where(eq(contentPosts.id, target.contentPostId));
    await recomputeContentStatus(target.contentPostId, tx);
    await recordAudit(
      userId,
      "target.rescheduled",
      "post_target",
      targetId,
      { scheduledAt: scheduledAt.toISOString() },
      {},
      tx,
    );
  });
  return getContent(userId, target.contentPostId);
}

export async function cancelTarget(userId: string, targetId: string) {
  const target = await loadTarget(userId, targetId);
  if (!target) return null;
  if (target.status !== "pending" && target.status !== "draft")
    throw conflict(
      "TARGET_LOCKED",
      "Target ini sudah diproses dan tidak bisa dibatalkan.",
    );
  await db.transaction(async (tx) => {
    await tx
      .update(postTargets)
      .set({ status: "cancelled" })
      .where(eq(postTargets.id, targetId));
    await cancelJobs(`publish:${targetId}`, tx);
    await recomputeContentStatus(target.contentPostId, tx);
    await recordAudit(
      userId,
      "target.cancelled",
      "post_target",
      targetId,
      { platform: target.platform },
      {},
      tx,
    );
  });
  return getContent(userId, target.contentPostId);
}

// ---------- Calendar, quotas, logs ----------

export async function calendar(
  userId: string,
  input: { from: string; to: string; platform?: Platform },
) {
  const timezone = await creatorTimezone(userId);
  const start = startOfLocalDay(input.from, timezone);
  const end = new Date(startOfLocalDay(input.to, timezone).getTime() + DAY);
  const rows = await db
    .select({
      targetId: postTargets.id,
      contentId: contentPosts.id,
      title: contentPosts.title,
      contentStatus: contentPosts.status,
      platform: postTargets.platform,
      targetType: postTargets.targetType,
      status: postTargets.status,
      scheduledAt: postTargets.scheduledAt,
      publishedAt: postTargets.publishedAt,
      permalink: postTargets.permalink,
      lastError: postTargets.lastError,
      productName: products.name,
      productImage: sql<string | null>`${products.imageUrls}->>0`,
    })
    .from(postTargets)
    .innerJoin(contentPosts, eq(contentPosts.id, postTargets.contentPostId))
    .leftJoin(products, eq(products.id, contentPosts.productId))
    .where(
      and(
        eq(postTargets.userId, userId),
        gte(postTargets.scheduledAt, start),
        lt(postTargets.scheduledAt, end),
        input.platform ? eq(postTargets.platform, input.platform) : undefined,
        sql`(${postTargets.status} <> 'draft' or ${contentPosts.scheduledAt} is not null)`,
      ),
    )
    .orderBy(asc(postTargets.scheduledAt));
  return {
    timezone,
    items: rows.map((row) => ({
      ...row,
      date: localDate(row.scheduledAt, timezone),
    })),
  };
}

export async function quotas(userId: string) {
  const [settings, timezone] = await Promise.all([
    getSettings(userId),
    creatorTimezone(userId),
  ]);
  const now = new Date();
  const adapter = socialAdapter();
  return Promise.all(
    PLATFORMS.map(async (platform) => {
      const limit = dailyPostLimit(platform, settings);
      const used = await scheduledOnDay(userId, platform, now, timezone);
      let platformQuota: { used: number; limit: number } | null = null;
      const account = await getAccountAuth(userId, platform);
      if (account && adapter.mode === "live") {
        try {
          platformQuota = await adapter.quota(account);
        } catch {
          platformQuota = null;
        }
      }
      return {
        platform,
        connected: Boolean(account),
        used,
        limit,
        remaining: Math.max(0, limit - used),
        platformQuota,
      };
    }),
  );
}

export async function listPublishLogs(
  userId: string,
  input: {
    status?: string;
    platform?: Platform;
    days: number;
    limit: number;
    offset: number;
  },
) {
  const rows = await db
    .select({
      id: publishLogs.id,
      targetId: publishLogs.postTargetId,
      attempt: publishLogs.attempt,
      status: publishLogs.status,
      httpStatus: publishLogs.httpStatus,
      requestSummary: publishLogs.requestSummary,
      responseSummary: publishLogs.responseSummary,
      createdAt: publishLogs.createdAt,
      platform: postTargets.platform,
      targetType: postTargets.targetType,
      targetStatus: postTargets.status,
      contentId: contentPosts.id,
      title: contentPosts.title,
    })
    .from(publishLogs)
    .innerJoin(postTargets, eq(postTargets.id, publishLogs.postTargetId))
    .innerJoin(contentPosts, eq(contentPosts.id, postTargets.contentPostId))
    .where(
      and(
        eq(publishLogs.userId, userId),
        input.status ? eq(publishLogs.status, input.status) : undefined,
        input.platform ? eq(postTargets.platform, input.platform) : undefined,
        gte(
          publishLogs.createdAt,
          sql`now() - make_interval(days => ${input.days})`,
        ),
      ),
    )
    .orderBy(desc(publishLogs.createdAt), desc(publishLogs.id))
    .limit(input.limit + 1)
    .offset(input.offset);
  return {
    data: rows.slice(0, input.limit),
    meta: {
      limit: input.limit,
      offset: input.offset,
      hasMore: rows.length > input.limit,
    },
  };
}
