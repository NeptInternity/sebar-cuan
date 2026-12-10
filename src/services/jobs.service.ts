import "server-only";
import { and, eq, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { jobs } from "@/db/schema";

export type JobType =
  | "publish_target"
  | "render_video"
  | "probe_media"
  | "engagement_send"
  | "sync_analytics"
  | "refresh_tokens"
  | "release_engagement";

export type Job = typeof jobs.$inferSelect;
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type Executor = typeof db | Tx;

// Enqueue once per dedupe key: a second live job with the same key is ignored.
export async function enqueueJob(
  input: {
    type: JobType;
    userId?: string | null;
    payload?: Record<string, unknown>;
    runAt?: Date;
    dedupeKey?: string;
    maxAttempts?: number;
  },
  executor: Executor = db,
) {
  const [job] = await executor
    .insert(jobs)
    .values({
      type: input.type,
      userId: input.userId ?? null,
      payload: input.payload ?? {},
      runAt: input.runAt ?? new Date(),
      dedupeKey: input.dedupeKey ?? null,
      maxAttempts: input.maxAttempts ?? 5,
    })
    .onConflictDoNothing()
    .returning({ id: jobs.id });
  return job ?? null;
}

export async function claimNextJob(workerId: string, types?: JobType[]) {
  return db.transaction(async (tx) => {
    const [next] = await tx
      .select({ id: jobs.id })
      .from(jobs)
      .where(
        and(
          eq(jobs.status, "queued"),
          lte(jobs.runAt, sql`now()`),
          types?.length ? inArray(jobs.type, types) : undefined,
        ),
      )
      .orderBy(jobs.runAt, jobs.createdAt)
      .limit(1)
      .for("update", { skipLocked: true });
    if (!next) return null;
    const [job] = await tx
      .update(jobs)
      .set({
        status: "running",
        lockedAt: new Date(),
        lockedBy: workerId,
        attempts: sql`${jobs.attempts} + 1`,
      })
      .where(eq(jobs.id, next.id))
      .returning();
    return job;
  });
}

export async function completeJob(id: string) {
  await db
    .update(jobs)
    .set({ status: "done", lockedAt: null, lastError: null })
    .where(eq(jobs.id, id));
}

// Put a job back without counting it as a failure (e.g. a container still processing).
export async function requeueJob(id: string, delayMs: number) {
  await db
    .update(jobs)
    .set({
      status: "queued",
      runAt: new Date(Date.now() + delayMs),
      lockedAt: null,
      lockedBy: null,
      attempts: sql`greatest(${jobs.attempts} - 1, 0)`,
    })
    .where(eq(jobs.id, id));
}

export async function failJob(job: Job, error: string) {
  const exhausted = job.attempts >= job.maxAttempts;
  await db
    .update(jobs)
    .set({
      status: exhausted ? "failed" : "queued",
      runAt: new Date(
        Date.now() + Math.min(2 ** job.attempts * 15_000, 30 * 60_000),
      ),
      lockedAt: null,
      lockedBy: null,
      lastError: error.slice(0, 500),
    })
    .where(eq(jobs.id, job.id));
}

export async function cancelJobs(dedupeKey: string, executor: Executor = db) {
  await executor
    .update(jobs)
    .set({ status: "cancelled" })
    .where(and(eq(jobs.dedupeKey, dedupeKey), eq(jobs.status, "queued")));
}

export async function rescheduleJob(
  dedupeKey: string,
  runAt: Date,
  executor: Executor = db,
) {
  await executor
    .update(jobs)
    .set({ runAt })
    .where(and(eq(jobs.dedupeKey, dedupeKey), eq(jobs.status, "queued")));
}

// Jobs left "running" by a crashed worker go back to the queue.
export async function recoverStaleJobs() {
  const rows = await db
    .update(jobs)
    .set({ status: "queued", lockedAt: null, lockedBy: null })
    .where(
      and(
        eq(jobs.status, "running"),
        lte(jobs.lockedAt, sql`now() - interval '15 minutes'`),
      ),
    )
    .returning({ id: jobs.id });
  return rows.length;
}
