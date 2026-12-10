import { z } from "zod";
import {
  ENGAGEMENT_CAPS,
  PLATFORM_DAILY_POST_CAP,
  TIMEZONES,
  USERNAME_PATTERN,
} from "@/lib/sebar/constants";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    USERNAME_PATTERN,
    "3–24 karakter: huruf kecil, angka, titik, atau garis bawah.",
  );

export const updateProfileSchema = z
  .object({
    username: usernameSchema.optional(),
    displayName: z.string().trim().min(1).max(80).optional(),
    bio: z.string().trim().max(280).optional(),
    timezone: z.enum(TIMEZONES).optional(),
    notificationEmail: z.union([z.email(), z.literal("")]).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Isi minimal satu kolom.");

export const updateSettingsSchema = z
  .object({
    limits: z
      .object({
        commentReplyDailyLimit: z
          .number()
          .int()
          .min(0)
          .max(ENGAGEMENT_CAPS.commentReply),
        privateReplyDailyLimit: z
          .number()
          .int()
          .min(0)
          .max(ENGAGEMENT_CAPS.privateReply),
        outboundDailyLimit: z
          .number()
          .int()
          .min(0)
          .max(ENGAGEMENT_CAPS.outbound),
        instagramPostDailyLimit: z
          .number()
          .int()
          .min(0)
          .max(PLATFORM_DAILY_POST_CAP.instagram),
      })
      .partial()
      .strict()
      .optional(),
    caption: z
      .object({
        captionTone: z.enum(["santai_kak", "santai_kamu", "formal"]),
        defaultHashtags: z.string().trim().max(200),
        instagramCtaPattern: z.string().trim().min(1).max(120),
        aiCaptionEnabled: z.boolean(),
        videoAffiliateLabel: z.boolean(),
      })
      .partial()
      .strict()
      .optional(),
    catalog: z
      .object({
        preferredCategories: z.array(z.string().trim().min(1).max(40)).max(10),
        minCommission: z.number().min(0).max(100),
        defaultSort: z.enum(["commission", "sales", "price_asc", "price_desc"]),
        cacheTtlHours: z.number().int().min(1).max(24),
      })
      .partial()
      .strict()
      .optional(),
    outboundEnabled: z.boolean().optional(),
  })
  .strict()
  .refine(
    (value) => Object.keys(value).length > 0,
    "Isi minimal satu pengaturan.",
  );

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
