import {
  boolean,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { products } from "./products";
import { user } from "./user";

export const savedProducts = pgTable(
  "saved_products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    note: text("note").default("").notNull(),
    bioNumber: integer("bio_number").notNull(),
    bioCaption: varchar("bio_caption", { length: 120 }).default("").notNull(),
    showInBio: boolean("show_in_bio").default(false).notNull(),
    isTopPerformer: boolean("is_top_performer").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("saved_products_user_product_idx").on(
      table.userId,
      table.productId,
    ),
    uniqueIndex("saved_products_user_bio_number_idx").on(
      table.userId,
      table.bioNumber,
    ),
  ],
);
