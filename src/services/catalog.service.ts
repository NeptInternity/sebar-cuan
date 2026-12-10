import "server-only";
import { and, asc, eq, ilike, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  affiliateLinks,
  catalogSearchCache,
  clickEvents,
  commissionRecords,
  products,
  savedProducts,
} from "@/db/schema";
import { goDisplayUrl, integrationsMode } from "@/lib/config";
import { hashText } from "@/lib/crypto";
import { conflict, notFound } from "@/lib/errors";
import {
  shopeeClient,
  type CatalogQuery,
  type ProductOffer,
} from "@/lib/integrations/shopee";
import type {
  CatalogSearchInput,
  UpdateSavedProductInput,
} from "@/validators/catalog";
import { loadShopeeCredentials } from "./accounts.service";
import { recordAudit } from "./audit.service";
import { ensureBioLink, shopeeFailure } from "./links.service";
import { getSettings, isUniqueViolation } from "./profile.service";

export const CATALOG_CATEGORIES = [
  "Dapur",
  "Rumah tangga",
  "Elektronik",
  "Kecantikan",
  "Olahraga",
  "Fashion",
];

const productFields = {
  id: products.id,
  externalId: products.externalProductId,
  name: products.name,
  price: products.price,
  rating: products.rating,
  salesCount: products.salesCount,
  commissionRate: products.commissionRate,
  category: products.category,
  shopName: products.shopName,
  imageUrls: products.imageUrls,
  productUrl: products.productUrl,
  cachedAt: products.cachedAt,
};

const toItem = <
  T extends { price: number; commissionRate: number; imageUrls: string[] },
>(
  row: T,
  savedId: string | null,
) => ({
  ...row,
  imageUrl: row.imageUrls[0] ?? null,
  commissionEstimate: Math.round((row.price * row.commissionRate) / 100),
  saved: Boolean(savedId),
  savedId,
});

async function upsertOffers(userId: string, offers: ProductOffer[]) {
  if (!offers.length) return [];
  const rows = await db
    .insert(products)
    .values(
      offers.map((offer) => ({
        userId,
        externalProductId: offer.externalId,
        name: offer.name,
        price: offer.price,
        rating: offer.rating,
        commissionRate: offer.commissionRate,
        imageUrls: offer.imageUrls,
        shopName: offer.shopName,
        category: offer.category,
        salesCount: offer.salesCount,
        productUrl: offer.productUrl,
        offerUrl: offer.offerUrl,
      })),
    )
    .onConflictDoUpdate({
      target: [products.userId, products.externalProductId],
      set: {
        name: sql`excluded.name`,
        price: sql`excluded.price`,
        rating: sql`excluded.rating`,
        commissionRate: sql`excluded.commission_rate`,
        imageUrls: sql`excluded.image_urls`,
        shopName: sql`excluded.shop_name`,
        category: sql`case when excluded.category = '' then ${products.category} else excluded.category end`,
        salesCount: sql`excluded.sales_count`,
        productUrl: sql`excluded.product_url`,
        offerUrl: sql`excluded.offer_url`,
        cachedAt: sql`now()`,
      },
    })
    .returning({ id: products.id, externalId: products.externalProductId });
  const byExternal = new Map(rows.map((row) => [row.externalId, row.id]));
  return offers
    .map((offer) => byExternal.get(offer.externalId)!)
    .filter(Boolean);
}

async function loadProducts(userId: string, ids: string[]) {
  if (!ids.length) return [];
  const rows = await db
    .select({ ...productFields, savedId: savedProducts.id })
    .from(products)
    .leftJoin(
      savedProducts,
      and(
        eq(savedProducts.productId, products.id),
        eq(savedProducts.userId, userId),
      ),
    )
    .where(and(eq(products.userId, userId), inArray(products.id, ids)));
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids
    .map((id) => byId.get(id))
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
    .map(({ savedId, ...row }) => toItem(row, savedId));
}

// Product search with a per-creator cache, so repeated searches do not spend
// Shopee API quota. When Shopee is down, a stale cached answer is returned.
export async function searchCatalog(userId: string, input: CatalogSearchInput) {
  const settings = await getSettings(userId);
  const query: CatalogQuery = {
    keyword: input.q || undefined,
    category: input.category || undefined,
    maxPrice: input.maxPrice,
    minRating: input.minRating,
    minCommission:
      input.minCommission ?? (settings.catalog.minCommission || undefined),
    sort: input.sort ?? settings.catalog.defaultSort,
    page: input.page,
    limit: input.limit,
  };
  const mode = integrationsMode();
  const queryHash = hashText(JSON.stringify({ ...query, mode }));
  const [cache] = await db
    .select()
    .from(catalogSearchCache)
    .where(
      and(
        eq(catalogSearchCache.userId, userId),
        eq(catalogSearchCache.queryHash, queryHash),
      ),
    )
    .limit(1);
  const ttlMs = settings.catalog.cacheTtlHours * 3_600_000;
  const fresh = cache && Date.now() - cache.fetchedAt.getTime() < ttlMs;
  const meta = {
    mode,
    sort: query.sort,
    page: query.page,
    limit: query.limit,
    categories: CATALOG_CATEGORIES,
  };

  if (cache && fresh && !input.refresh) {
    const items = await loadProducts(userId, cache.productIds);
    const hasMore = Boolean((cache.params as { hasMore?: boolean }).hasMore);
    return {
      data: items,
      meta: {
        ...meta,
        cached: true,
        stale: false,
        fetchedAt: cache.fetchedAt,
        hasMore,
      },
    };
  }

  try {
    const result = await shopeeClient(
      await loadShopeeCredentials(userId),
    ).searchProducts(query);
    const ids = await upsertOffers(userId, result.items);
    const params = { ...query, hasMore: result.hasMore } as Record<
      string,
      unknown
    >;
    const [saved] = await db
      .insert(catalogSearchCache)
      .values({ userId, queryHash, params, productIds: ids })
      .onConflictDoUpdate({
        target: [catalogSearchCache.userId, catalogSearchCache.queryHash],
        set: { params, productIds: ids, fetchedAt: sql`now()` },
      })
      .returning({ fetchedAt: catalogSearchCache.fetchedAt });
    return {
      data: await loadProducts(userId, ids),
      meta: {
        ...meta,
        cached: false,
        stale: false,
        fetchedAt: saved.fetchedAt,
        hasMore: result.hasMore,
      },
    };
  } catch (error) {
    if (cache) {
      const hasMore = Boolean((cache.params as { hasMore?: boolean }).hasMore);
      return {
        data: await loadProducts(userId, cache.productIds),
        meta: {
          ...meta,
          cached: true,
          stale: true,
          fetchedAt: cache.fetchedAt,
          hasMore,
          warning:
            "Shopee sedang tidak bisa dihubungi. Menampilkan hasil tersimpan.",
        },
      };
    }
    shopeeFailure(error);
  }
}

export async function getProduct(userId: string, productId: string) {
  const [row] = await db
    .select({ ...productFields, savedId: savedProducts.id })
    .from(products)
    .leftJoin(
      savedProducts,
      and(
        eq(savedProducts.productId, products.id),
        eq(savedProducts.userId, userId),
      ),
    )
    .where(and(eq(products.id, productId), eq(products.userId, userId)))
    .limit(1);
  if (!row) return null;
  const { savedId, ...product } = row;
  return toItem(product, savedId);
}

// ---------- Saved products (Produk Tersimpan + bio numbers) ----------

const savedFields = {
  id: savedProducts.id,
  productId: savedProducts.productId,
  note: savedProducts.note,
  bioNumber: savedProducts.bioNumber,
  bioCaption: savedProducts.bioCaption,
  showInBio: savedProducts.showInBio,
  isTopPerformer: savedProducts.isTopPerformer,
  createdAt: savedProducts.createdAt,
  name: products.name,
  price: products.price,
  rating: products.rating,
  commissionRate: products.commissionRate,
  category: products.category,
  shopName: products.shopName,
  salesCount: products.salesCount,
  imageUrl: sql<string | null>`${products.imageUrls}->>0`,
  imageUrls: products.imageUrls,
  bioLinkCode: sql<
    string | null
  >`(select ${affiliateLinks.redirectCode} from ${affiliateLinks} where ${affiliateLinks.userId} = ${savedProducts.userId} and ${affiliateLinks.productId} = ${savedProducts.productId} and ${affiliateLinks.isActive} order by (${affiliateLinks.platform} = 'bio') desc, ${affiliateLinks.createdAt} desc limit 1)`,
  linkCount: sql<number>`(select count(*)::int from ${affiliateLinks} where ${affiliateLinks.userId} = ${savedProducts.userId} and ${affiliateLinks.productId} = ${savedProducts.productId})`,
  clicks30d: sql<number>`(select count(*)::int from ${clickEvents} join ${affiliateLinks} on ${affiliateLinks.id} = ${clickEvents.affiliateLinkId} where ${affiliateLinks.productId} = ${savedProducts.productId} and ${clickEvents.userId} = ${savedProducts.userId} and not ${clickEvents.isBot} and ${clickEvents.createdAt} > now() - interval '30 days')`,
  commission30d: sql<number>`(select coalesce(sum(${commissionRecords.amount}), 0)::float from ${commissionRecords} where ${commissionRecords.userId} = ${savedProducts.userId} and ${commissionRecords.productId} = ${savedProducts.productId} and ${commissionRecords.status} <> 'cancelled' and ${commissionRecords.occurredAt} > now() - interval '30 days')`,
};

const withSavedUrls = <T extends { bioLinkCode: string | null }>(row: T) => ({
  ...row,
  bioLinkDisplay: row.bioLinkCode ? goDisplayUrl(row.bioLinkCode) : null,
});

export async function listSavedProducts(
  userId: string,
  input: { q?: string; bio?: "1" | "0" },
) {
  const rows = await db
    .select(savedFields)
    .from(savedProducts)
    .innerJoin(products, eq(products.id, savedProducts.productId))
    .where(
      and(
        eq(savedProducts.userId, userId),
        input.q ? ilike(products.name, `%${input.q}%`) : undefined,
        input.bio ? eq(savedProducts.showInBio, input.bio === "1") : undefined,
      ),
    )
    .orderBy(asc(savedProducts.bioNumber));
  return rows.map(withSavedUrls);
}

export async function getSavedProduct(userId: string, id: string) {
  const [row] = await db
    .select(savedFields)
    .from(savedProducts)
    .innerJoin(products, eq(products.id, savedProducts.productId))
    .where(and(eq(savedProducts.id, id), eq(savedProducts.userId, userId)))
    .limit(1);
  return row ? withSavedUrls(row) : null;
}

export async function saveProduct(
  userId: string,
  input: { productId: string; note: string },
) {
  const [product] = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.id, input.productId), eq(products.userId, userId)))
    .limit(1);
  if (!product) throw notFound("Produk tidak ditemukan di katalog kamu.");
  const [existing] = await db
    .select({ id: savedProducts.id })
    .from(savedProducts)
    .where(
      and(
        eq(savedProducts.userId, userId),
        eq(savedProducts.productId, input.productId),
      ),
    )
    .limit(1);
  if (existing)
    return {
      created: false,
      item: (await getSavedProduct(userId, existing.id))!,
    };
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const [row] = await db
        .insert(savedProducts)
        .values({
          userId,
          productId: input.productId,
          note: input.note,
          bioNumber: sql`(select coalesce(max(${savedProducts.bioNumber}), 0) + 1 from ${savedProducts} where ${savedProducts.userId} = ${userId})`,
        })
        .returning({ id: savedProducts.id });
      await recordAudit(userId, "product.saved", "saved_product", row.id, {
        productId: input.productId,
      });
      return { created: true, item: (await getSavedProduct(userId, row.id))! };
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      const [raced] = await db
        .select({ id: savedProducts.id })
        .from(savedProducts)
        .where(
          and(
            eq(savedProducts.userId, userId),
            eq(savedProducts.productId, input.productId),
          ),
        )
        .limit(1);
      if (raced)
        return {
          created: false,
          item: (await getSavedProduct(userId, raced.id))!,
        };
    }
  }
  throw conflict("BIO_NUMBER_BUSY", "Nomor bio sedang dipakai. Coba lagi.");
}

export async function updateSavedProduct(
  userId: string,
  id: string,
  input: UpdateSavedProductInput,
) {
  const [current] = await db
    .select({ productId: savedProducts.productId })
    .from(savedProducts)
    .where(and(eq(savedProducts.id, id), eq(savedProducts.userId, userId)))
    .limit(1);
  if (!current) return null;
  if (input.bioNumber !== undefined) {
    const [taken] = await db
      .select({ id: savedProducts.id })
      .from(savedProducts)
      .where(
        and(
          eq(savedProducts.userId, userId),
          eq(savedProducts.bioNumber, input.bioNumber),
          ne(savedProducts.id, id),
        ),
      )
      .limit(1);
    if (taken)
      throw conflict(
        "BIO_NUMBER_TAKEN",
        `Nomor ${input.bioNumber} sudah dipakai produk lain.`,
      );
  }
  // A product shown on /@username needs a working link first.
  if (input.showInBio) await ensureBioLink(userId, current.productId);
  try {
    await db
      .update(savedProducts)
      .set(input)
      .where(and(eq(savedProducts.id, id), eq(savedProducts.userId, userId)));
  } catch (error) {
    if (isUniqueViolation(error))
      throw conflict(
        "BIO_NUMBER_TAKEN",
        "Nomor bio sudah dipakai produk lain.",
      );
    throw error;
  }
  if (input.showInBio !== undefined)
    await recordAudit(
      userId,
      input.showInBio ? "bio.item_shown" : "bio.item_hidden",
      "saved_product",
      id,
    );
  return getSavedProduct(userId, id);
}

export async function removeSavedProduct(userId: string, id: string) {
  const rows = await db
    .delete(savedProducts)
    .where(and(eq(savedProducts.id, id), eq(savedProducts.userId, userId)))
    .returning({ id: savedProducts.id });
  if (rows.length)
    await recordAudit(userId, "product.unsaved", "saved_product", id);
  return rows.length > 0;
}
