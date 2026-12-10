import "server-only";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  affiliateLinks,
  clickEvents,
  commissionRecords,
  contentPosts,
  products,
} from "@/db/schema";
import { goDisplayUrl, goUrl } from "@/lib/config";
import { hashIp, randomCode } from "@/lib/crypto";
import { invalid, notFound, ServiceError } from "@/lib/errors";
import { IntegrationError } from "@/lib/integrations/http";
import { shopeeClient } from "@/lib/integrations/shopee";
import {
  CLICK_SOURCES,
  MAX_SUB_IDS,
  type ClickSource,
} from "@/lib/sebar/constants";
import type { CreateLinkInput, ListLinksInput } from "@/validators/links";
import { loadShopeeCredentials } from "./accounts.service";
import { recordAudit } from "./audit.service";
import { isUniqueViolation } from "./profile.service";

// Turns Shopee API problems into messages the creator can act on.
export function shopeeFailure(error: unknown): never {
  if (error instanceof IntegrationError) {
    if (error.info.code === "SHOPEE_NOT_CONNECTED")
      throw invalid("SHOPEE_NOT_CONNECTED", error.message);
    throw new ServiceError(
      "unavailable",
      "SHOPEE_UNAVAILABLE",
      `Shopee belum bisa dihubungi: ${error.message}`,
    );
  }
  throw error;
}

const subId = (value: string) =>
  value.replace(/[^A-Za-z0-9]/g, "").slice(0, 30);

const linkFields = {
  id: affiliateLinks.id,
  code: affiliateLinks.redirectCode,
  label: affiliateLinks.label,
  shortUrl: affiliateLinks.shortUrl,
  originalUrl: affiliateLinks.originalUrl,
  platform: affiliateLinks.platform,
  campaign: affiliateLinks.campaign,
  subIds: affiliateLinks.subIds,
  isActive: affiliateLinks.isActive,
  productId: affiliateLinks.productId,
  productName: products.name,
  productImage: sql<string | null>`${products.imageUrls}->>0`,
  createdAt: affiliateLinks.createdAt,
  clicks: sql<number>`(select count(*)::int from ${clickEvents} where ${clickEvents.affiliateLinkId} = ${affiliateLinks.id} and not ${clickEvents.isBot})`,
  clicks7d: sql<number>`(select count(*)::int from ${clickEvents} where ${clickEvents.affiliateLinkId} = ${affiliateLinks.id} and not ${clickEvents.isBot} and ${clickEvents.createdAt} > now() - interval '7 days')`,
  orders: sql<number>`(select count(distinct ${commissionRecords.orderId})::int from ${commissionRecords} where ${commissionRecords.affiliateLinkId} = ${affiliateLinks.id} and ${commissionRecords.status} <> 'cancelled')`,
  commission: sql<number>`(select coalesce(sum(${commissionRecords.amount}), 0)::float from ${commissionRecords} where ${commissionRecords.affiliateLinkId} = ${affiliateLinks.id} and ${commissionRecords.status} <> 'cancelled')`,
};

type LinkRow = { code: string } & Record<string, unknown>;
const withUrls = <T extends LinkRow>(row: T) => ({
  ...row,
  goUrl: goUrl(row.code),
  goDisplay: goDisplayUrl(row.code),
});

export async function getLink(userId: string, id: string) {
  const [row] = await db
    .select(linkFields)
    .from(affiliateLinks)
    .leftJoin(products, eq(products.id, affiliateLinks.productId))
    .where(and(eq(affiliateLinks.id, id), eq(affiliateLinks.userId, userId)))
    .limit(1);
  return row ? withUrls(row) : null;
}

export async function listLinks(userId: string, input: ListLinksInput) {
  const pattern = input.q ? `%${input.q}%` : null;
  const rows = await db
    .select(linkFields)
    .from(affiliateLinks)
    .leftJoin(products, eq(products.id, affiliateLinks.productId))
    .where(
      and(
        eq(affiliateLinks.userId, userId),
        input.platform
          ? eq(affiliateLinks.platform, input.platform)
          : undefined,
        input.productId
          ? eq(affiliateLinks.productId, input.productId)
          : undefined,
        pattern
          ? or(
              ilike(affiliateLinks.label, pattern),
              ilike(affiliateLinks.redirectCode, pattern),
              ilike(sql`coalesce(${affiliateLinks.campaign}, '')`, pattern),
            )
          : undefined,
      ),
    )
    .orderBy(desc(affiliateLinks.createdAt), desc(affiliateLinks.id))
    .limit(input.limit + 1)
    .offset(input.offset);
  return {
    data: rows.slice(0, input.limit).map(withUrls),
    meta: {
      limit: input.limit,
      offset: input.offset,
      hasMore: rows.length > input.limit,
    },
  };
}

// Creates a Shopee short link with sub IDs, wrapped in our own /go/<kode>
// redirect so every click is counted before the visitor reaches Shopee.
export async function createLink(userId: string, input: CreateLinkInput) {
  let originalUrl = input.url ?? null;
  let label = input.label ?? null;
  if (input.productId) {
    const [product] = await db
      .select({
        name: products.name,
        productUrl: products.productUrl,
        offerUrl: products.offerUrl,
      })
      .from(products)
      .where(and(eq(products.id, input.productId), eq(products.userId, userId)))
      .limit(1);
    if (!product) throw notFound("Produk tidak ditemukan di katalog kamu.");
    originalUrl = product.offerUrl || product.productUrl;
    label ??= product.name;
  }
  if (!originalUrl)
    throw invalid(
      "URL_REQUIRED",
      "Pilih produk atau tempel link Shopee.",
      "url",
    );
  const client = shopeeClient(await loadShopeeCredentials(userId));

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode(7);
    const subIds = ["sebar", input.platform, input.campaign ?? "", code]
      .map(subId)
      .filter(Boolean)
      .slice(0, MAX_SUB_IDS);
    let shortUrl: string;
    try {
      shortUrl = await client.generateShortLink(originalUrl, subIds);
    } catch (error) {
      shopeeFailure(error);
    }
    try {
      const [link] = await db
        .insert(affiliateLinks)
        .values({
          userId,
          productId: input.productId ?? null,
          label: (label ?? "Link Shopee").slice(0, 120),
          originalUrl,
          shortUrl,
          redirectCode: code,
          subIds,
          platform: input.platform,
          campaign: input.campaign || null,
        })
        .returning({ id: affiliateLinks.id });
      await recordAudit(userId, "link.created", "affiliate_link", link.id, {
        code,
        platform: input.platform,
      });
      return (await getLink(userId, link.id))!;
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }
  throw new ServiceError(
    "conflict",
    "CODE_EXHAUSTED",
    "Tidak bisa membuat kode link. Coba lagi.",
  );
}

export async function updateLink(
  userId: string,
  id: string,
  input: { label?: string; isActive?: boolean },
) {
  const [row] = await db
    .update(affiliateLinks)
    .set(input)
    .where(and(eq(affiliateLinks.id, id), eq(affiliateLinks.userId, userId)))
    .returning({ code: affiliateLinks.redirectCode });
  if (!row) return null;
  codeCache.delete(row.code);
  if (input.isActive !== undefined)
    await recordAudit(
      userId,
      input.isActive ? "link.activated" : "link.deactivated",
      "affiliate_link",
      id,
    );
  return getLink(userId, id);
}

// The bio page needs one link per product; reuse it when it exists.
export async function ensureBioLink(userId: string, productId: string) {
  const [existing] = await db
    .select({ id: affiliateLinks.id })
    .from(affiliateLinks)
    .where(
      and(
        eq(affiliateLinks.userId, userId),
        eq(affiliateLinks.productId, productId),
        eq(affiliateLinks.platform, "bio"),
        eq(affiliateLinks.isActive, true),
      ),
    )
    .limit(1);
  if (existing) return existing.id;
  return (await createLink(userId, { productId, platform: "bio" })).id;
}

export async function linkStats(userId: string, id: string, days: number) {
  const link = await getLink(userId, id);
  if (!link) return null;
  const since = sql`now() - make_interval(days => ${days})`;
  const where = and(
    eq(clickEvents.affiliateLinkId, id),
    eq(clickEvents.userId, userId),
    eq(clickEvents.isBot, false),
    sql`${clickEvents.createdAt} > ${since}`,
  );
  const daily = await db
    .select({
      date: sql<string>`to_char(${clickEvents.createdAt} at time zone 'Asia/Jakarta', 'YYYY-MM-DD')`,
      clicks: sql<number>`count(*)::int`,
    })
    .from(clickEvents)
    .where(where)
    .groupBy(sql`1`)
    .orderBy(sql`1`);
  const bySource = await db
    .select({
      platform: clickEvents.platform,
      clicks: sql<number>`count(*)::int`,
    })
    .from(clickEvents)
    .where(where)
    .groupBy(clickEvents.platform);
  const byDevice = await db
    .select({ device: clickEvents.device, clicks: sql<number>`count(*)::int` })
    .from(clickEvents)
    .where(where)
    .groupBy(clickEvents.device);
  const [bots] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(clickEvents)
    .where(
      and(
        eq(clickEvents.affiliateLinkId, id),
        eq(clickEvents.isBot, true),
        sql`${clickEvents.createdAt} > ${since}`,
      ),
    );
  return { link, days, daily, bySource, byDevice, botClicks: bots.count };
}

// ---------- Public redirect ----------

type CachedLink = {
  id: string;
  userId: string;
  shortUrl: string;
  isActive: boolean;
  platform: string;
};
const codeCache = new Map<
  string,
  { value: CachedLink | null; expires: number }
>();

export async function getLinkByCode(code: string): Promise<CachedLink | null> {
  const cached = codeCache.get(code);
  if (cached && cached.expires > Date.now()) return cached.value;
  const [row] = await db
    .select({
      id: affiliateLinks.id,
      userId: affiliateLinks.userId,
      shortUrl: affiliateLinks.shortUrl,
      isActive: affiliateLinks.isActive,
      platform: affiliateLinks.platform,
    })
    .from(affiliateLinks)
    .where(eq(affiliateLinks.redirectCode, code))
    .limit(1);
  if (codeCache.size > 5000) codeCache.clear();
  codeCache.set(code, { value: row ?? null, expires: Date.now() + 60_000 });
  return row ?? null;
}

const BOT_PATTERN =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|meta-externalagent|whatsapp|telegram|discord|curl|wget|python|httpclient|axios|node-fetch|headless|lighthouse/i;

function detectSource(
  param: string | null,
  referer: string | null,
  userAgent: string,
  fallback: string,
): ClickSource {
  if (param && (CLICK_SOURCES as readonly string[]).includes(param))
    return param as ClickSource;
  const hint = `${referer ?? ""} ${userAgent}`.toLowerCase();
  if (/threads\.(net|com)|barcelona/.test(hint)) return "threads";
  if (/instagram/.test(hint)) return "instagram";
  if (/facebook\.com|fban|fbav|fb_iab|m\.facebook|l\.facebook/.test(hint))
    return "facebook";
  if (
    (CLICK_SOURCES as readonly string[]).includes(fallback) &&
    fallback !== "direct" &&
    referer
  )
    return fallback as ClickSource;
  return referer ? (fallback === "bio" ? "bio" : "direct") : "direct";
}

function detectDevice(userAgent: string) {
  if (/ipad|tablet/i.test(userAgent)) return "tablet";
  if (/mobi|android|iphone|ipod/i.test(userAgent)) return "mobile";
  return "desktop";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function recordClick(
  link: CachedLink,
  meta: {
    source: string | null;
    contentId: string | null;
    referer: string | null;
    userAgent: string | null;
    ip: string | null;
  },
) {
  const userAgent = (meta.userAgent ?? "").slice(0, 400);
  let contentPostId: string | null = null;
  if (meta.contentId && UUID.test(meta.contentId)) {
    const [post] = await db
      .select({ id: contentPosts.id })
      .from(contentPosts)
      .where(
        and(
          eq(contentPosts.id, meta.contentId),
          eq(contentPosts.userId, link.userId),
        ),
      )
      .limit(1);
    contentPostId = post?.id ?? null;
  }
  await db.insert(clickEvents).values({
    userId: link.userId,
    affiliateLinkId: link.id,
    platform: detectSource(meta.source, meta.referer, userAgent, link.platform),
    contentPostId,
    referer: meta.referer ? meta.referer.slice(0, 300) : null,
    device: detectDevice(userAgent),
    isBot: !userAgent || BOT_PATTERN.test(userAgent),
    ipHash: hashIp(meta.ip),
    userAgent: userAgent || null,
  });
}
