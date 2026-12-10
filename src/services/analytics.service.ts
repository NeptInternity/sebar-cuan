import "server-only";
import { and, desc, eq, gte, inArray, isNotNull, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  affiliateLinks,
  analyticsMetrics,
  clickEvents,
  commissionRecords,
  contentPosts,
  notifications,
  postTargets,
  products,
  savedProducts,
} from "@/db/schema";
import { integrationsMode } from "@/lib/config";
import { shopeeClient } from "@/lib/integrations/shopee";
import { socialAdapter } from "@/lib/integrations/social";
import type { Platform } from "@/lib/sebar/constants";
import { localDate, startOfLocalDay } from "@/lib/sebar/format";
import {
  getShopeeStatus,
  getAccountAuth,
  listSocialAccounts,
  loadShopeeCredentials,
} from "./accounts.service";
import { recordAudit } from "./audit.service";
import { creatorTimezone } from "./content.service";
import { enqueueJob } from "./jobs.service";

const DAY = 86_400_000;
const VALID_ORDER = ["pending", "completed", "validated"];

const pct = (current: number, previous: number) =>
  previous === 0
    ? current > 0
      ? 100
      : 0
    : Math.round(((current - previous) / previous) * 100);

async function countClicks(
  userId: string,
  from: Date,
  to: Date,
  platform?: string,
  productId?: string,
) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(clickEvents)
    .innerJoin(
      affiliateLinks,
      eq(affiliateLinks.id, clickEvents.affiliateLinkId),
    )
    .where(
      and(
        eq(clickEvents.userId, userId),
        eq(clickEvents.isBot, false),
        gte(clickEvents.createdAt, from),
        lt(clickEvents.createdAt, to),
        platform ? eq(clickEvents.platform, platform) : undefined,
        productId ? eq(affiliateLinks.productId, productId) : undefined,
      ),
    );
  return row.count;
}

async function sumCommission(
  userId: string,
  from: Date,
  to: Date,
  options: { statuses?: string[]; platform?: string; productId?: string } = {},
) {
  const [row] = await db
    .select({
      orders: sql<number>`count(distinct ${commissionRecords.orderId})::int`,
      amount: sql<number>`coalesce(sum(${commissionRecords.amount}), 0)::float`,
    })
    .from(commissionRecords)
    .where(
      and(
        eq(commissionRecords.userId, userId),
        inArray(commissionRecords.status, options.statuses ?? VALID_ORDER),
        gte(commissionRecords.occurredAt, from),
        lt(commissionRecords.occurredAt, to),
        options.platform
          ? eq(commissionRecords.platform, options.platform)
          : undefined,
        options.productId
          ? eq(commissionRecords.productId, options.productId)
          : undefined,
      ),
    );
  return row;
}

async function sumViews(
  userId: string,
  fromDate: string,
  toDate: string,
  platform?: string,
) {
  const [row] = await db
    .select({
      views: sql<number>`coalesce(sum(${analyticsMetrics.metricValue}), 0)::float`,
    })
    .from(analyticsMetrics)
    .where(
      and(
        eq(analyticsMetrics.userId, userId),
        eq(analyticsMetrics.metricName, "views"),
        sql`${analyticsMetrics.periodDate} >= ${fromDate}::date and ${analyticsMetrics.periodDate} < ${toDate}::date`,
        platform ? eq(analyticsMetrics.platform, platform) : undefined,
      ),
    );
  return Math.round(row.views);
}

// ---------- Beranda ----------

export async function getDashboard(userId: string) {
  const timezone = await creatorTimezone(userId);
  const now = new Date();
  const todayKey = localDate(now, timezone);
  const today = startOfLocalDay(todayKey, timezone);
  const tomorrow = new Date(today.getTime() + DAY);
  const yesterday = new Date(today.getTime() - DAY);
  const monthStart = startOfLocalDay(`${todayKey.slice(0, 7)}-01`, timezone);
  const prevMonthStart = startOfLocalDay(
    localDate(new Date(monthStart.getTime() - 15 * DAY), timezone).slice(0, 7) +
      "-01",
    timezone,
  );
  const prevMonthSameDay = new Date(
    prevMonthStart.getTime() + (now.getTime() - monthStart.getTime()),
  );
  const weekStart = new Date(today.getTime() - 6 * DAY);
  const prevWeekStart = new Date(weekStart.getTime() - 7 * DAY);

  const [
    clicksToday,
    clicksYesterday,
    ordersMonth,
    ordersPrevMonth,
    viewsWeek,
    viewsPrevWeek,
  ] = await Promise.all([
    countClicks(userId, today, tomorrow),
    countClicks(userId, yesterday, today),
    sumCommission(userId, monthStart, tomorrow),
    sumCommission(userId, prevMonthStart, prevMonthSameDay),
    sumViews(
      userId,
      localDate(weekStart, timezone),
      localDate(tomorrow, timezone),
    ),
    sumViews(
      userId,
      localDate(prevWeekStart, timezone),
      localDate(weekStart, timezone),
    ),
  ]);

  const [scheduled] = await db
    .select({
      count: sql<number>`count(*)::int`,
      platforms: sql<number>`count(distinct ${postTargets.platform})::int`,
    })
    .from(postTargets)
    .where(
      and(
        eq(postTargets.userId, userId),
        inArray(postTargets.status, ["pending", "processing", "published"]),
        gte(postTargets.scheduledAt, today),
        lt(postTargets.scheduledAt, tomorrow),
      ),
    );

  // Commission per month for the last 8 months, link-in-bio vs other sources.
  const months = await db
    .select({
      month: sql<string>`to_char(${commissionRecords.occurredAt} at time zone ${timezone}, 'YYYY-MM')`,
      bio: sql<number>`coalesce(sum(${commissionRecords.amount}) filter (where ${commissionRecords.platform} = 'bio'), 0)::float`,
      direct: sql<number>`coalesce(sum(${commissionRecords.amount}) filter (where ${commissionRecords.platform} is distinct from 'bio'), 0)::float`,
    })
    .from(commissionRecords)
    .where(
      and(
        eq(commissionRecords.userId, userId),
        inArray(commissionRecords.status, VALID_ORDER),
        gte(
          commissionRecords.occurredAt,
          new Date(monthStart.getTime() - 7 * 31 * DAY),
        ),
      ),
    )
    .groupBy(sql`1`)
    .orderBy(sql`1`);
  const monthly: { month: string; bio: number; direct: number }[] = [];
  for (let back = 7; back >= 0; back--) {
    const [year, month] = todayKey.slice(0, 7).split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1 - back, 1));
    const key = date.toISOString().slice(0, 7);
    const found = months.find((row) => row.month === key);
    monthly.push({
      month: key,
      bio: found?.bio ?? 0,
      direct: found?.direct ?? 0,
    });
  }

  const bioTop = await db
    .select({
      id: savedProducts.id,
      bioNumber: savedProducts.bioNumber,
      name: products.name,
      price: products.price,
      imageUrl: sql<string | null>`${products.imageUrls}->>0`,
      isTopPerformer: savedProducts.isTopPerformer,
      showInBio: savedProducts.showInBio,
      clicks: sql<number>`(select count(*)::int from ${clickEvents} join ${affiliateLinks} on ${affiliateLinks.id} = ${clickEvents.affiliateLinkId} where ${affiliateLinks.productId} = ${savedProducts.productId} and ${clickEvents.userId} = ${userId} and not ${clickEvents.isBot} and ${clickEvents.createdAt} > now() - interval '30 days')`,
    })
    .from(savedProducts)
    .innerJoin(products, eq(products.id, savedProducts.productId))
    .where(
      and(eq(savedProducts.userId, userId), eq(savedProducts.showInBio, true)),
    )
    .orderBy(desc(sql`8`), desc(savedProducts.bioNumber))
    .limit(4);

  const recent = await db
    .select({
      id: postTargets.id,
      contentId: contentPosts.id,
      title: contentPosts.title,
      platform: postTargets.platform,
      targetType: postTargets.targetType,
      status: postTargets.status,
      attempts: postTargets.attempts,
      lastError: postTargets.lastError,
      scheduledAt: postTargets.scheduledAt,
      publishedAt: postTargets.publishedAt,
      permalink: postTargets.permalink,
    })
    .from(postTargets)
    .innerJoin(contentPosts, eq(contentPosts.id, postTargets.contentPostId))
    .where(
      and(
        eq(postTargets.userId, userId),
        sql`${postTargets.status} <> 'draft'`,
      ),
    )
    .orderBy(
      desc(
        sql`coalesce(${postTargets.publishedAt}, ${postTargets.scheduledAt})`,
      ),
    )
    .limit(8);

  const count = async (query: Promise<{ count: number }[]>) =>
    (await query)[0]?.count ?? 0;
  const counts = {
    links: await count(
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(affiliateLinks)
        .where(eq(affiliateLinks.userId, userId)),
    ),
    contents: await count(
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(contentPosts)
        .where(eq(contentPosts.userId, userId)),
    ),
    unread: await count(
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(notifications)
        .where(
          and(
            eq(notifications.userId, userId),
            eq(notifications.isRead, false),
          ),
        ),
    ),
  };
  const accounts = await listSocialAccounts(userId);
  const shopee = await getShopeeStatus(userId);

  return {
    timezone,
    mode: integrationsMode(),
    stats: {
      clicksToday: {
        value: clicksToday,
        delta: pct(clicksToday, clicksYesterday),
      },
      ordersThisMonth: {
        value: ordersMonth.orders,
        commission: ordersMonth.amount,
        delta: pct(ordersMonth.orders, ordersPrevMonth.orders),
      },
      viewsThisWeek: { value: viewsWeek, delta: pct(viewsWeek, viewsPrevWeek) },
      scheduledToday: {
        value: scheduled.count,
        platforms: scheduled.platforms,
      },
    },
    monthlyCommission: monthly,
    bioTop,
    recentTargets: recent,
    accounts,
    unreadNotifications: counts.unread,
    onboarding: {
      shopeeConnected: shopee.connected || integrationsMode() === "mock",
      socialsConnected: accounts.filter((account) => account.connected).length,
      hasLink: counts.links > 0,
      hasContent: counts.contents > 0,
    },
  };
}

// ---------- Analitik ----------

export async function getAnalytics(
  userId: string,
  input: { days: number; platform?: string; productId?: string },
) {
  const timezone = await creatorTimezone(userId);
  const now = new Date();
  const end = new Date(
    startOfLocalDay(localDate(now, timezone), timezone).getTime() + DAY,
  );
  const start = new Date(end.getTime() - input.days * DAY);
  const prevStart = new Date(start.getTime() - input.days * DAY);
  const { platform, productId } = input;

  const [clicks, prevClicks, money, prevMoney, views, prevViews] =
    await Promise.all([
      countClicks(userId, start, end, platform, productId),
      countClicks(userId, prevStart, start, platform, productId),
      sumCommission(userId, start, end, { platform, productId }),
      sumCommission(userId, prevStart, start, { platform, productId }),
      productId
        ? Promise.resolve(0)
        : sumViews(
            userId,
            localDate(start, timezone),
            localDate(end, timezone),
            platform,
          ),
      productId
        ? Promise.resolve(0)
        : sumViews(
            userId,
            localDate(prevStart, timezone),
            localDate(start, timezone),
            platform,
          ),
    ]);

  const dayExpr = (column: unknown) =>
    sql<string>`to_char(${column} at time zone ${timezone}, 'YYYY-MM-DD')`;
  const clickDays = await db
    .select({
      date: dayExpr(clickEvents.createdAt),
      clicks: sql<number>`count(*)::int`,
    })
    .from(clickEvents)
    .innerJoin(
      affiliateLinks,
      eq(affiliateLinks.id, clickEvents.affiliateLinkId),
    )
    .where(
      and(
        eq(clickEvents.userId, userId),
        eq(clickEvents.isBot, false),
        gte(clickEvents.createdAt, start),
        lt(clickEvents.createdAt, end),
        platform ? eq(clickEvents.platform, platform) : undefined,
        productId ? eq(affiliateLinks.productId, productId) : undefined,
      ),
    )
    .groupBy(sql`1`);
  const orderDays = await db
    .select({
      date: dayExpr(commissionRecords.occurredAt),
      orders: sql<number>`count(distinct ${commissionRecords.orderId})::int`,
      commission: sql<number>`coalesce(sum(${commissionRecords.amount}), 0)::float`,
    })
    .from(commissionRecords)
    .where(
      and(
        eq(commissionRecords.userId, userId),
        inArray(commissionRecords.status, VALID_ORDER),
        gte(commissionRecords.occurredAt, start),
        lt(commissionRecords.occurredAt, end),
        platform ? eq(commissionRecords.platform, platform) : undefined,
        productId ? eq(commissionRecords.productId, productId) : undefined,
      ),
    )
    .groupBy(sql`1`);
  const daily = Array.from({ length: input.days }, (_, index) => {
    const date = localDate(
      new Date(start.getTime() + index * DAY + 12 * 3_600_000),
      timezone,
    );
    const clickRow = clickDays.find((row) => row.date === date);
    const orderRow = orderDays.find((row) => row.date === date);
    return {
      date,
      clicks: clickRow?.clicks ?? 0,
      orders: orderRow?.orders ?? 0,
      commission: orderRow?.commission ?? 0,
    };
  });

  const platformClicks = await db
    .select({
      platform: clickEvents.platform,
      clicks: sql<number>`count(*)::int`,
    })
    .from(clickEvents)
    .innerJoin(
      affiliateLinks,
      eq(affiliateLinks.id, clickEvents.affiliateLinkId),
    )
    .where(
      and(
        eq(clickEvents.userId, userId),
        eq(clickEvents.isBot, false),
        gte(clickEvents.createdAt, start),
        lt(clickEvents.createdAt, end),
        productId ? eq(affiliateLinks.productId, productId) : undefined,
      ),
    )
    .groupBy(clickEvents.platform);
  const platformMoney = await db
    .select({
      platform: commissionRecords.platform,
      orders: sql<number>`count(distinct ${commissionRecords.orderId})::int`,
      commission: sql<number>`coalesce(sum(${commissionRecords.amount}), 0)::float`,
    })
    .from(commissionRecords)
    .where(
      and(
        eq(commissionRecords.userId, userId),
        inArray(commissionRecords.status, VALID_ORDER),
        gte(commissionRecords.occurredAt, start),
        lt(commissionRecords.occurredAt, end),
        productId ? eq(commissionRecords.productId, productId) : undefined,
      ),
    )
    .groupBy(commissionRecords.platform);
  const byPlatform = ["instagram", "bio", "threads", "facebook", "direct"]
    .map((name) => ({
      platform: name,
      clicks: platformClicks.find((row) => row.platform === name)?.clicks ?? 0,
      orders:
        platformMoney.find((row) => (row.platform ?? "direct") === name)
          ?.orders ?? 0,
      commission:
        platformMoney.find((row) => (row.platform ?? "direct") === name)
          ?.commission ?? 0,
    }))
    .filter((row) => !platform || row.platform === platform);

  const byProduct = await db
    .select({
      productId: products.id,
      name: products.name,
      imageUrl: sql<string | null>`${products.imageUrls}->>0`,
      isTopPerformer: sql<boolean>`coalesce(${savedProducts.isTopPerformer}, false)`,
      clicks: sql<number>`(select count(*)::int from ${clickEvents} join ${affiliateLinks} on ${affiliateLinks.id} = ${clickEvents.affiliateLinkId} where ${affiliateLinks.productId} = ${products.id} and ${clickEvents.userId} = ${userId} and not ${clickEvents.isBot} and ${clickEvents.createdAt} >= ${start} and ${clickEvents.createdAt} < ${end} ${platform ? sql`and ${clickEvents.platform} = ${platform}` : sql``})`,
      orders: sql<number>`(select count(distinct ${commissionRecords.orderId})::int from ${commissionRecords} where ${commissionRecords.productId} = ${products.id} and ${commissionRecords.userId} = ${userId} and ${commissionRecords.status} <> 'cancelled' and ${commissionRecords.occurredAt} >= ${start} and ${commissionRecords.occurredAt} < ${end} ${platform ? sql`and ${commissionRecords.platform} = ${platform}` : sql``})`,
      commission: sql<number>`(select coalesce(sum(${commissionRecords.amount}), 0)::float from ${commissionRecords} where ${commissionRecords.productId} = ${products.id} and ${commissionRecords.userId} = ${userId} and ${commissionRecords.status} <> 'cancelled' and ${commissionRecords.occurredAt} >= ${start} and ${commissionRecords.occurredAt} < ${end} ${platform ? sql`and ${commissionRecords.platform} = ${platform}` : sql``})`,
    })
    .from(products)
    .leftJoin(
      savedProducts,
      and(
        eq(savedProducts.productId, products.id),
        eq(savedProducts.userId, userId),
      ),
    )
    .where(
      and(
        eq(products.userId, userId),
        productId ? eq(products.id, productId) : undefined,
        sql`exists (select 1 from ${affiliateLinks} where ${affiliateLinks.productId} = ${products.id})`,
      ),
    )
    .orderBy(desc(sql`7`), desc(sql`5`))
    .limit(10);

  // Drizzle prints bare column names when there is one FROM table, so the
  // correlated subqueries name the outer columns explicitly.
  const byContent = await db
    .select({
      contentId: contentPosts.id,
      title: contentPosts.title,
      publishedAt: contentPosts.publishedAt,
      platforms: sql<
        { platform: Platform; targetType: string; permalink: string | null }[]
      >`(select coalesce(json_agg(json_build_object('platform', ${postTargets.platform}, 'targetType', ${postTargets.targetType}, 'permalink', ${postTargets.permalink})), '[]'::json) from ${postTargets} where ${postTargets.contentPostId} = "content_posts"."id" and ${postTargets.status} = 'published' ${platform ? sql`and ${postTargets.platform} = ${platform}` : sql``})`,
      views: sql<number>`(select coalesce(sum(${analyticsMetrics.metricValue}), 0)::float from ${analyticsMetrics} join ${postTargets} on "post_targets"."id" = "analytics_metrics"."entity_id" where ${postTargets.contentPostId} = "content_posts"."id" and ${analyticsMetrics.metricName} = 'views' and ${analyticsMetrics.periodDate} >= ${localDate(start, timezone)}::date ${platform ? sql`and ${analyticsMetrics.platform} = ${platform}` : sql``})`,
      clicks: sql<number>`(select count(*)::int from ${clickEvents} where ${clickEvents.contentPostId} = "content_posts"."id" and not ${clickEvents.isBot} and ${clickEvents.createdAt} >= ${start} ${platform ? sql`and ${clickEvents.platform} = ${platform}` : sql``})`,
      linkClicks: sql<number>`(select count(*)::int from ${clickEvents} where ${clickEvents.affiliateLinkId} = "content_posts"."affiliate_link_id" and not ${clickEvents.isBot} and ${clickEvents.createdAt} >= ${start} ${platform ? sql`and ${clickEvents.platform} = ${platform}` : sql``})`,
      commission: sql<number>`(select coalesce(sum(${commissionRecords.amount}), 0)::float from ${commissionRecords} where ${commissionRecords.affiliateLinkId} = "content_posts"."affiliate_link_id" and ${commissionRecords.status} <> 'cancelled' and ${commissionRecords.occurredAt} >= ${start})`,
    })
    .from(contentPosts)
    .where(
      and(
        eq(contentPosts.userId, userId),
        inArray(contentPosts.status, ["published", "partial"]),
        productId ? eq(contentPosts.productId, productId) : undefined,
        platform
          ? sql`exists (select 1 from ${postTargets} where ${postTargets.contentPostId} = ${contentPosts.id} and ${postTargets.platform} = ${platform} and ${postTargets.status} = 'published')`
          : undefined,
      ),
    )
    .orderBy(desc(sql`8`), desc(sql`5`))
    .limit(10);

  return {
    timezone,
    days: input.days,
    totals: {
      clicks: { value: clicks, delta: pct(clicks, prevClicks) },
      orders: {
        value: money.orders,
        delta: pct(money.orders, prevMoney.orders),
      },
      commission: {
        value: money.amount,
        delta: pct(money.amount, prevMoney.amount),
      },
      views: { value: views, delta: pct(views, prevViews) },
      conversionRate: clicks
        ? Math.round((money.orders / clicks) * 1000) / 10
        : 0,
      clickThroughRate: views ? Math.round((clicks / views) * 1000) / 10 : 0,
    },
    daily,
    byPlatform,
    byProduct,
    byContent: byContent.map((row) => ({
      ...row,
      clicks: row.clicks || row.linkClicks,
    })),
  };
}

// ---------- Sync (worker) ----------

export async function requestSync(userId: string) {
  const job = await enqueueJob({
    type: "sync_analytics",
    userId,
    payload: {},
    dedupeKey: `sync:${userId}`,
    maxAttempts: 3,
  });
  return { queued: Boolean(job) };
}

// Mock mode: one order for every 25 real clicks on a link, so the dashboard
// shows believable commission without a Shopee account.
async function syncMockCommissions(userId: string) {
  const rows = await db.execute<{
    link_id: string;
    code: string;
    platform: string;
    product_id: string | null;
    external_id: string | null;
    price: string | null;
    rate: string | null;
    sub_ids: string[];
    created_at: string;
    rn: number;
  }>(sql`
    select * from (
      select ${affiliateLinks.id} as link_id, ${affiliateLinks.redirectCode} as code, ${affiliateLinks.platform} as platform,
             ${affiliateLinks.productId} as product_id, ${products.externalProductId} as external_id,
             ${products.price} as price, ${products.commissionRate} as rate, ${affiliateLinks.subIds} as sub_ids,
             ${clickEvents.createdAt} as created_at,
             row_number() over (partition by ${clickEvents.affiliateLinkId} order by ${clickEvents.createdAt}, ${clickEvents.id})::int as rn
      from ${clickEvents}
      join ${affiliateLinks} on ${affiliateLinks.id} = ${clickEvents.affiliateLinkId}
      left join ${products} on ${products.id} = ${affiliateLinks.productId}
      where ${clickEvents.userId} = ${userId} and not ${clickEvents.isBot}
    ) ranked where rn % 25 = 0`);
  let count = 0;
  for (const row of rows.rows) {
    const price = Number(row.price ?? 100_000);
    const occurredAt = new Date(row.created_at);
    const status =
      Date.now() - occurredAt.getTime() > 7 * DAY ? "completed" : "pending";
    await db
      .insert(commissionRecords)
      .values({
        userId,
        orderId: `MOCK-${row.code}-${row.rn / 25}`,
        itemId: row.external_id ?? "0",
        productId: row.product_id,
        affiliateLinkId: row.link_id,
        platform: row.platform,
        subIds: row.sub_ids,
        amount: Math.round((price * Number(row.rate ?? 8)) / 100),
        orderAmount: price,
        status,
        occurredAt,
      })
      .onConflictDoUpdate({
        target: [
          commissionRecords.userId,
          commissionRecords.orderId,
          commissionRecords.itemId,
        ],
        set: { status, syncedAt: new Date() },
      });
    count += 1;
  }
  return count;
}

// Live mode: Shopee conversion report, attributed by the exact sub ID string.
async function syncShopeeCommissions(userId: string) {
  const credentials = await loadShopeeCredentials(userId);
  if (!credentials) return 0;
  const conversions = await shopeeClient(credentials).conversionReport(
    new Date(Date.now() - 30 * DAY),
    new Date(),
  );
  const links = await db
    .select({
      id: affiliateLinks.id,
      productId: affiliateLinks.productId,
      platform: affiliateLinks.platform,
      subIds: affiliateLinks.subIds,
    })
    .from(affiliateLinks)
    .where(eq(affiliateLinks.userId, userId));
  const bySubIds = new Map(links.map((link) => [link.subIds.join("-"), link]));
  for (const conversion of conversions) {
    const link = bySubIds.get(conversion.utmContent);
    await db
      .insert(commissionRecords)
      .values({
        userId,
        orderId: conversion.orderId,
        itemId: conversion.itemId,
        productId: link?.productId ?? null,
        affiliateLinkId: link?.id ?? null,
        platform: link?.platform ?? null,
        subIds: conversion.utmContent ? conversion.utmContent.split("-") : [],
        amount: conversion.commission,
        orderAmount: conversion.orderAmount,
        status: conversion.status,
        occurredAt: conversion.purchaseTime,
      })
      .onConflictDoUpdate({
        target: [
          commissionRecords.userId,
          commissionRecords.orderId,
          commissionRecords.itemId,
        ],
        set: {
          status: conversion.status,
          amount: conversion.commission,
          syncedAt: new Date(),
        },
      });
  }
  return conversions.length;
}

// Views are stored as daily increments so a week can be summed directly;
// "views_total" keeps the last cumulative value per post.
async function syncInsights(userId: string) {
  const timezone = await creatorTimezone(userId);
  const today = localDate(new Date(), timezone);
  const targets = await db
    .select({
      id: postTargets.id,
      platform: postTargets.platform,
      targetType: postTargets.targetType,
      externalPostId: postTargets.externalPostId,
    })
    .from(postTargets)
    .where(
      and(
        eq(postTargets.userId, userId),
        eq(postTargets.status, "published"),
        isNotNull(postTargets.externalPostId),
        gte(postTargets.publishedAt, new Date(Date.now() - 30 * DAY)),
      ),
    )
    .limit(200);
  const adapter = socialAdapter();
  let synced = 0;
  for (const target of targets) {
    const account = await getAccountAuth(userId, target.platform as Platform);
    if (!account || !target.externalPostId) continue;
    let insight;
    try {
      insight = await adapter.insights(
        account,
        target.externalPostId,
        target.targetType,
      );
    } catch {
      continue;
    }
    const [previous] = await db
      .select({ value: analyticsMetrics.metricValue })
      .from(analyticsMetrics)
      .where(
        and(
          eq(analyticsMetrics.userId, userId),
          eq(analyticsMetrics.entityId, target.id),
          eq(analyticsMetrics.metricName, "views_total"),
          sql`${analyticsMetrics.periodDate} < ${today}::date`,
        ),
      )
      .orderBy(desc(analyticsMetrics.periodDate))
      .limit(1);
    const metrics = {
      views_total: insight.views,
      views: Math.max(0, insight.views - (previous?.value ?? 0)),
      reach_total: insight.reach,
    };
    for (const [metricName, metricValue] of Object.entries(metrics))
      await db
        .insert(analyticsMetrics)
        .values({
          userId,
          entityType: "post_target",
          entityId: target.id,
          platform: target.platform,
          metricName,
          metricValue,
          periodDate: today,
        })
        .onConflictDoUpdate({
          target: [
            analyticsMetrics.userId,
            analyticsMetrics.entityType,
            analyticsMetrics.entityId,
            analyticsMetrics.platform,
            analyticsMetrics.metricName,
            analyticsMetrics.periodDate,
          ],
          set: { metricValue, fetchedAt: new Date() },
        });
    synced += 1;
  }
  return synced;
}

export async function syncAnalytics(userId: string) {
  const commissions =
    integrationsMode() === "mock"
      ? await syncMockCommissions(userId)
      : await syncShopeeCommissions(userId);
  const insights = await syncInsights(userId);
  // The three best earners of the last 30 days get the "Produk terbaik" badge.
  await db.execute(sql`
    update ${savedProducts} set is_top_performer = (${savedProducts.productId} in (
      select ${commissionRecords.productId} from ${commissionRecords}
      where ${commissionRecords.userId} = ${userId} and ${commissionRecords.productId} is not null
        and ${commissionRecords.status} <> 'cancelled' and ${commissionRecords.occurredAt} > now() - interval '30 days'
      group by ${commissionRecords.productId} order by sum(${commissionRecords.amount}) desc limit 3))
    where ${savedProducts.userId} = ${userId}`);
  await recordAudit(
    userId,
    "analytics.synced",
    "analytics",
    null,
    { commissions, insights },
    { source: "worker" },
  );
  return { commissions, insights };
}

// Scheduler: queue a sync for every creator who has links.
export async function enqueueSyncForAllUsers() {
  const users = await db
    .selectDistinct({ userId: affiliateLinks.userId })
    .from(affiliateLinks)
    .limit(1000);
  for (const { userId } of users) await requestSync(userId);
  return users.length;
}
