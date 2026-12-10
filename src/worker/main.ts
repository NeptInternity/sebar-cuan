// Sebar Cuan background worker: publishing, retries, video rendering,
// engagement replies, analytics sync and token refresh.
//
//   npm run worker            keep running (production / development)
//   npm run worker -- --once  process every job that is due now, then exit
//
// Environment comes from .env.local / .env like the web app.
import { hostname } from "node:os";
import nextEnv from "@next/env";
import type { JobType } from "@/services/jobs.service";

nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

const once = process.argv.includes("--once");
const workerId = `${hostname()}-${process.pid}`;
const IDLE_MS = 1000;
const MEDIA_TYPES: JobType[] = ["render_video", "probe_media"];
const OTHER_TYPES: JobType[] = [
  "publish_target",
  "engagement_send",
  "sync_analytics",
  "refresh_tokens",
  "release_engagement",
];

let stopping = false;
const log = (message: string) => console.log(`[worker] ${message}`);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  // Imported after the environment is loaded: the database module reads it.
  const jobs = await import("@/services/jobs.service");
  const { onJobExhausted, runJob, schedulerTick } = await import("./handlers");

  async function loop(name: string, types: JobType[]) {
    while (!stopping) {
      const job = await jobs
        .claimNextJob(workerId, types)
        .catch((error: unknown) => {
          log(
            `${name}: queue unavailable (${error instanceof Error ? error.name : "UnknownError"})`,
          );
          return null;
        });
      if (!job) {
        if (once) return;
        await sleep(IDLE_MS);
        continue;
      }
      const started = Date.now();
      try {
        const outcome = await runJob(job);
        if (outcome.kind === "retry")
          await jobs.requeueJob(job.id, outcome.delayMs);
        else await jobs.completeJob(job.id);
        log(
          `${job.type} ${outcome.kind === "retry" ? `again in ${Math.round(outcome.delayMs / 1000)}s` : "done"} (${Date.now() - started} ms)`,
        );
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unknown error";
        await jobs.failJob(job, message);
        if (job.attempts >= job.maxAttempts)
          await onJobExhausted(job, message).catch(() => undefined);
        log(
          `${job.type} failed (attempt ${job.attempts}/${job.maxAttempts}): ${message.slice(0, 160)}`,
        );
      }
    }
  }

  const scheduler = once
    ? null
    : setInterval(() => {
        schedulerTick(log).catch((error: unknown) =>
          log(
            `scheduler error: ${error instanceof Error ? error.message.slice(0, 160) : "unknown"}`,
          ),
        );
      }, 15_000);

  log(
    `started (${process.env.INTEGRATIONS_MODE === "live" ? "live" : "mock"} mode${once ? ", once" : ""})`,
  );
  await Promise.all([loop("main", OTHER_TYPES), loop("media", MEDIA_TYPES)]);
  if (scheduler) clearInterval(scheduler);
  log("stopped");
  process.exit(0);
}

for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.on(signal, () => {
    if (stopping) process.exit(1);
    stopping = true;
    log(`${signal} received, finishing current job`);
  });

main().catch((error: unknown) => {
  console.error(
    "[worker] fatal:",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
});
