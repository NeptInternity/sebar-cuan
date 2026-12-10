// Shared product rules for Sebar Cuan. Safe for both server and browser code.

export const PLATFORMS = ["instagram", "facebook", "threads"] as const;
export type Platform = (typeof PLATFORMS)[number];

// Where a click came from. "bio" is the public /@username page; "direct" is a
// /go link opened without any platform hint.
export const CLICK_SOURCES = [
  "instagram",
  "facebook",
  "threads",
  "bio",
  "direct",
] as const;
export type ClickSource = (typeof CLICK_SOURCES)[number];

export const TARGET_TYPES = {
  instagram: ["reels", "feed", "carousel", "story"],
  facebook: ["reel", "video", "photo", "text"],
  threads: ["text", "image", "video", "carousel"],
} as const satisfies Record<Platform, readonly string[]>;
export type TargetType = (typeof TARGET_TYPES)[Platform][number];
export const ALL_TARGET_TYPES = [
  ...new Set(Object.values(TARGET_TYPES).flat()),
] as TargetType[];

// Required on every caption and impossible to remove (PRD: kepatuhan).
export const DISCLOSURE =
  "#affiliate · Aku dapat komisi kecil kalau kamu beli lewat link ini, tanpa biaya tambahan.";

export const CAPTION_LIMITS: Record<Platform, number> = {
  instagram: 2200,
  facebook: 10_000,
  threads: 500,
};

export const MAX_PUBLISH_ATTEMPTS = 3;
export const MAX_SUB_IDS = 5;

// Official ceilings. Settings may lower these but never raise them.
export const PLATFORM_DAILY_POST_CAP: Record<Platform, number> = {
  instagram: 25,
  facebook: 50,
  threads: 250,
};
export const ENGAGEMENT_CAPS = {
  commentReply: 500,
  privateReply: 100,
  outbound: 10,
} as const;

export const PLATFORM_SCOPES: Record<Platform, string[]> = {
  instagram: [
    "instagram_business_basic",
    "instagram_business_content_publish",
    "instagram_business_manage_comments",
    "instagram_business_manage_messages",
  ],
  facebook: [
    "pages_show_list",
    "pages_manage_posts",
    "pages_read_engagement",
    "pages_manage_engagement",
    "pages_messaging",
    "read_insights",
  ],
  threads: [
    "threads_basic",
    "threads_content_publish",
    "threads_manage_replies",
    "threads_read_replies",
    "threads_manage_insights",
    "threads_keyword_search",
  ],
};

export const VIDEO_RULES = {
  maxBytes: 300 * 1024 * 1024,
  minSeconds: 3,
  maxSeconds: 90,
  mimeTypes: ["video/mp4", "video/quicktime"],
  aspect: 9 / 16,
  aspectTolerance: 0.02,
} as const;

export const RENDER_RULES = {
  width: 1080,
  height: 1920,
  minImages: 3,
  maxImages: 6,
  durations: [15, 20, 30],
} as const;

export const USERNAME_PATTERN = /^[a-z0-9._]{3,24}$/;

export const TIMEZONES = [
  "Asia/Jakarta",
  "Asia/Makassar",
  "Asia/Jayapura",
] as const;
