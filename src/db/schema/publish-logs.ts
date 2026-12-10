import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { postTargets } from "./post-targets";
import { user } from "./user";

// One row per publish attempt or status check. Summaries never hold tokens.
export const publishLogs = pgTable(
  "publish_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    postTargetId: uuid("post_target_id")
      .notNull()
      .references(() => postTargets.id, { onDelete: "cascade" }),
    attempt: integer("attempt").notNull(),
    status: text("status").notNull(),
    httpStatus: integer("http_status"),
    requestSummary: jsonb("request_summary")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    responseSummary: jsonb("response_summary")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("publish_logs_user_created_idx").on(
      table.userId,
      table.createdAt.desc(),
    ),
  ],
);
