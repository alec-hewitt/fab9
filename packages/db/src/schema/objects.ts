import { pgTable, text, jsonb, timestamp } from "drizzle-orm/pg-core";

export const objects = pgTable("objects", {
  hash: text("hash").primaryKey(),
  kind: text("kind").notNull(),
  content: jsonb("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
