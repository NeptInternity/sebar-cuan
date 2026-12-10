import {
  boolean,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { products } from "./products";
import { user } from "./user";

export const affiliateLinks = pgTable(
  "affiliate_links",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    label: text("label").notNull(),
    originalUrl: text("original_url").notNull(),
    shortUrl: text("short_url").notNull(),
    redirectCode: varchar("redirect_code", { length: 16 }).notNull().unique(),
    subIds: jsonb("sub_ids").$type<string[]>().default([]).notNull(),
    platform: text("platform").notNull(),
    campaign: text("campaign"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("affiliate_links_user_created_idx").on(
      table.userId,
      table.createdAt.desc(),
    ),
  ],
);
