import {
  index,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { affiliateLinks } from "./affiliate-links";
import { products } from "./products";
import { user } from "./user";

// Orders from Shopee conversionReport/validatedReport, attributed by subId.
export const commissionRecords = pgTable(
  "commission_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    orderId: text("order_id").notNull(),
    itemId: text("item_id").default("").notNull(),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    affiliateLinkId: uuid("affiliate_link_id").references(
      () => affiliateLinks.id,
      {
        onDelete: "set null",
      },
    ),
    platform: text("platform"),
    subIds: jsonb("sub_ids").$type<string[]>().default([]).notNull(),
    amount: numeric("amount", {
      precision: 14,
      scale: 2,
      mode: "number",
    }).notNull(),
    orderAmount: numeric("order_amount", {
      precision: 14,
      scale: 2,
      mode: "number",
    }),
    // pending | completed | validated | cancelled
    status: text("status").notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    syncedAt: timestamp("synced_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("commission_records_order_item_idx").on(
      table.userId,
      table.orderId,
      table.itemId,
    ),
    index("commission_records_user_occurred_idx").on(
      table.userId,
      table.occurredAt,
    ),
  ],
);
