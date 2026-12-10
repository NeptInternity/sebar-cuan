import {
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./user";

// Cache of offers returned by Shopee Affiliate Open API (productOfferV2).
export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    externalProductId: text("external_product_id").notNull(),
    name: text("name").notNull(),
    price: numeric("price", {
      precision: 14,
      scale: 2,
      mode: "number",
    }).notNull(),
    rating: numeric("rating", { precision: 3, scale: 2, mode: "number" })
      .default(0)
      .notNull(),
    commissionRate: numeric("commission_rate", {
      precision: 6,
      scale: 3,
      mode: "number",
    })
      .default(0)
      .notNull(),
    imageUrls: jsonb("image_urls").$type<string[]>().default([]).notNull(),
    shopName: text("shop_name").default("").notNull(),
    category: text("category").default("").notNull(),
    salesCount: integer("sales_count").default(0).notNull(),
    productUrl: text("product_url").notNull(),
    offerUrl: text("offer_url"),
    cachedAt: timestamp("cached_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("products_user_external_idx").on(
      table.userId,
      table.externalProductId,
    ),
    index("products_user_cached_idx").on(table.userId, table.cachedAt),
  ],
);
