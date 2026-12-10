import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./user";

export const engagementRules = pgTable("engagement_rules", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  mode: text("mode").default("inbound").notNull(),
  platforms: text("platforms").array().notNull(),
  keywords: text("keywords").array().notNull(),
  replyTemplates: jsonb("reply_templates").$type<string[]>().notNull(),
  sendPrivateReply: boolean("send_private_reply").default(false).notNull(),
  dailyLimit: integer("daily_limit").default(50).notNull(),
  // "all" or "single"; single rules only answer one of the creator's posts.
  postScope: text("post_scope").default("all").notNull(),
  postTargetId: uuid("post_target_id"),
  isActive: boolean("is_active").default(true).notNull(),
  templateCursor: integer("template_cursor").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
