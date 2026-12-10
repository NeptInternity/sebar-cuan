import "server-only";
import { createHmac } from "node:crypto";
import { rm } from "node:fs/promises";
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  affiliateLinks,
  auditLogs,
  clickEvents,
  commissionRecords,
  contentPosts,
  creatorSettings,
  dataDeletionRequests,
  engagementRules,
  engagementTasks,
  jobs,
  mediaAssets,
  postTargets,
  productPreferences,
  profiles,
  savedProducts,
  shopeeCredentials,
  socialAccounts,
  user,
} from "@/db/schema";
import { publicBaseUrl } from "@/lib/config";
import { randomCode, safeEqual } from "@/lib/crypto";
import { localPath, storageDriver } from "@/lib/storage";
import { recordAudit } from "./audit.service";

// Everything the app stores about a creator, minus secrets (PRD: ekspor data).
export async function exportAccountData(userId: string) {
  const [account] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    })
    .from(user)
    .where(eq(user.id, userId));
  const since = sql`now() - interval '90 days'`;
  return {
    exportedAt: new Date().toISOString(),
    account,
    profile:
      (
        await db.select().from(profiles).where(eq(profiles.userId, userId))
      )[0] ?? null,
    settings:
      (
        await db
          .select()
          .from(creatorSettings)
          .where(eq(creatorSettings.userId, userId))
      )[0] ?? null,
    productPreferences:
      (
        await db
          .select()
          .from(productPreferences)
          .where(eq(productPreferences.userId, userId))
      )[0] ?? null,
    shopee:
      (
        await db
          .select({
            appId: shopeeCredentials.appId,
            status: shopeeCredentials.status,
            lastVerifiedAt: shopeeCredentials.lastVerifiedAt,
          })
          .from(shopeeCredentials)
          .where(eq(shopeeCredentials.userId, userId))
      )[0] ?? null,
    socialAccounts: await db
      .select({
        platform: socialAccounts.platform,
        username: socialAccounts.username,
        accountType: socialAccounts.accountType,
        scopes: socialAccounts.scopes,
        status: socialAccounts.status,
        tokenExpiresAt: socialAccounts.tokenExpiresAt,
        createdAt: socialAccounts.createdAt,
      })
      .from(socialAccounts)
      .where(eq(socialAccounts.userId, userId)),
    savedProducts: await db
      .select()
      .from(savedProducts)
      .where(eq(savedProducts.userId, userId)),
    affiliateLinks: await db
      .select()
      .from(affiliateLinks)
      .where(eq(affiliateLinks.userId, userId)),
    contentPosts: await db
      .select()
      .from(contentPosts)
      .where(eq(contentPosts.userId, userId)),
    postTargets: await db
      .select()
      .from(postTargets)
      .where(eq(postTargets.userId, userId)),
    mediaAssets: await db
      .select({
        id: mediaAssets.id,
        type: mediaAssets.type,
        source: mediaAssets.source,
        publicUrl: mediaAssets.publicUrl,
        status: mediaAssets.status,
        createdAt: mediaAssets.createdAt,
      })
      .from(mediaAssets)
      .where(eq(mediaAssets.userId, userId)),
    engagementRules: await db
      .select()
      .from(engagementRules)
      .where(eq(engagementRules.userId, userId)),
    engagementTasks: await db
      .select()
      .from(engagementTasks)
      .where(eq(engagementTasks.userId, userId)),
    commissionRecords: await db
      .select()
      .from(commissionRecords)
      .where(eq(commissionRecords.userId, userId)),
    clicksLast90Days: await db
      .select({
        createdAt: clickEvents.createdAt,
        platform: clickEvents.platform,
        device: clickEvents.device,
        linkId: clickEvents.affiliateLinkId,
        isBot: clickEvents.isBot,
      })
      .from(clickEvents)
      .where(
        and(eq(clickEvents.userId, userId), gte(clickEvents.createdAt, since)),
      )
      .orderBy(desc(clickEvents.createdAt))
      .limit(50_000),
    auditLogsLast90Days: await db
      .select({
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        metadata: auditLogs.metadata,
        source: auditLogs.source,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .where(and(eq(auditLogs.userId, userId), gte(auditLogs.createdAt, since)))
      .orderBy(desc(auditLogs.createdAt)),
  };
}

async function removeStoredMedia(userId: string) {
  if (storageDriver() !== "local") return;
  const rows = await db
    .select({ key: mediaAssets.storageKey })
    .from(mediaAssets)
    .where(eq(mediaAssets.userId, userId));
  for (const row of rows)
    await rm(localPath(row.key), { force: true }).catch(() => undefined);
}

async function revokeTokens(userId: string) {
  await db.delete(socialAccounts).where(eq(socialAccounts.userId, userId));
  await db
    .delete(shopeeCredentials)
    .where(eq(shopeeCredentials.userId, userId));
  await db
    .update(jobs)
    .set({ status: "cancelled" })
    .where(
      and(
        eq(jobs.userId, userId),
        eq(jobs.status, "queued"),
        inArray(jobs.type, [
          "publish_target",
          "engagement_send",
          "sync_analytics",
        ]),
      ),
    );
  await db
    .update(postTargets)
    .set({ status: "cancelled" })
    .where(
      and(
        eq(postTargets.userId, userId),
        inArray(postTargets.status, ["pending", "draft"]),
      ),
    );
}

const newTicket = () => `DEL-${randomCode(10).toUpperCase()}`;

// "tokens" removes every connection; "all" deletes the account and its data.
export async function requestDeletion(userId: string, scope: "tokens" | "all") {
  const ticket = newTicket();
  await db
    .insert(dataDeletionRequests)
    .values({ userId, ticket, source: "user", scope, status: "processing" });
  if (scope === "tokens") {
    await revokeTokens(userId);
    await recordAudit(
      userId,
      "privacy.tokens_deleted",
      "data_deletion_request",
      ticket,
    );
  } else {
    await removeStoredMedia(userId);
    // Every table references the user with ON DELETE CASCADE.
    await db.delete(user).where(eq(user.id, userId));
  }
  await db
    .update(dataDeletionRequests)
    .set({ status: "completed", completedAt: new Date() })
    .where(eq(dataDeletionRequests.ticket, ticket));
  return {
    ticket,
    scope,
    status: "completed",
    statusUrl: `${publicBaseUrl()}/privasi?status=${ticket}`,
  };
}

export async function deletionStatus(ticket: string) {
  const [row] = await db
    .select({
      ticket: dataDeletionRequests.ticket,
      scope: dataDeletionRequests.scope,
      status: dataDeletionRequests.status,
      createdAt: dataDeletionRequests.createdAt,
      completedAt: dataDeletionRequests.completedAt,
    })
    .from(dataDeletionRequests)
    .where(eq(dataDeletionRequests.ticket, ticket))
    .limit(1);
  return row ?? null;
}

// Meta "Data Deletion Request Callback": a signed_request names the app-scoped
// user; we remove the matching platform connections and return a ticket.
function parseSignedRequest(signedRequest: string, secrets: string[]) {
  const [signature, payload] = signedRequest.split(".");
  if (!signature || !payload) return null;
  const valid = secrets.some((secret) =>
    safeEqual(
      createHmac("sha256", secret).update(payload).digest("base64url"),
      signature,
    ),
  );
  if (!valid) return null;
  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { user_id?: string; algorithm?: string };
    return data.algorithm?.toUpperCase() === "HMAC-SHA256" && data.user_id
      ? data
      : null;
  } catch {
    return null;
  }
}

export async function handleMetaDeletion(
  signedRequest: string,
  secrets: string[],
) {
  const data = parseSignedRequest(signedRequest, secrets);
  if (!data) return null;
  const accounts = await db
    .select({
      id: socialAccounts.id,
      userId: socialAccounts.userId,
      platform: socialAccounts.platform,
    })
    .from(socialAccounts)
    .where(eq(socialAccounts.externalAccountId, data.user_id!));
  const ticket = newTicket();
  await db.insert(dataDeletionRequests).values({
    userId: accounts[0]?.userId ?? null,
    ticket,
    source: "meta",
    scope: "platform",
    status: "processing",
  });
  for (const account of accounts) {
    await db.delete(socialAccounts).where(eq(socialAccounts.id, account.id));
    await db
      .delete(engagementTasks)
      .where(
        and(
          eq(engagementTasks.userId, account.userId),
          eq(engagementTasks.platform, account.platform),
        ),
      );
    await recordAudit(
      account.userId,
      "privacy.meta_deletion",
      "social_account",
      account.platform,
      { ticket },
      { source: "webhook" },
    );
  }
  await db
    .update(dataDeletionRequests)
    .set({ status: "completed", completedAt: new Date() })
    .where(eq(dataDeletionRequests.ticket, ticket));
  return {
    url: `${publicBaseUrl()}/privasi?status=${ticket}`,
    confirmation_code: ticket,
  };
}
