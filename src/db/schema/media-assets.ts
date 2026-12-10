import {
  bigint,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./user";

export type RenderSpec = {
  imageUrls: string[];
  title: string;
  price: string;
  points: string[];
  cta: string;
  durationSec: number;
  affiliateLabel: boolean;
};

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    source: text("source").notNull(),
    storageKey: text("storage_key").notNull(),
    publicUrl: text("public_url"),
    mimeType: text("mime_type"),
    fileName: text("file_name"),
    durationSec: numeric("duration_sec", {
      precision: 8,
      scale: 2,
      mode: "number",
    }),
    width: integer("width"),
    height: integer("height"),
    sizeBytes: bigint("size_bytes", { mode: "number" }),
    status: text("status").notNull(),
    progress: integer("progress").default(0).notNull(),
    renderSpec: jsonb("render_spec").$type<RenderSpec>(),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("media_assets_user_created_idx").on(
      table.userId,
      table.createdAt.desc(),
    ),
  ],
);
