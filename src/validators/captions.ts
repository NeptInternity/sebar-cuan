import { z } from "zod";

export const generateCaptionsSchema = z
  .object({
    productId: z.uuid(),
    affiliateLinkId: z.uuid().optional(),
    points: z.array(z.string().trim().min(1).max(80)).max(4).optional(),
    tone: z.enum(["santai_kak", "santai_kamu", "formal"]).optional(),
  })
  .strict();

export type GenerateCaptionsInput = z.infer<typeof generateCaptionsSchema>;
