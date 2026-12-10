import { z } from "zod";
import { RENDER_RULES, VIDEO_RULES } from "@/lib/sebar/constants";

export const createUploadSchema = z
  .object({
    fileName: z.string().trim().min(1).max(200),
    mimeType: z.enum(VIDEO_RULES.mimeTypes),
    sizeBytes: z
      .number()
      .int()
      .positive()
      .max(VIDEO_RULES.maxBytes, "Ukuran video maksimal 300 MB."),
  })
  .strict();

export const createRenderSchema = z
  .object({
    productId: z.uuid(),
    imageUrls: z
      .array(z.string().min(1).max(1000))
      .min(
        RENDER_RULES.minImages,
        `Pilih minimal ${RENDER_RULES.minImages} gambar.`,
      )
      .max(
        RENDER_RULES.maxImages,
        `Maksimal ${RENDER_RULES.maxImages} gambar.`,
      ),
    title: z.string().trim().min(1).max(60),
    price: z.string().trim().min(1).max(30),
    points: z.array(z.string().trim().min(1).max(60)).max(3).default([]),
    cta: z.string().trim().min(1).max(60),
    durationSec: z.union([z.literal(15), z.literal(20), z.literal(30)]),
  })
  .strict();

export const listMediaSchema = z
  .object({
    status: z
      .enum(["uploading", "queued", "processing", "ready", "failed"])
      .optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();

export type CreateUploadInput = z.infer<typeof createUploadSchema>;
export type CreateRenderInput = z.infer<typeof createRenderSchema>;
