import {
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { engagementRules } from "./engagement-rules";
import { user } from "./user";

// Inbound: comment on the creator's own post that matched a rule.
// Outbound: Threads post found by keyword search, sent only after approval.
// Status: queued | waiting_limit | awaiting_approval | sent | failed | skipped
export const engagementTasks = pgTable(
  "engagement_tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ruleId: uuid("rule_id").references(() => engagementRules.id, {
      onDelete: "set null",
    }),
    direction: text("direction").notNull(),
    platform: text("platform").notNull(),
    sourceType: text("source_type").notNull(),
    sourceId: text("source_id").notNull(),
    sourcePostId: text("source_post_id"),
    sourcePostTitle: text("source_post_title"),
    sourceAuthor: text("source_author"),
    sourceText: text("source_text").notNull(),
    action: text("action").notNull(),
    suggestedReply: text("suggested_reply"),
    finalReply: text("final_reply"),
    privateMessage: text("private_message"),
    status: text("status").notNull(),
    error: text("error"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    // Meta retries webhooks; the same comment must never be answered twice.
    uniqueIndex("engagement_tasks_source_idx").on(
      table.userId,
      table.platform,
      table.direction,
      table.sourceId,
    ),
    index("engagement_tasks_user_created_idx").on(
      table.userId,
      table.createdAt.desc(),
    ),
  ],
);
