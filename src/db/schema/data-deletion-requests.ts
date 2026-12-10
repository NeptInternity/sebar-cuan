import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Survives account deletion on purpose (no foreign key), so a deletion ticket
// can still be confirmed after the user's data is gone. Holds no raw email.
export const dataDeletionRequests = pgTable("data_deletion_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id"),
  ticket: text("ticket").notNull().unique(),
  source: text("source").notNull(),
  scope: text("scope").notNull(),
  status: text("status").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});
