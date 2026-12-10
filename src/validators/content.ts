import { z } from "zod";
import {
  ALL_TARGET_TYPES,
  PLATFORMS,
  TARGET_TYPES,
} from "@/lib/sebar/constants";
import { platformSchema } from "./common";

const caption = z.string().max(12_000);
export const captionsSchema = z
  .object({
    instagram: caption.default(""),
    facebook: caption.default(""),
    threads: caption.default(""),
  })
  .strict();

const targetSchema = z
  .object({
    platform: platformSchema,
    targetType: z.enum(ALL_TARGET_TYPES as [string, ...string[]]),
  })
  .strict()
  .refine(
    (target) =>
      (TARGET_TYPES[target.platform] as readonly string[]).includes(
        target.targetType,
      ),
    {
      message: "Format ini tidak tersedia untuk platform tersebut.",
      path: ["targetType"],
    },
  );

const targetsSchema = z
  .array(targetSchema)
  .min(1, "Pilih minimal satu platform.")
  .max(PLATFORMS.length)
  .refine(
    (targets) =>
      new Set(targets.map((target) => target.platform)).size === targets.length,
    "Satu platform cukup satu format per konten.",
  );

const isoDate = z.iso
  .datetime({ offset: true })
  .transform((value) => new Date(value));

export const createContentSchema = z
  .object({
    clientRequestId: z.uuid(),
    title: z.string().trim().min(1).max(120),
    productId: z.uuid().optional(),
    affiliateLinkId: z.uuid().optional(),
    mediaAssetId: z.uuid().optional(),
    captions: captionsSchema,
    targets: targetsSchema,
    action: z.enum(["draft", "publish", "schedule"]),
    scheduledAt: isoDate.optional(),
  })
  .strict()
  .refine((value) => value.action !== "schedule" || value.scheduledAt, {
    message: "Pilih tanggal dan jam jadwal.",
    path: ["scheduledAt"],
  });

export const updateContentSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    productId: z.uuid().nullable().optional(),
    affiliateLinkId: z.uuid().nullable().optional(),
    mediaAssetId: z.uuid().nullable().optional(),
    captions: z
      .object({ instagram: caption, facebook: caption, threads: caption })
      .partial()
      .strict()
      .optional(),
    targets: targetsSchema.optional(),
    scheduledAt: isoDate.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Isi minimal satu kolom.");

export const publishContentSchema = z
  .object({
    action: z.enum(["publish", "schedule"]),
    scheduledAt: isoDate.optional(),
  })
  .strict()
  .refine((value) => value.action !== "schedule" || value.scheduledAt, {
    message: "Pilih tanggal dan jam jadwal.",
    path: ["scheduledAt"],
  });

export const CONTENT_STATUSES = [
  "draft",
  "scheduled",
  "publishing",
  "published",
  "partial",
  "failed",
  "cancelled",
] as const;

export const listContentSchema = z
  .object({
    status: z.enum(CONTENT_STATUSES).optional(),
    platform: platformSchema.optional(),
    q: z.string().trim().max(100).optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
  })
  .strict();

const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal YYYY-MM-DD.");
export const calendarSchema = z
  .object({ from: day, to: day, platform: platformSchema.optional() })
  .strict()
  .refine(
    (value) => value.from <= value.to,
    "Tanggal awal harus sebelum tanggal akhir.",
  )
  .refine(
    (value) =>
      (new Date(value.to).getTime() - new Date(value.from).getTime()) /
        86_400_000 <=
      62,
    "Rentang kalender maksimal 62 hari.",
  );

export const rescheduleTargetSchema = z
  .object({ scheduledAt: isoDate })
  .strict();

export const publishLogsSchema = z
  .object({
    status: z
      .enum(["processing", "published", "failed", "postponed"])
      .optional(),
    platform: platformSchema.optional(),
    days: z.coerce.number().int().min(1).max(90).default(30),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
  })
  .strict();

export type CreateContentInput = z.infer<typeof createContentSchema>;
export type UpdateContentInput = z.infer<typeof updateContentSchema>;
export type ListContentInput = z.infer<typeof listContentSchema>;
export type TargetInput = z.infer<typeof targetSchema>;
