import "server-only";
import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { mediaAssets, products } from "@/db/schema";
import { invalid, notFound } from "@/lib/errors";
import { createUploadUrl, publicUrlFor } from "@/lib/storage";
import type { CreateRenderInput, CreateUploadInput } from "@/validators/media";
import { recordAudit } from "./audit.service";
import { enqueueJob } from "./jobs.service";
import { getSettings } from "./profile.service";

const mediaFields = {
  id: mediaAssets.id,
  type: mediaAssets.type,
  source: mediaAssets.source,
  publicUrl: mediaAssets.publicUrl,
  mimeType: mediaAssets.mimeType,
  fileName: mediaAssets.fileName,
  durationSec: mediaAssets.durationSec,
  width: mediaAssets.width,
  height: mediaAssets.height,
  sizeBytes: mediaAssets.sizeBytes,
  status: mediaAssets.status,
  progress: mediaAssets.progress,
  renderSpec: mediaAssets.renderSpec,
  error: mediaAssets.error,
  createdAt: mediaAssets.createdAt,
  updatedAt: mediaAssets.updatedAt,
};

export async function getMedia(userId: string, id: string) {
  const [row] = await db
    .select(mediaFields)
    .from(mediaAssets)
    .where(and(eq(mediaAssets.id, id), eq(mediaAssets.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function listMedia(
  userId: string,
  input: { status?: string; limit: number },
) {
  return db
    .select(mediaFields)
    .from(mediaAssets)
    .where(
      and(
        eq(mediaAssets.userId, userId),
        input.status ? eq(mediaAssets.status, input.status) : undefined,
      ),
    )
    .orderBy(desc(mediaAssets.createdAt))
    .limit(input.limit);
}

// Step 1 of an upload: reserve a row and hand back a short-lived upload URL.
export async function createUpload(userId: string, input: CreateUploadInput) {
  const id = randomUUID();
  const key = `media/${id}.${input.mimeType === "video/quicktime" ? "mov" : "mp4"}`;
  await db.insert(mediaAssets).values({
    id,
    userId,
    type: "video",
    source: "upload",
    storageKey: key,
    mimeType: input.mimeType,
    fileName: input.fileName,
    sizeBytes: input.sizeBytes,
    status: "uploading",
  });
  return {
    media: await getMedia(userId, id),
    upload: createUploadUrl(key, input.mimeType, input.sizeBytes),
  };
}

// Step 2: the browser finished uploading; the worker checks format, ratio and duration.
export async function completeUpload(userId: string, id: string) {
  const [row] = await db
    .update(mediaAssets)
    .set({ status: "processing", progress: 0, error: null })
    .where(
      and(
        eq(mediaAssets.id, id),
        eq(mediaAssets.userId, userId),
        eq(mediaAssets.status, "uploading"),
      ),
    )
    .returning({ id: mediaAssets.id });
  if (!row) {
    const existing = await getMedia(userId, id);
    if (!existing) throw notFound("Video tidak ditemukan.");
    if (existing.status !== "uploading") return existing;
  }
  await enqueueJob({
    type: "probe_media",
    userId,
    payload: { mediaId: id },
    dedupeKey: `media:${id}`,
  });
  await recordAudit(userId, "media.uploaded", "media_asset", id);
  return getMedia(userId, id);
}

// Images may only come from the chosen product, so the worker never fetches
// arbitrary URLs on a creator's behalf.
export async function createRender(userId: string, input: CreateRenderInput) {
  const [product] = await db
    .select({ imageUrls: products.imageUrls })
    .from(products)
    .where(and(eq(products.id, input.productId), eq(products.userId, userId)))
    .limit(1);
  if (!product) throw notFound("Produk tidak ditemukan di katalog kamu.");
  const allowed = new Set(product.imageUrls);
  if (input.imageUrls.some((url) => !allowed.has(url)))
    throw invalid(
      "IMAGE_NOT_ALLOWED",
      "Gunakan gambar dari produk yang dipilih.",
      "imageUrls",
    );
  const settings = await getSettings(userId);
  const id = randomUUID();
  await db.insert(mediaAssets).values({
    id,
    userId,
    type: "video",
    source: "render",
    storageKey: `media/${id}.mp4`,
    mimeType: "video/mp4",
    fileName: `${input.title.slice(0, 40)}.mp4`,
    status: "queued",
    renderSpec: {
      imageUrls: input.imageUrls,
      title: input.title,
      price: input.price,
      points: input.points,
      cta: input.cta,
      durationSec: input.durationSec,
      affiliateLabel: settings.caption.videoAffiliateLabel,
    },
  });
  await enqueueJob({
    type: "render_video",
    userId,
    payload: { mediaId: id },
    dedupeKey: `media:${id}`,
    maxAttempts: 2,
  });
  await recordAudit(userId, "media.render_requested", "media_asset", id, {
    durationSec: input.durationSec,
  });
  return getMedia(userId, id);
}

// ---------- Worker updates ----------

export async function loadMediaForWorker(id: string) {
  const [row] = await db
    .select()
    .from(mediaAssets)
    .where(eq(mediaAssets.id, id))
    .limit(1);
  return row ?? null;
}

export async function setMediaProgress(
  id: string,
  progress: number,
  status = "processing",
) {
  await db
    .update(mediaAssets)
    .set({ progress: Math.max(0, Math.min(99, Math.round(progress))), status })
    .where(eq(mediaAssets.id, id));
}

export async function markMediaReady(
  id: string,
  info: {
    durationSec: number;
    width: number;
    height: number;
    sizeBytes: number;
    storageKey: string;
  },
) {
  await db
    .update(mediaAssets)
    .set({
      ...info,
      status: "ready",
      progress: 100,
      error: null,
      publicUrl: publicUrlFor(info.storageKey),
    })
    .where(eq(mediaAssets.id, id));
}

export async function markMediaFailed(id: string, error: string) {
  await db
    .update(mediaAssets)
    .set({ status: "failed", error: error.slice(0, 500) })
    .where(eq(mediaAssets.id, id));
}
