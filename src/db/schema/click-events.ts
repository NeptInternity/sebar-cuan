import {
  boolean,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { affiliateLinks } from "./affiliate-links";
import { contentPosts } from "./content-posts";
import { user } from "./user";

// Clicks on /go/[kode]. The raw IP is never stored, only a keyed hash.
export const clickEvents = pgTable(
  "click_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    affiliateLinkId: uuid("affiliate_link_id")
      .notNull()
      .references(() => affiliateLinks.id, { onDelete: "cascade" }),
    platform: text("platform").notNull(),
    contentPostId: uuid("content_post_id").references(() => contentPosts.id, {
      onDelete: "set null",
    }),
    referer: text("referer"),
    device: text("device").notNull(),
    isBot: boolean("is_bot").default(false).notNull(),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("click_events_user_idx").on(table.userId),
    index("click_events_created_idx").on(table.createdAt),
    index("click_events_link_idx").on(table.affiliateLinkId),
  ],
);
