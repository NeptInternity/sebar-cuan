import {
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { affiliateLinks } from "./affiliate-links";
import { mediaAssets } from "./media-assets";
import { products } from "./products";
import { user } from "./user";

// Status: draft | scheduled | publishing | published | partial | failed | cancelled
export const contentPosts = pgTable(
  "content_posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    status: text("status").default("draft").notNull(),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    affiliateLinkId: uuid("affiliate_link_id").references(
      () => affiliateLinks.id,
      {
        onDelete: "set null",
      },
    ),
    mediaAssetId: uuid("media_asset_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    // Caption bodies as written. The locked disclosure is appended on publish.
    captionInstagram: text("caption_instagram").default("").notNull(),
    captionFacebook: text("caption_facebook").default("").notNull(),
    captionThreads: text("caption_threads").default("").notNull(),
    // Makes a repeated "Publikasikan" click return the first result.
    clientRequestId: uuid("client_request_id"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("content_posts_user_request_idx").on(
      table.userId,
      table.clientRequestId,
    ),
    index("content_posts_user_scheduled_idx").on(
      table.userId,
      table.scheduledAt,
    ),
  ],
);
