import "server-only";
import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  affiliateLinks,
  creatorSettings,
  productPreferences,
  products,
  profiles,
  savedProducts,
  socialAccounts,
} from "@/db/schema";
import { bioUrl } from "@/lib/config";
import { conflict } from "@/lib/errors";
import { USERNAME_PATTERN } from "@/lib/sebar/constants";
import type {
  UpdateProfileInput,
  UpdateSettingsInput,
} from "@/validators/profile";
import { recordAudit } from "./audit.service";

const profileFields = {
  username: profiles.username,
  displayName: profiles.displayName,
  bio: profiles.bio,
  timezone: profiles.timezone,
  notificationEmail: profiles.notificationEmail,
};

function baseUsername(name: string, email: string) {
  const fromName = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "");
  const fromEmail = email
    .split("@")[0]
    .toLowerCase()
    .replace(/[^a-z0-9._]+/g, "");
  const base = (fromName.length >= 3 ? fromName : fromEmail).slice(0, 18);
  return USERNAME_PATTERN.test(base) ? base : `kreator${base}`.slice(0, 18);
}

const isUniqueViolation = (error: unknown) =>
  (typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505") ||
  (error instanceof Error &&
    (error.cause as { code?: string } | undefined)?.code === "23505");
export { isUniqueViolation };

// Every signed-in creator gets a profile on first use, with a free username.
export async function getOrCreateProfile(user: {
  id: string;
  name: string;
  email: string;
}) {
  const [existing] = await db
    .select(profileFields)
    .from(profiles)
    .where(eq(profiles.userId, user.id))
    .limit(1);
  if (existing) return existing;
  const base = baseUsername(user.name, user.email);
  for (let attempt = 0; attempt < 6; attempt++) {
    const username =
      attempt === 0 ? base : `${base}${Math.floor(100 + Math.random() * 9000)}`;
    try {
      const [created] = await db
        .insert(profiles)
        .values({
          userId: user.id,
          username,
          displayName: user.name.slice(0, 80) || username,
        })
        .onConflictDoNothing({ target: profiles.userId })
        .returning(profileFields);
      if (created) return created;
      const [raced] = await db
        .select(profileFields)
        .from(profiles)
        .where(eq(profiles.userId, user.id))
        .limit(1);
      if (raced) return raced;
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }
  throw conflict(
    "USERNAME_UNAVAILABLE",
    "Tidak bisa membuat username otomatis. Coba lagi.",
  );
}

export async function getProfile(userId: string) {
  const [row] = await db
    .select(profileFields)
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);
  return row ? { ...row, bioUrl: bioUrl(row.username) } : null;
}

export async function usernameAvailable(userId: string, username: string) {
  const [taken] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(and(eq(profiles.username, username), ne(profiles.userId, userId)))
    .limit(1);
  return !taken;
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  if (input.username && !(await usernameAvailable(userId, input.username)))
    throw conflict("USERNAME_TAKEN", "Username sudah dipakai kreator lain.");
  try {
    const [row] = await db
      .update(profiles)
      .set({
        ...input,
        notificationEmail:
          input.notificationEmail === "" ? null : input.notificationEmail,
      })
      .where(eq(profiles.userId, userId))
      .returning(profileFields);
    if (input.username)
      await recordAudit(userId, "profile.username_change", "profile", null, {
        username: input.username,
      });
    return row ? { ...row, bioUrl: bioUrl(row.username) } : null;
  } catch (error) {
    if (isUniqueViolation(error))
      throw conflict("USERNAME_TAKEN", "Username sudah dipakai kreator lain.");
    throw error;
  }
}

export async function getSettings(userId: string) {
  await db.insert(creatorSettings).values({ userId }).onConflictDoNothing();
  await db.insert(productPreferences).values({ userId }).onConflictDoNothing();
  const [settings] = await db
    .select()
    .from(creatorSettings)
    .where(eq(creatorSettings.userId, userId));
  const [catalog] = await db
    .select()
    .from(productPreferences)
    .where(eq(productPreferences.userId, userId));
  return {
    limits: {
      commentReplyDailyLimit: settings.commentReplyDailyLimit,
      privateReplyDailyLimit: settings.privateReplyDailyLimit,
      outboundDailyLimit: settings.outboundDailyLimit,
      instagramPostDailyLimit: settings.instagramPostDailyLimit,
    },
    caption: {
      captionTone: settings.captionTone as
        "santai_kak" | "santai_kamu" | "formal",
      defaultHashtags: settings.defaultHashtags,
      instagramCtaPattern: settings.instagramCtaPattern,
      aiCaptionEnabled: settings.aiCaptionEnabled,
      videoAffiliateLabel: settings.videoAffiliateLabel,
    },
    catalog: {
      preferredCategories: catalog.preferredCategories,
      minCommission: catalog.minCommission,
      defaultSort: catalog.defaultSort as
        "commission" | "sales" | "price_asc" | "price_desc",
      cacheTtlHours: catalog.cacheTtlHours,
    },
    outboundEnabled: settings.outboundEnabled,
  };
}

export type CreatorSettings = Awaited<ReturnType<typeof getSettings>>;

export async function updateSettings(
  userId: string,
  input: UpdateSettingsInput,
) {
  await getSettings(userId);
  const creatorPatch = {
    ...(input.limits ?? {}),
    ...(input.caption ?? {}),
    ...(input.outboundEnabled === undefined
      ? {}
      : { outboundEnabled: input.outboundEnabled }),
  };
  if (Object.keys(creatorPatch).length)
    await db
      .update(creatorSettings)
      .set(creatorPatch)
      .where(eq(creatorSettings.userId, userId));
  if (input.catalog && Object.keys(input.catalog).length)
    await db
      .update(productPreferences)
      .set(input.catalog)
      .where(eq(productPreferences.userId, userId));
  if (input.outboundEnabled !== undefined)
    await recordAudit(
      userId,
      input.outboundEnabled
        ? "engagement.outbound_enabled"
        : "engagement.outbound_disabled",
      "creator_settings",
      null,
    );
  if (input.limits)
    await recordAudit(
      userId,
      "settings.limits_update",
      "creator_settings",
      null,
      input.limits,
    );
  return getSettings(userId);
}

// Public data for /@username. Only fields meant for visitors are selected.
export async function getPublicBio(username: string) {
  const [profile] = await db
    .select({
      userId: profiles.userId,
      username: profiles.username,
      displayName: profiles.displayName,
      bio: profiles.bio,
    })
    .from(profiles)
    .where(eq(profiles.username, username.toLowerCase()))
    .limit(1);
  if (!profile) return null;
  const linkCode = sql<string | null>`(
    select ${affiliateLinks.redirectCode} from ${affiliateLinks}
    where ${affiliateLinks.userId} = ${profile.userId}
      and ${affiliateLinks.productId} = ${products.id}
      and ${affiliateLinks.isActive}
    order by (${affiliateLinks.platform} = 'bio') desc, ${affiliateLinks.createdAt} desc
    limit 1)`;
  const items = await db
    .select({
      number: savedProducts.bioNumber,
      name: products.name,
      caption: savedProducts.bioCaption,
      price: products.price,
      imageUrl: sql<string | null>`${products.imageUrls}->>0`,
      code: linkCode,
    })
    .from(savedProducts)
    .innerJoin(products, eq(products.id, savedProducts.productId))
    .where(
      and(
        eq(savedProducts.userId, profile.userId),
        eq(savedProducts.showInBio, true),
      ),
    )
    .orderBy(desc(savedProducts.bioNumber));
  const socials = await db
    .select({
      platform: socialAccounts.platform,
      username: socialAccounts.username,
    })
    .from(socialAccounts)
    .where(
      and(
        eq(socialAccounts.userId, profile.userId),
        eq(socialAccounts.status, "active"),
      ),
    )
    .orderBy(asc(socialAccounts.platform));
  return {
    username: profile.username,
    displayName: profile.displayName,
    bio: profile.bio,
    socials,
    items: items.filter((item) => item.code),
  };
}
