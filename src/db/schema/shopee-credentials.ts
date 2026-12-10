import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./user";

export const shopeeCredentials = pgTable("shopee_credentials", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  appId: text("app_id").notNull(),
  // AES-256-GCM ciphertext. The plain secret never leaves the server.
  appSecretEnc: text("app_secret_enc").notNull(),
  status: text("status").default("unverified").notNull(),
  lastError: text("last_error"),
  lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
