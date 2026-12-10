import {
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./user";

export const productPreferences = pgTable("product_preferences", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  preferredCategories: jsonb("preferred_categories")
    .$type<string[]>()
    .default([])
    .notNull(),
  minCommission: numeric("min_commission", {
    precision: 6,
    scale: 2,
    mode: "number",
  })
    .default(0)
    .notNull(),
  defaultSort: text("default_sort").default("commission").notNull(),
  cacheTtlHours: integer("cache_ttl_hours").default(6).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
