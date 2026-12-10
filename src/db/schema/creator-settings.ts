import {
  boolean,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./user";

// Daily automation limits and caption preferences (PRD fitur 15).
export const creatorSettings = pgTable("creator_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  commentReplyDailyLimit: integer("comment_reply_daily_limit")
    .default(200)
    .notNull(),
  privateReplyDailyLimit: integer("private_reply_daily_limit")
    .default(50)
    .notNull(),
  outboundDailyLimit: integer("outbound_daily_limit").default(10).notNull(),
  instagramPostDailyLimit: integer("instagram_post_daily_limit")
    .default(20)
    .notNull(),
  outboundEnabled: boolean("outbound_enabled").default(false).notNull(),
  captionTone: text("caption_tone").default("santai_kak").notNull(),
  defaultHashtags: text("default_hashtags").default("").notNull(),
  instagramCtaPattern: text("instagram_cta_pattern")
    .default("Cek no. {bio} di bio ya!")
    .notNull(),
  aiCaptionEnabled: boolean("ai_caption_enabled").default(true).notNull(),
  videoAffiliateLabel: boolean("video_affiliate_label").default(true).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
