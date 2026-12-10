import { eq } from "drizzle-orm";
import { db } from "@/db";
import { engagementTasks, postTargets } from "@/db/schema";
import { refreshExpiringTokens } from "@/services/accounts.service";
import {
  enqueueSyncForAllUsers,
  syncAnalytics,
} from "@/services/analytics.service";
import { recomputeContentStatus } from "@/services/content.service";
import {
  releaseWaitingTasks,
  sendEngagementTask,
} from "@/services/engagement.service";
import { recoverStaleJobs, type Job } from "@/services/jobs.service";
import { markMediaFailed } from "@/services/media.service";
import {
  processPublishTarget,
  type JobOutcome,
} from "@/services/publish.service";
import { probeMedia, renderVideo } from "./media";

const DONE: JobOutcome = { kind: "done" };
const id = (job: Job, key: string) =>
  String((job.payload as Record<string, unknown>)[key] ?? "");

export async function runJob(job: Job): Promise<JobOutcome> {
  switch (job.type) {
    case "publish_target":
      return processPublishTarget(id(job, "targetId"));
    case "engagement_send":
      return sendEngagementTask(id(job, "taskId"));
    case "render_video":
      await renderVideo(id(job, "mediaId"));
      return DONE;
    case "probe_media":
      await probeMedia(id(job, "mediaId"));
      return DONE;
    case "sync_analytics":
      if (job.userId) await syncAnalytics(job.userId);
      return DONE;
    case "refresh_tokens":
      await refreshExpiringTokens();
      return DONE;
    case "release_engagement":
      await releaseWaitingTasks();
      return DONE;
    default:
      return DONE;
  }
}

// Called once a job has used all its attempts, so the item it worked on does
// not stay "in progress" forever.
export async function onJobExhausted(job: Job, message: string) {
  if (job.type === "publish_target") {
    const targetId = id(job, "targetId");
    const [target] = await db
      .update(postTargets)
      .set({
        status: "failed",
        lastError: message.slice(0, 500),
        containerId: null,
      })
      .where(eq(postTargets.id, targetId))
      .returning({ contentPostId: postTargets.contentPostId });
    if (target) await recomputeContentStatus(target.contentPostId);
  }
  if (job.type === "engagement_send")
    await db
      .update(engagementTasks)
      .set({ status: "failed", error: message.slice(0, 500) })
      .where(eq(engagementTasks.id, id(job, "taskId")));
  if (job.type === "render_video" || job.type === "probe_media")
    await markMediaFailed(id(job, "mediaId"), message);
}

// Periodic maintenance. Every task is idempotent, so two workers running it
// at the same time is harmless.
const timers: Record<string, number> = {};
const every = (name: string, ms: number) => {
  if (Date.now() - (timers[name] ?? 0) < ms) return false;
  timers[name] = Date.now();
  return true;
};

export async function schedulerTick(log: (message: string) => void) {
  if (every("recover", 60_000)) {
    const recovered = await recoverStaleJobs();
    if (recovered) log(`recovered ${recovered} stale job(s)`);
  }
  if (every("release", 10 * 60_000)) {
    const released = await releaseWaitingTasks();
    if (released) log(`released ${released} waiting engagement task(s)`);
  }
  if (every("refresh", 60 * 60_000)) {
    const refreshed = await refreshExpiringTokens();
    if (refreshed) log(`checked ${refreshed} expiring token(s)`);
  }
  if (every("sync", 6 * 60 * 60_000)) {
    const queued = await enqueueSyncForAllUsers();
    if (queued) log(`queued analytics sync for ${queued} creator(s)`);
  }
}
