import { z } from "zod";
import { platformSchema } from "./common";

export const shopeeCredentialsSchema = z
  .object({
    appId: z
      .string()
      .trim()
      .regex(/^\d{5,20}$/, "AppID Shopee berupa angka."),
    secret: z.string().trim().min(8).max(200),
  })
  .strict();

export const platformParamSchema = platformSchema;

export const oauthCallbackSchema = z
  .object({
    code: z.string().min(1).max(2000).optional(),
    state: z.string().min(1).max(500),
    error: z.string().max(200).optional(),
    error_description: z.string().max(500).optional(),
    error_reason: z.string().max(200).optional(),
  })
  .passthrough();

export type ShopeeCredentialsInput = z.infer<typeof shopeeCredentialsSchema>;
