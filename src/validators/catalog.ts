import { z } from "zod";

export const catalogSearchSchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    category: z.string().trim().max(40).optional(),
    maxPrice: z.coerce.number().positive().max(100_000_000).optional(),
    minRating: z.coerce.number().min(0).max(5).optional(),
    minCommission: z.coerce.number().min(0).max(100).optional(),
    sort: z.enum(["commission", "sales", "price_asc", "price_desc"]).optional(),
    page: z.coerce.number().int().min(1).max(50).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    refresh: z.enum(["1", "true"]).optional(),
  })
  .strict();

export const saveProductSchema = z
  .object({
    productId: z.uuid(),
    note: z.string().trim().max(500).default(""),
  })
  .strict();

export const updateSavedProductSchema = z
  .object({
    note: z.string().trim().max(500).optional(),
    bioCaption: z.string().trim().max(120).optional(),
    showInBio: z.boolean().optional(),
    bioNumber: z.number().int().min(1).max(9999).optional(),
    isTopPerformer: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Isi minimal satu kolom.");

export const listSavedSchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    bio: z.enum(["1", "0"]).optional(),
  })
  .strict();

export type CatalogSearchInput = z.infer<typeof catalogSearchSchema>;
export type UpdateSavedProductInput = z.infer<typeof updateSavedProductSchema>;
