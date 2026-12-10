import "server-only";
import { and, asc, eq, isNotNull, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { shopeeCredentials, socialAccounts } from "@/db/schema";
import { aiAvailable } from "@/lib/integrations/ai";
import { integrationsMode, webhookSecrets } from "@/lib/config";
import {
  decryptSecret,
  encryptSecret,
  signValue,
  verifySignedValue,
} from "@/lib/crypto";
import { invalid, notFound, ServiceError } from "@/lib/errors";
import { IntegrationError } from "@/lib/integrations/http";
import {
  shopeeClient,
  type ShopeeCredentials,
} from "@/lib/integrations/shopee";
import { socialAdapter, type AccountAuth } from "@/lib/integrations/social";
import { PLATFORMS, type Platform } from "@/lib/sebar/constants";
import { storageDriver } from "@/lib/storage";
import type { ShopeeCredentialsInput } from "@/validators/accounts";
import { notify, recordAudit } from "./audit.service";

const DAY = 86_400_000;

// ---------- Shopee Affiliate ----------

const mask = (value: string) =>
  value.length <= 4 ? "****" : `${value.slice(0, 2)}****${value.slice(-2)}`;

export async function getShopeeStatus(userId: string) {
  const [row] = await db
    .select({
      appId: shopeeCredentials.appId,
      status: shopeeCredentials.status,
      lastError: shopeeCredentials.lastError,
      lastVerifiedAt: shopeeCredentials.lastVerifiedAt,
    })
    .from(shopeeCredentials)
    .where(eq(shopeeCredentials.userId, userId))
    .limit(1);
  return row
    ? {
        connected: true,
        appId: mask(row.appId),
        status: row.status,
        lastError: row.lastError,
        lastVerifiedAt: row.lastVerifiedAt,
      }
    : {
        connected: false,
        appId: null,
        status: "disconnected",
        lastError: null,
        lastVerifiedAt: null,
      };
}

export async function loadShopeeCredentials(
  userId: string,
): Promise<ShopeeCredentials | null> {
  const [row] = await db
    .select({
      appId: shopeeCredentials.appId,
      secret: shopeeCredentials.appSecretEnc,
    })
    .from(shopeeCredentials)
    .where(eq(shopeeCredentials.userId, userId))
    .limit(1);
  return row ? { appId: row.appId, secret: decryptSecret(row.secret) } : null;
}

// Saves the credentials encrypted, then checks them with a tiny API call.
export async function saveShopeeCredentials(
  userId: string,
  input: ShopeeCredentialsInput,
) {
  let status = "verified";
  let lastError: string | null = null;
  try {
    await shopeeClient({ appId: input.appId, secret: input.secret }).verify();
  } catch (error) {
    status = "invalid";
    lastError =
      error instanceof Error
        ? error.message.slice(0, 300)
        : "Verifikasi gagal.";
  }
  const values = {
    appId: input.appId,
    appSecretEnc: encryptSecret(input.secret),
    status,
    lastError,
    lastVerifiedAt: status === "verified" ? new Date() : null,
  };
  await db
    .insert(shopeeCredentials)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: shopeeCredentials.userId, set: values });
  await recordAudit(
    userId,
    "shopee.credentials_saved",
    "shopee_credentials",
    null,
    { status },
  );
  return getShopeeStatus(userId);
}

export async function deleteShopeeCredentials(userId: string) {
  const rows = await db
    .delete(shopeeCredentials)
    .where(eq(shopeeCredentials.userId, userId))
    .returning({ id: shopeeCredentials.id });
  if (rows.length)
    await recordAudit(
      userId,
      "shopee.credentials_deleted",
      "shopee_credentials",
      null,
    );
  return rows.length > 0;
}

// ---------- Social accounts ----------

const accountFields = {
  id: socialAccounts.id,
  platform: socialAccounts.platform,
  externalAccountId: socialAccounts.externalAccountId,
  username: socialAccounts.username,
  displayName: socialAccounts.displayName,
  accountType: socialAccounts.accountType,
  scopes: socialAccounts.scopes,
  status: socialAccounts.status,
  tokenExpiresAt: socialAccounts.tokenExpiresAt,
  lastError: socialAccounts.lastError,
  lastRefreshedAt: socialAccounts.lastRefreshedAt,
  createdAt: socialAccounts.createdAt,
};

export async function listSocialAccounts(userId: string) {
  const rows = await db
    .select(accountFields)
    .from(socialAccounts)
    .where(eq(socialAccounts.userId, userId))
    .orderBy(asc(socialAccounts.platform));
  const byPlatform = new Map(rows.map((row) => [row.platform, row]));
  return PLATFORMS.map((platform) => {
    const row = byPlatform.get(platform);
    if (!row)
      return { platform, connected: false as const, status: "disconnected" };
    const daysLeft = row.tokenExpiresAt
      ? Math.floor((row.tokenExpiresAt.getTime() - Date.now()) / DAY)
      : null;
    return { ...row, platform, connected: true as const, daysLeft };
  });
}

// OAuth state is signed and bound to the signed-in user, so a callback cannot
// attach someone else's authorization code to this account (CSRF).
function makeState(userId: string, platform: Platform) {
  const payload = Buffer.from(
    JSON.stringify({ u: userId, p: platform, e: Date.now() + 10 * 60_000 }),
  ).toString("base64url");
  return `${payload}.${signValue(payload, "oauth")}`;
}

function readState(state: string) {
  const [payload, signature] = state.split(".");
  if (!payload || !signature || !verifySignedValue(payload, signature, "oauth"))
    return null;
  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { u: string; p: string; e: number };
    return data.e > Date.now() ? data : null;
  } catch {
    return null;
  }
}

export async function startConnect(
  userId: string,
  platform: Platform,
  handleHint: string,
) {
  const adapter = socialAdapter();
  if (adapter.mode === "mock") {
    // Mock mode has no consent screen: connect straight away with a sample account.
    const account = await completeConnect(
      userId,
      platform,
      handleHint,
      makeState(userId, platform),
    );
    return { mode: "mock" as const, account };
  }
  try {
    return {
      mode: "live" as const,
      authorizeUrl: adapter.authorizeUrl(platform, makeState(userId, platform)),
    };
  } catch (error) {
    throw new ServiceError(
      "unavailable",
      "OAUTH_NOT_CONFIGURED",
      error instanceof Error
        ? error.message
        : "Aplikasi Meta belum dikonfigurasi.",
    );
  }
}

export async function completeConnect(
  userId: string,
  platform: Platform,
  code: string,
  state: string,
) {
  const data = readState(state);
  if (!data || data.u !== userId || data.p !== platform)
    throw invalid(
      "OAUTH_STATE_INVALID",
      "Sesi menghubungkan akun sudah kedaluwarsa. Coba hubungkan lagi.",
    );
  let connected;
  try {
    connected = await socialAdapter().exchangeCode(platform, code);
  } catch (error) {
    throw new ServiceError(
      "unavailable",
      "OAUTH_EXCHANGE_FAILED",
      error instanceof IntegrationError
        ? error.message
        : "Tidak bisa menyelesaikan login platform.",
    );
  }
  const values = {
    externalAccountId: connected.externalAccountId,
    username: connected.username,
    displayName: connected.displayName,
    accountType: connected.accountType,
    accessTokenEnc: encryptSecret(connected.accessToken),
    refreshTokenEnc: connected.refreshToken
      ? encryptSecret(connected.refreshToken)
      : null,
    tokenExpiresAt: connected.expiresAt,
    scopes: connected.scopes,
    status: "active",
    lastError: null,
    lastRefreshedAt: new Date(),
  };
  await db
    .insert(socialAccounts)
    .values({ userId, platform, ...values })
    .onConflictDoUpdate({
      target: [socialAccounts.userId, socialAccounts.platform],
      set: values,
    });
  await recordAudit(userId, "social.connected", "social_account", platform, {
    username: connected.username,
  });
  const [row] = await db
    .select(accountFields)
    .from(socialAccounts)
    .where(
      and(
        eq(socialAccounts.userId, userId),
        eq(socialAccounts.platform, platform),
      ),
    );
  return row;
}

export async function disconnectAccount(userId: string, platform: Platform) {
  const rows = await db
    .delete(socialAccounts)
    .where(
      and(
        eq(socialAccounts.userId, userId),
        eq(socialAccounts.platform, platform),
      ),
    )
    .returning({ id: socialAccounts.id });
  if (!rows.length) throw notFound("Akun ini belum terhubung.");
  await recordAudit(userId, "social.disconnected", "social_account", platform);
  return true;
}

export async function getAccountAuth(
  userId: string,
  platform: Platform,
): Promise<AccountAuth | null> {
  const [row] = await db
    .select({
      externalAccountId: socialAccounts.externalAccountId,
      username: socialAccounts.username,
      token: socialAccounts.accessTokenEnc,
      status: socialAccounts.status,
      expiresAt: socialAccounts.tokenExpiresAt,
    })
    .from(socialAccounts)
    .where(
      and(
        eq(socialAccounts.userId, userId),
        eq(socialAccounts.platform, platform),
      ),
    )
    .limit(1);
  if (!row || row.status !== "active") return null;
  if (row.expiresAt && row.expiresAt.getTime() <= Date.now()) return null;
  return {
    platform,
    externalAccountId: row.externalAccountId,
    username: row.username,
    accessToken: decryptSecret(row.token),
  };
}

export async function refreshAccount(
  userId: string,
  platform: Platform,
  source: "web" | "scheduler" = "web",
) {
  const [row] = await db
    .select({
      id: socialAccounts.id,
      externalAccountId: socialAccounts.externalAccountId,
      username: socialAccounts.username,
      token: socialAccounts.accessTokenEnc,
      expiresAt: socialAccounts.tokenExpiresAt,
    })
    .from(socialAccounts)
    .where(
      and(
        eq(socialAccounts.userId, userId),
        eq(socialAccounts.platform, platform),
      ),
    )
    .limit(1);
  if (!row) throw notFound("Akun ini belum terhubung.");
  try {
    const result = await socialAdapter().refresh({
      platform,
      externalAccountId: row.externalAccountId,
      username: row.username,
      accessToken: decryptSecret(row.token),
    });
    await db
      .update(socialAccounts)
      .set({
        accessTokenEnc: encryptSecret(result.accessToken),
        tokenExpiresAt: result.expiresAt,
        status: "active",
        lastError: null,
        lastRefreshedAt: new Date(),
      })
      .where(eq(socialAccounts.id, row.id));
    await recordAudit(
      userId,
      "social.token_refreshed",
      "social_account",
      platform,
      {},
      { source },
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message.slice(0, 300)
        : "Perpanjang token gagal.";
    const expired = row.expiresAt
      ? row.expiresAt.getTime() <= Date.now()
      : false;
    await db
      .update(socialAccounts)
      .set({ lastError: message, status: expired ? "expired" : "active" })
      .where(eq(socialAccounts.id, row.id));
    if (source === "web")
      throw new ServiceError("unavailable", "REFRESH_FAILED", message);
    await notify(
      userId,
      "token_refresh_failed",
      "Token perlu dihubungkan ulang",
      `Token ${platform} gagal diperpanjang: ${message}`,
    );
  }
  return (await listSocialAccounts(userId)).find(
    (item) => item.platform === platform,
  );
}

// Scheduler: long-lived tokens are refreshed a week before they expire.
export async function refreshExpiringTokens() {
  const rows = await db
    .select({
      userId: socialAccounts.userId,
      platform: socialAccounts.platform,
    })
    .from(socialAccounts)
    .where(
      and(
        isNotNull(socialAccounts.tokenExpiresAt),
        lte(socialAccounts.tokenExpiresAt, sql`now() + interval '7 days'`),
        eq(socialAccounts.status, "active"),
      ),
    )
    .limit(200);
  for (const row of rows)
    await refreshAccount(row.userId, row.platform as Platform, "scheduler");
  return rows.length;
}

export async function findAccountOwner(
  platform: Platform,
  externalAccountId: string,
) {
  const [row] = await db
    .select({
      userId: socialAccounts.userId,
      username: socialAccounts.username,
    })
    .from(socialAccounts)
    .where(
      and(
        eq(socialAccounts.platform, platform),
        eq(socialAccounts.externalAccountId, externalAccountId),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function integrationStatus(userId: string) {
  return {
    mode: integrationsMode(),
    shopee: await getShopeeStatus(userId),
    socials: await listSocialAccounts(userId),
    ai: aiAvailable(),
    storage: storageDriver(),
    webhooks: webhookSecrets().length > 0,
  };
}
