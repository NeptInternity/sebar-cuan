import { z } from "zod";
import { ENGAGEMENT_CAPS } from "@/lib/sebar/constants";
import { platformSchema } from "./common";

const keywords = z
  .array(z.string().trim().toLowerCase().min(1).max(40))
  .min(1, "Isi minimal satu kata kunci.")
  .max(20)
  .transform((values) => [...new Set(values)]);
const templates = z
  .array(z.string().trim().min(1).max(300))
  .min(1, "Isi minimal satu template balasan.")
  .max(10);
const platforms = z
  .array(platformSchema)
  .min(1, "Pilih minimal satu platform.")
  .transform((values) => [...new Set(values)]);

const ruleShape = {
  name: z.string().trim().min(1).max(80),
  mode: z.enum(["inbound", "outbound"]).default("inbound"),
  platforms,
  keywords,
  replyTemplates: templates,
  sendPrivateReply: z.boolean().default(false),
  dailyLimit: z
    .number()
    .int()
    .min(1)
    .max(ENGAGEMENT_CAPS.commentReply)
    .default(50),
  postScope: z.enum(["all", "single"]).default("all"),
  postTargetId: z.uuid().nullable().optional(),
  isActive: z.boolean().default(true),
};

export const createRuleSchema = z
  .object(ruleShape)
  .strict()
  .refine((rule) => rule.postScope === "all" || rule.postTargetId, {
    message: "Pilih postingan untuk aturan khusus satu post.",
    path: ["postTargetId"],
  })
  .refine(
    (rule) =>
      rule.mode === "inbound" ||
      rule.platforms.every((platform) => platform === "threads"),
    {
      message: "Outbound hanya tersedia untuk Threads.",
      path: ["platforms"],
    },
  );

export const updateRuleSchema = z
  .object({
    name: ruleShape.name.optional(),
    platforms: platforms.optional(),
    keywords: keywords.optional(),
    replyTemplates: templates.optional(),
    sendPrivateReply: z.boolean().optional(),
    dailyLimit: z
      .number()
      .int()
      .min(1)
      .max(ENGAGEMENT_CAPS.commentReply)
      .optional(),
    postScope: z.enum(["all", "single"]).optional(),
    postTargetId: z.uuid().nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Isi minimal satu kolom.");

export const TASK_STATUSES = [
  "queued",
  "waiting_limit",
  "awaiting_approval",
  "sent",
  "failed",
  "skipped",
  "rejected",
] as const;

export const listTasksSchema = z
  .object({
    direction: z.enum(["inbound", "outbound"]).optional(),
    status: z.enum(TASK_STATUSES).optional(),
    platform: platformSchema.optional(),
    limit: z.coerce.number().int().min(1).max(100).default(30),
    offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
  })
  .strict();

export const outboundSearchSchema = z
  .object({ keyword: z.string().trim().min(2).max(60) })
  .strict();

export const approveTaskSchema = z
  .object({ reply: z.string().trim().min(1).max(500) })
  .strict();

export type CreateRuleInput = z.infer<typeof createRuleSchema>;
export type UpdateRuleInput = z.infer<typeof updateRuleSchema>;
export type ListTasksInput = z.infer<typeof listTasksSchema>;
