import { pgTable, text, timestamp, uuid, index } from "drizzle-orm/pg-core";
import { objects } from "./objects";

export const refs = pgTable(
  "refs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind").notNull(),
    name: text("name").notNull(),
    currentHash: text("current_hash").references(() => objects.hash),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("refs_kind_idx").on(table.kind),
    index("refs_name_idx").on(table.name),
  ],
);
