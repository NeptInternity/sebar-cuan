import "server-only";
import { and, asc, desc, eq, gte, inArray, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  affiliateLinks,
  contentPosts,
  engagementRules,
  engagementTasks,
  postTargets,
  savedProducts,
} from "@/db/schema";
import { bioUrl, goUrl, integrationsMode } from "@/lib/config";
import { conflict, invalid, notFound, ServiceError } from "@/lib/errors";
import { IntegrationError } from "@/lib/integrations/http";
import { socialAdapter } from "@/lib/integrations/social";
import { ENGAGEMENT_CAPS, type Platform } from "@/lib/sebar/constants";
import { localDate, startOfLocalDay } from "@/lib/sebar/format";
import type {
  CreateRuleInput,
  ListTasksInput,
  UpdateRuleInput,
} from "@/validators/engagement";
import { findAccountOwner, getAccountAuth } from "./accounts.service";
import { recordAudit } from "./audit.service";
import { creatorTimezone } from "./content.service";
import { cancelJobs, enqueueJob } from "./jobs.service";
import { getProfile, getSettings } from "./profile.service";
import type { JobOutcome } from "./publish.service";

const DAY = 86_400_000;
const DEFAULT_PRIVATE_MESSAGE = "Halo {nama}! Ini link produknya ya: {link}";

// ---------- Rules ----------

const ruleFields = {
  id: engagementRules.id,
  name: engagementRules.name,
  mode: engagementRules.mode,
  platforms: engagementRules.platforms,
  keywords: engagementRules.keywords,
  replyTemplates: engagementRules.replyTemplates,
  sendPrivateReply: engagementRules.sendPrivateReply,
  dailyLimit: engagementRules.dailyLimit,
  postScope: engagementRules.postScope,
  postTargetId: engagementRules.postTargetId,
  isActive: engagementRules.isActive,
  createdAt: engagementRules.createdAt,
  updatedAt: engagementRules.updatedAt,
  sentToday: sql<number>`(select count(*)::int from ${engagementTasks} where ${engagementTasks.ruleId} = ${engagementRules.id} and ${engagementTasks.status} = 'sent' and ${engagementTasks.sentAt} > now() - interval '24 hours')`,
  totalSent: sql<number>`(select count(*)::int from ${engagementTasks} where ${engagementTasks.ruleId} = ${engagementRules.id} and ${engagementTasks.status} = 'sent')`,
};

export async function listRules(userId: string) {
  return db
    .select(ruleFields)
    .from(engagementRules)
    .where(eq(engagementRules.userId, userId))
    .orderBy(desc(engagementRules.isActive), asc(engagementRules.createdAt));
}

async function getRule(userId: string, id: string) {
  const [row] = await db
    .select(ruleFields)
    .from(engagementRules)
    .where(and(eq(engagementRules.id, id), eq(engagementRules.userId, userId)))
    .limit(1);
  return row ?? null;
}

async function assertOwnTarget(
  userId: string,
  postTargetId: string | null | undefined,
) {
  if (!postTargetId) return;
  const [target] = await db
    .select({ id: postTargets.id })
    .from(postTargets)
    .where(
      and(eq(postTargets.id, postTargetId), eq(postTargets.userId, userId)),
    )
    .limit(1);
  if (!target) throw notFound("Postingan untuk aturan ini tidak ditemukan.");
}

export async function createRule(userId: string, input: CreateRuleInput) {
  await assertOwnTarget(userId, input.postTargetId);
  const settings = await getSettings(userId);
  const [row] = await db
    .insert(engagementRules)
    .values({
      userId,
      ...input,
      postTargetId:
        input.postScope === "single" ? (input.postTargetId ?? null) : null,
      dailyLimit: Math.min(
        input.dailyLimit,
        settings.limits.commentReplyDailyLimit || input.dailyLimit,
      ),
    })
    .returning({ id: engagementRules.id });
  await recordAudit(
    userId,
    "engagement.rule_created",
    "engagement_rule",
    row.id,
    { name: input.name, keywords: input.keywords },
  );
  return getRule(userId, row.id);
}

export async function updateRule(
  userId: string,
  id: string,
  input: UpdateRuleInput,
) {
  const current = await getRule(userId, id);
  if (!current) return null;
  await assertOwnTarget(userId, input.postTargetId);
  const scope = input.postScope ?? current.postScope;
  const postTargetId =
    input.postTargetId === undefined
      ? current.postTargetId
      : input.postTargetId;
  if (scope === "single" && !postTargetId)
    throw invalid(
      "POST_REQUIRED",
      "Pilih postingan untuk aturan khusus satu post.",
      "postTargetId",
    );
  if (
    current.mode === "outbound" &&
    input.platforms?.some((platform) => platform !== "threads")
  )
    throw invalid(
      "OUTBOUND_THREADS_ONLY",
      "Outbound hanya tersedia untuk Threads.",
      "platforms",
    );
  await db
    .update(engagementRules)
    .set({ ...input, postTargetId: scope === "single" ? postTargetId : null })
    .where(and(eq(engagementRules.id, id), eq(engagementRules.userId, userId)));
  if (input.isActive !== undefined)
    await recordAudit(
      userId,
      input.isActive ? "engagement.rule_enabled" : "engagement.rule_disabled",
      "engagement_rule",
      id,
    );
  return getRule(userId, id);
}

export async function deleteRule(userId: string, id: string) {
  const rows = await db
    .delete(engagementRules)
    .where(and(eq(engagementRules.id, id), eq(engagementRules.userId, userId)))
    .returning({ id: engagementRules.id });
  if (rows.length)
    await recordAudit(userId, "engagement.rule_deleted", "engagement_rule", id);
  return rows.length > 0;
}

// ---------- Limits ----------

type LimitKind = "comment" | "private" | "outbound";

async function usedToday(
  userId: string,
  kind: LimitKind,
  since: Date,
  ruleId?: string,
) {
  const direction = kind === "outbound" ? "outbound" : "inbound";
  const counted =
    kind === "private"
      ? sql`${engagementTasks.privateMessage} is not null and ${engagementTasks.status} = 'sent' and ${engagementTasks.sentAt} >= ${since}`
      : or(
          and(
            eq(engagementTasks.status, "sent"),
            gte(engagementTasks.sentAt, since),
          ),
          eq(engagementTasks.status, "queued"),
        );
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(engagementTasks)
    .where(
      and(
        eq(engagementTasks.userId, userId),
        eq(engagementTasks.direction, direction),
        ruleId ? eq(engagementTasks.ruleId, ruleId) : undefined,
        counted,
      ),
    );
  return row.count;
}

// How many more actions of this kind may run today (creator's local day).
async function remaining(
  userId: string,
  kind: LimitKind,
  rule?: { id: string; dailyLimit: number },
) {
  const [settings, timezone] = await Promise.all([
    getSettings(userId),
    creatorTimezone(userId),
  ]);
  const since = startOfLocalDay(localDate(new Date(), timezone), timezone);
  const limit = {
    comment: Math.min(
      settings.limits.commentReplyDailyLimit,
      ENGAGEMENT_CAPS.commentReply,
    ),
    private: Math.min(
      settings.limits.privateReplyDailyLimit,
      ENGAGEMENT_CAPS.privateReply,
    ),
    outbound: Math.min(
      settings.limits.outboundDailyLimit,
      ENGAGEMENT_CAPS.outbound,
    ),
  }[kind];
  let left = limit - (await usedToday(userId, kind, since));
  if (rule)
    left = Math.min(
      left,
      rule.dailyLimit - (await usedToday(userId, kind, since, rule.id)),
    );
  return { left: Math.max(0, left), limit };
}

// Human-like spacing between automated replies.
const sendDelay = () =>
  integrationsMode() === "mock"
    ? 500
    : 20_000 + Math.floor(Math.random() * 70_000);

const enqueueSend = (userId: string, taskId: string, delayMs: number) =>
  enqueueJob({
    type: "engagement_send",
    userId,
    payload: { taskId },
    runAt: new Date(Date.now() + delayMs),
    dedupeKey: `engagement:${taskId}`,
    maxAttempts: 3,
  });

// ---------- Inbound comments (webhook) ----------

export type CommentEvent = {
  platform: Platform;
  accountId: string;
  commentId: string;
  postId: string | null;
  text: string;
  authorId: string | null;
  authorName: string | null;
};

function render(template: string, vars: Record<string, string | null>) {
  return template
    .replace(/\{(nama|bio|link|produk)\}/g, (_, key: string) => vars[key] ?? "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

const normalize = (text: string) =>
  text.toLowerCase().normalize("NFKD").replace(/\s+/g, " ");

export async function ingestComment(event: CommentEvent) {
  const owner = await findAccountOwner(event.platform, event.accountId);
  if (!owner) return { status: "ignored", reason: "unknown_account" } as const;
  if (
    event.authorId === event.accountId ||
    (event.authorName && `@${event.authorName}` === owner.username)
  )
    return { status: "ignored", reason: "own_comment" } as const;
  const userId = owner.userId;

  const [post] = event.postId
    ? await db
        .select({
          targetId: postTargets.id,
          title: contentPosts.title,
          productId: contentPosts.productId,
          linkCode: affiliateLinks.redirectCode,
        })
        .from(postTargets)
        .innerJoin(contentPosts, eq(contentPosts.id, postTargets.contentPostId))
        .leftJoin(
          affiliateLinks,
          eq(affiliateLinks.id, contentPosts.affiliateLinkId),
        )
        .where(
          and(
            eq(postTargets.userId, userId),
            eq(postTargets.platform, event.platform),
            eq(postTargets.externalPostId, event.postId),
          ),
        )
        .limit(1)
    : [];

  const rules = await db
    .select()
    .from(engagementRules)
    .where(
      and(
        eq(engagementRules.userId, userId),
        eq(engagementRules.isActive, true),
        eq(engagementRules.mode, "inbound"),
      ),
    )
    .orderBy(asc(engagementRules.createdAt));
  const text = normalize(event.text);
  const rule = rules.find(
    (candidate) =>
      candidate.platforms.includes(event.platform) &&
      (candidate.postScope === "all" ||
        candidate.postTargetId === post?.targetId) &&
      candidate.keywords.some((keyword) => text.includes(normalize(keyword))),
  );
  if (!rule) return { status: "ignored", reason: "no_matching_rule" } as const;

  let bio: string | null = null;
  if (post?.productId) {
    const [saved] = await db
      .select({ number: savedProducts.bioNumber })
      .from(savedProducts)
      .where(
        and(
          eq(savedProducts.userId, userId),
          eq(savedProducts.productId, post.productId),
        ),
      )
      .limit(1);
    bio = saved ? String(saved.number) : null;
  }
  const profile = await getProfile(userId);
  const vars = {
    nama: event.authorName ? `@${event.authorName.replace(/^@/, "")}` : "kak",
    bio,
    link: post?.linkCode
      ? goUrl(post.linkCode)
      : profile
        ? bioUrl(profile.username)
        : null,
    produk: post?.title ?? null,
  };
  const template =
    rule.replyTemplates[rule.templateCursor % rule.replyTemplates.length];
  const reply = render(template, vars).slice(0, 300);
  const privateMessage =
    rule.sendPrivateReply && event.platform !== "threads"
      ? render(DEFAULT_PRIVATE_MESSAGE, vars).slice(0, 1000)
      : null;

  const [task] = await db
    .insert(engagementTasks)
    .values({
      userId,
      ruleId: rule.id,
      direction: "inbound",
      platform: event.platform,
      sourceType: "comment",
      sourceId: event.commentId,
      sourcePostId: event.postId,
      sourcePostTitle: post?.title ?? null,
      sourceAuthor: event.authorName,
      sourceText: event.text.slice(0, 2000),
      action: privateMessage ? "reply_and_private" : "reply",
      suggestedReply: reply,
      finalReply: reply,
      privateMessage,
      status: "queued",
    })
    .onConflictDoNothing()
    .returning({ id: engagementTasks.id });
  // Meta retries webhooks; a comment we already handled is skipped here.
  if (!task) return { status: "duplicate" } as const;
  await db
    .update(engagementRules)
    .set({ templateCursor: sql`${engagementRules.templateCursor} + 1` })
    .where(eq(engagementRules.id, rule.id));

  // The new task is already counted as queued, so "over" means past the limit.
  if (await isOverLimit(userId, rule)) {
    await db
      .update(engagementTasks)
      .set({ status: "waiting_limit" })
      .where(eq(engagementTasks.id, task.id));
    return { status: "waiting_limit", taskId: task.id } as const;
  }
  await enqueueSend(userId, task.id, sendDelay());
  return { status: "queued", taskId: task.id } as const;
}

async function isOverLimit(
  userId: string,
  rule: { id: string; dailyLimit: number },
) {
  const [settings, timezone] = await Promise.all([
    getSettings(userId),
    creatorTimezone(userId),
  ]);
  const since = startOfLocalDay(localDate(new Date(), timezone), timezone);
  const limit = Math.min(
    settings.limits.commentReplyDailyLimit,
    ENGAGEMENT_CAPS.commentReply,
  );
  return (
    (await usedToday(userId, "comment", since)) > limit ||
    (await usedToday(userId, "comment", since, rule.id)) > rule.dailyLimit
  );
}

// ---------- Sending (worker) ----------

export async function sendEngagementTask(taskId: string): Promise<JobOutcome> {
  const [task] = await db
    .select()
    .from(engagementTasks)
    .where(eq(engagementTasks.id, taskId))
    .limit(1);
  if (!task || task.status !== "queued") return { kind: "done" };
  const platform = task.platform as Platform;
  const fail = async (message: string) => {
    await db
      .update(engagementTasks)
      .set({ status: "failed", error: message.slice(0, 500) })
      .where(eq(engagementTasks.id, task.id));
    await recordAudit(
      task.userId,
      "engagement.failed",
      "engagement_task",
      task.id,
      { platform, error: message.slice(0, 200) },
      { source: "worker" },
    );
    return { kind: "done" } as const;
  };
  const account = await getAccountAuth(task.userId, platform);
  if (!account) return fail("Akun belum terhubung atau tokennya kedaluwarsa.");
  if (task.direction === "outbound") {
    const settings = await getSettings(task.userId);
    if (!settings.outboundEnabled)
      return fail("Outbound dimatikan di pengaturan.");
  }
  const adapter = socialAdapter();
  try {
    const reply = task.finalReply ?? task.suggestedReply;
    if (!reply) return fail("Balasan kosong.");
    await adapter.replyToComment(account, task.sourceId, reply);
    let privateError: string | null = null;
    let privateSent = false;
    if (task.privateMessage && task.direction === "inbound") {
      const capacity = await remaining(task.userId, "private");
      if (capacity.left > 0) {
        try {
          await adapter.privateReply(
            account,
            task.sourceId,
            task.privateMessage,
          );
          privateSent = true;
        } catch (error) {
          privateError =
            error instanceof Error ? error.message : "Private reply gagal.";
        }
      } else privateError = "Batas private reply harian tercapai.";
    }
    await db
      .update(engagementTasks)
      .set({
        status: "sent",
        sentAt: new Date(),
        error: privateError,
        privateMessage: privateSent ? task.privateMessage : null,
      })
      .where(eq(engagementTasks.id, task.id));
    await recordAudit(
      task.userId,
      task.direction === "outbound"
        ? "engagement.outbound_sent"
        : "engagement.reply_sent",
      "engagement_task",
      task.id,
      { platform, private: privateSent },
      { source: "worker" },
    );
    return { kind: "done" };
  } catch (error) {
    if (error instanceof IntegrationError && error.info.retryable) throw error;
    return fail(
      error instanceof Error ? error.message : "Balasan gagal dikirim.",
    );
  }
}

// Scheduler: tasks that waited for the daily limit go out once there is room.
// Instagram only allows private replies within 7 days, so older ones are skipped.
export async function releaseWaitingTasks() {
  await db
    .update(engagementTasks)
    .set({ status: "skipped", error: "Lewat 7 hari, dilewati." })
    .where(
      and(
        eq(engagementTasks.status, "waiting_limit"),
        lt(engagementTasks.createdAt, new Date(Date.now() - 7 * DAY)),
      ),
    );
  const users = await db
    .selectDistinct({ userId: engagementTasks.userId })
    .from(engagementTasks)
    .where(eq(engagementTasks.status, "waiting_limit"))
    .limit(500);
  let released = 0;
  for (const { userId } of users) {
    const capacity = await remaining(userId, "comment");
    if (capacity.left <= 0) continue;
    const waiting = await db
      .select({ id: engagementTasks.id, ruleId: engagementTasks.ruleId })
      .from(engagementTasks)
      .where(
        and(
          eq(engagementTasks.userId, userId),
          eq(engagementTasks.status, "waiting_limit"),
        ),
      )
      .orderBy(asc(engagementTasks.createdAt))
      .limit(capacity.left);
    let offset = 0;
    for (const task of waiting) {
      if (task.ruleId) {
        const [rule] = await db
          .select({
            id: engagementRules.id,
            dailyLimit: engagementRules.dailyLimit,
          })
          .from(engagementRules)
          .where(eq(engagementRules.id, task.ruleId));
        if (rule && (await remaining(userId, "comment", rule)).left <= 0)
          continue;
      }
      await db
        .update(engagementTasks)
        .set({ status: "queued" })
        .where(eq(engagementTasks.id, task.id));
      offset += sendDelay();
      await enqueueSend(userId, task.id, offset);
      released += 1;
    }
  }
  return released;
}

// ---------- Tasks ----------

const taskFields = {
  id: engagementTasks.id,
  ruleId: engagementTasks.ruleId,
  ruleName: engagementRules.name,
  direction: engagementTasks.direction,
  platform: engagementTasks.platform,
  sourceType: engagementTasks.sourceType,
  sourceId: engagementTasks.sourceId,
  sourcePostTitle: engagementTasks.sourcePostTitle,
  sourceAuthor: engagementTasks.sourceAuthor,
  sourceText: engagementTasks.sourceText,
  action: engagementTasks.action,
  suggestedReply: engagementTasks.suggestedReply,
  finalReply: engagementTasks.finalReply,
  privateMessage: engagementTasks.privateMessage,
  status: engagementTasks.status,
  error: engagementTasks.error,
  approvedAt: engagementTasks.approvedAt,
  sentAt: engagementTasks.sentAt,
  createdAt: engagementTasks.createdAt,
};

export async function listTasks(userId: string, input: ListTasksInput) {
  const rows = await db
    .select(taskFields)
    .from(engagementTasks)
    .leftJoin(engagementRules, eq(engagementRules.id, engagementTasks.ruleId))
    .where(
      and(
        eq(engagementTasks.userId, userId),
        input.direction
          ? eq(engagementTasks.direction, input.direction)
          : undefined,
        input.status ? eq(engagementTasks.status, input.status) : undefined,
        input.platform
          ? eq(engagementTasks.platform, input.platform)
          : undefined,
      ),
    )
    .orderBy(desc(engagementTasks.createdAt), desc(engagementTasks.id))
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

async function getTask(userId: string, id: string) {
  const [row] = await db
    .select(taskFields)
    .from(engagementTasks)
    .leftJoin(engagementRules, eq(engagementRules.id, engagementTasks.ruleId))
    .where(and(eq(engagementTasks.id, id), eq(engagementTasks.userId, userId)))
    .limit(1);
  return row ?? null;
}

// Outbound replies are never sent without the creator approving each one.
export async function approveTask(userId: string, id: string, reply: string) {
  const task = await getTask(userId, id);
  if (!task) return null;
  if (task.direction !== "outbound" || task.status !== "awaiting_approval")
    throw conflict(
      "NOT_AWAITING_APPROVAL",
      "Tugas ini tidak sedang menunggu persetujuan.",
    );
  const settings = await getSettings(userId);
  if (!settings.outboundEnabled)
    throw invalid(
      "OUTBOUND_DISABLED",
      "Aktifkan outbound Threads dulu di pengaturan.",
    );
  const capacity = await remaining(userId, "outbound");
  if (capacity.left <= 0)
    throw new ServiceError(
      "limit",
      "OUTBOUND_LIMIT",
      `Batas ${capacity.limit} balasan outbound hari ini sudah tercapai.`,
    );
  await db
    .update(engagementTasks)
    .set({ status: "queued", finalReply: reply, approvedAt: new Date() })
    .where(and(eq(engagementTasks.id, id), eq(engagementTasks.userId, userId)));
  await enqueueSend(userId, id, sendDelay());
  await recordAudit(
    userId,
    "engagement.outbound_approved",
    "engagement_task",
    id,
    { platform: task.platform },
  );
  return getTask(userId, id);
}

export async function rejectTask(userId: string, id: string) {
  const task = await getTask(userId, id);
  if (!task) return null;
  if (!["awaiting_approval", "queued", "waiting_limit"].includes(task.status))
    throw conflict("TASK_LOCKED", "Tugas ini sudah selesai diproses.");
  await db
    .update(engagementTasks)
    .set({
      status: task.status === "awaiting_approval" ? "rejected" : "skipped",
    })
    .where(and(eq(engagementTasks.id, id), eq(engagementTasks.userId, userId)));
  await cancelJobs(`engagement:${id}`);
  await recordAudit(
    userId,
    task.status === "awaiting_approval"
      ? "engagement.outbound_rejected"
      : "engagement.skipped",
    "engagement_task",
    id,
  );
  return getTask(userId, id);
}

// ---------- Outbound search (Threads) ----------

export async function searchOutbound(userId: string, keyword: string) {
  const settings = await getSettings(userId);
  if (!settings.outboundEnabled)
    throw invalid(
      "OUTBOUND_DISABLED",
      "Aktifkan outbound Threads dulu di pengaturan.",
    );
  const account = await getAccountAuth(userId, "threads");
  if (!account)
    throw invalid(
      "ACCOUNT_NOT_CONNECTED",
      "Hubungkan akun Threads dulu di halaman Akun.",
    );
  let posts;
  try {
    posts = await socialAdapter().searchThreads(account, keyword);
  } catch (error) {
    throw new ServiceError(
      "unavailable",
      "THREADS_SEARCH_FAILED",
      error instanceof Error ? error.message : "Pencarian Threads gagal.",
    );
  }
  const rules = await db
    .select({
      keywords: engagementRules.keywords,
      replyTemplates: engagementRules.replyTemplates,
    })
    .from(engagementRules)
    .where(
      and(
        eq(engagementRules.userId, userId),
        eq(engagementRules.mode, "outbound"),
        eq(engagementRules.isActive, true),
      ),
    );
  const profile = await getProfile(userId);
  const candidates = posts.filter(
    (post) =>
      post.username.replace(/^@/, "") !== account.username.replace(/^@/, ""),
  );
  for (const post of candidates) {
    const text = normalize(post.text);
    const rule = rules.find((candidate) =>
      candidate.keywords.some((word) => text.includes(normalize(word))),
    );
    const template =
      rule?.replyTemplates[0] ??
      "Aku pernah pakai beberapa {produk} yang awet, rangkumannya ada di profilku ya 🙌";
    await db
      .insert(engagementTasks)
      .values({
        userId,
        direction: "outbound",
        platform: "threads",
        sourceType: "thread",
        sourceId: post.id,
        sourceAuthor: post.username,
        sourceText: post.text.slice(0, 2000),
        action: "reply",
        suggestedReply: render(template, {
          nama: post.username,
          produk: keyword,
          bio: null,
          link: profile ? bioUrl(profile.username) : null,
        }).slice(0, 500),
        status: "awaiting_approval",
      })
      .onConflictDoNothing();
  }
  await recordAudit(
    userId,
    "engagement.outbound_search",
    "engagement_task",
    null,
    { keyword, results: candidates.length },
  );
  if (!candidates.length) return [];
  return db
    .select(taskFields)
    .from(engagementTasks)
    .leftJoin(engagementRules, eq(engagementRules.id, engagementTasks.ruleId))
    .where(
      and(
        eq(engagementTasks.userId, userId),
        eq(engagementTasks.direction, "outbound"),
        inArray(
          engagementTasks.sourceId,
          candidates.map((post) => post.id),
        ),
      ),
    )
    .orderBy(desc(engagementTasks.createdAt));
}

export async function engagementStats(userId: string) {
  const [comment, privateReply, outbound] = await Promise.all([
    remaining(userId, "comment"),
    remaining(userId, "private"),
    remaining(userId, "outbound"),
  ]);
  const [counts] = await db
    .select({
      waiting: sql<number>`count(*) filter (where ${engagementTasks.status} = 'waiting_limit')::int`,
      awaitingApproval: sql<number>`count(*) filter (where ${engagementTasks.status} = 'awaiting_approval')::int`,
      queued: sql<number>`count(*) filter (where ${engagementTasks.status} = 'queued')::int`,
      sent7d: sql<number>`count(*) filter (where ${engagementTasks.status} = 'sent' and ${engagementTasks.sentAt} > now() - interval '7 days')::int`,
      failed7d: sql<number>`count(*) filter (where ${engagementTasks.status} = 'failed' and ${engagementTasks.createdAt} > now() - interval '7 days')::int`,
    })
    .from(engagementTasks)
    .where(eq(engagementTasks.userId, userId));
  const settings = await getSettings(userId);
  return {
    outboundEnabled: settings.outboundEnabled,
    limits: {
      commentReply: {
        used: comment.limit - comment.left,
        limit: comment.limit,
      },
      privateReply: {
        used: privateReply.limit - privateReply.left,
        limit: privateReply.limit,
      },
      outbound: { used: outbound.limit - outbound.left, limit: outbound.limit },
    },
    ...counts,
  };
}
