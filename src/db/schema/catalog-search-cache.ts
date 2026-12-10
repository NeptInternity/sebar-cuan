import {
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./user";

// Which cached products answered a search, so a repeat search skips the API.
export const catalogSearchCache = pgTable(
  "catalog_search_cache",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    queryHash: text("query_hash").notNull(),
    params: jsonb("params").$type<Record<string, unknown>>().notNull(),
    productIds: jsonb("product_ids").$type<string[]>().notNull(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("catalog_search_cache_user_query_idx").on(
      table.userId,
      table.queryHash,
    ),
  ],
);
