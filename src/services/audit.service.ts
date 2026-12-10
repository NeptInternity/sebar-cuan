import "server-only";
import { and, desc, eq, gte, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, notifications } from "@/db/schema";
import type { Executor } from "./jobs.service";

export type AuditSource = "web" | "worker" | "scheduler" | "webhook";

export async function recordAudit(
  userId: string,
  action: string,
  entityType: string,
  entityId: string | null,
  metadata: Record<string, unknown> = {},
  options: { source?: AuditSource; ipHash?: string | null } = {},
  executor: Executor = db,
) {
  await executor.insert(auditLogs).values({
    userId,
    action,
    entityType,
    entityId,
    metadata,
    source: options.source ?? "web",
    ipHash: options.ipHash ?? null,
  });
}

export async function notify(
  userId: string,
  type: string,
  title: string,
  message: string,
  executor: Executor = db,
) {
  await executor.insert(notifications).values({ userId, type, title, message });
}

export async function listNotifications(
  userId: string,
  { limit, unreadOnly }: { limit: number; unreadOnly: boolean },
) {
  const rows = await db
    .select({
      id: notifications.id,
      type: notifications.type,
      title: notifications.title,
      message: notifications.message,
      isRead: notifications.isRead,
      createdAt: notifications.createdAt,
    })
    .from(notifications)
    .where(
      and(
        eq(notifications.userId, userId),
        unreadOnly ? eq(notifications.isRead, false) : undefined,
      ),
    )
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
  const [{ unread }] = await db
    .select({ unread: sql<number>`count(*)::int` })
    .from(notifications)
    .where(
      and(eq(notifications.userId, userId), eq(notifications.isRead, false)),
    );
  return { data: rows, meta: { unread } };
}

export async function markNotificationsRead(userId: string, ids?: string[]) {
  const rows = await db
    .update(notifications)
    .set({ isRead: true })
    .where(
      and(
        eq(notifications.userId, userId),
        ids?.length ? inArray(notifications.id, ids) : undefined,
      ),
    )
    .returning({ id: notifications.id });
  return rows.length;
}

export async function listAuditLogs(
  userId: string,
  {
    q,
    days,
    limit,
    offset,
  }: { q?: string; days: number; limit: number; offset: number },
) {
  const pattern = q ? `%${q}%` : null;
  const rows = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      metadata: auditLogs.metadata,
      source: auditLogs.source,
      ipHash: auditLogs.ipHash,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.userId, userId),
        gte(auditLogs.createdAt, sql`now() - make_interval(days => ${days})`),
        pattern
          ? or(
              ilike(auditLogs.action, pattern),
              ilike(auditLogs.entityType, pattern),
              ilike(sql`coalesce(${auditLogs.entityId}, '')`, pattern),
              ilike(sql`${auditLogs.metadata}::text`, pattern),
            )
          : undefined,
      ),
    )
    .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
    .limit(limit + 1)
    .offset(offset);
  return {
    data: rows.slice(0, limit).map((row) => ({
      ...row,
      ipHash: row.ipHash
        ? `${row.ipHash.slice(0, 4)}…${row.ipHash.slice(-3)}`
        : null,
    })),
    meta: { limit, offset, hasMore: rows.length > limit },
  };
}
