import {
  date,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./user";

// Insights pulled from platforms, e.g. views of one post target per day.
export const analyticsMetrics = pgTable(
  "analytics_metrics",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    entityType: text("entity_type").notNull(),
    entityId: uuid("entity_id").notNull(),
    platform: text("platform").notNull(),
    metricName: text("metric_name").notNull(),
    metricValue: numeric("metric_value", {
      precision: 16,
      scale: 2,
      mode: "number",
    }).notNull(),
    periodDate: date("period_date").notNull(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("analytics_metrics_period_idx").on(table.periodDate),
    uniqueIndex("analytics_metrics_unique_idx").on(
      table.userId,
      table.entityType,
      table.entityId,
      table.platform,
      table.metricName,
      table.periodDate,
    ),
  ],
);
