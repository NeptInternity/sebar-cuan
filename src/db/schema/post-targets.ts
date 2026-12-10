import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { contentPosts } from "./content-posts";
import { user } from "./user";

// Status: pending | processing | published | failed | cancelled
export const postTargets = pgTable(
  "post_targets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    contentPostId: uuid("content_post_id")
      .notNull()
      .references(() => contentPosts.id, { onDelete: "cascade" }),
    platform: text("platform").notNull(),
    targetType: text("target_type").notNull(),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    containerId: text("container_id"),
    externalPostId: text("external_post_id"),
    permalink: text("permalink"),
    status: text("status").default("pending").notNull(),
    attempts: integer("attempts").default(0).notNull(),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("post_targets_scheduled_idx").on(table.scheduledAt),
    index("post_targets_user_scheduled_idx").on(
      table.userId,
      table.scheduledAt,
    ),
    index("post_targets_external_idx").on(table.platform, table.externalPostId),
  ],
);
