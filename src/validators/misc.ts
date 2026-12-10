import { z } from "zod";
import { CLICK_SOURCES } from "@/lib/sebar/constants";

export const notificationsSchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(50).default(20),
    unread: z.enum(["1", "0"]).optional(),
  })
  .strict();

export const markReadSchema = z
  .object({ ids: z.array(z.uuid()).max(100).optional() })
  .strict();

export const auditLogsSchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    days: z.coerce.number().int().min(1).max(365).default(30),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
  })
  .strict();

export const analyticsSchema = z
  .object({
    days: z.enum(["7", "30", "90"]).default("30").transform(Number),
    platform: z.enum(CLICK_SOURCES).optional(),
    productId: z.uuid().optional(),
  })
  .strict();

export const deletionSchema = z
  .object({
    scope: z.enum(["tokens", "all"]),
    confirm: z.literal("HAPUS", { error: 'Ketik "HAPUS" untuk konfirmasi.' }),
  })
  .strict();

export const ticketSchema = z.string().regex(/^DEL-[A-Z0-9]{10}$/);
