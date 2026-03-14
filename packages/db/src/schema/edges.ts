import { pgTable, text, jsonb, timestamp, uuid, index } from "drizzle-orm/pg-core";
import { objects } from "./objects";
import { refs } from "./refs";

export const edges = pgTable(
  "edges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => refs.id),
    targetId: uuid("target_id")
      .notNull()
      .references(() => refs.id),
    kind: text("kind").notNull(),
    metadata: jsonb("metadata"),
    validFrom: text("valid_from").references(() => objects.hash),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("edges_source_idx").on(table.sourceId),
    index("edges_target_idx").on(table.targetId),
    index("edges_kind_idx").on(table.kind),
  ],
);
