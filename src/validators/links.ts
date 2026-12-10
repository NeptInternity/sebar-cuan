import { z } from "zod";
import { CLICK_SOURCES } from "@/lib/sebar/constants";

const shopeeUrl = z
  .url()
  .max(2000)
  .refine((value) => {
    const host = new URL(value).hostname.toLowerCase();
    return ["shopee.co.id", "shp.ee", "s.shopee.co.id", "id.shp.ee"].some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`),
    );
  }, "Gunakan link produk Shopee Indonesia.");

export const createLinkSchema = z
  .object({
    productId: z.uuid().optional(),
    url: shopeeUrl.optional(),
    label: z.string().trim().min(1).max(120).optional(),
    platform: z.enum(CLICK_SOURCES),
    campaign: z
      .string()
      .trim()
      .regex(
        /^[A-Za-z0-9]{0,30}$/,
        "Kampanye hanya huruf dan angka, tanpa spasi.",
      )
      .optional(),
  })
  .strict()
  .refine(
    (value) => Boolean(value.productId) !== Boolean(value.url),
    "Pilih produk dari katalog atau tempel satu link Shopee.",
  );

export const updateLinkSchema = z
  .object({
    label: z.string().trim().min(1).max(120).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Isi minimal satu kolom.");

export const listLinksSchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    platform: z.enum(CLICK_SOURCES).optional(),
    productId: z.uuid().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
  })
  .strict();

export const linkStatsSchema = z
  .object({ days: z.coerce.number().int().min(1).max(90).default(30) })
  .strict();

export type CreateLinkInput = z.infer<typeof createLinkSchema>;
export type ListLinksInput = z.infer<typeof listLinksSchema>;
