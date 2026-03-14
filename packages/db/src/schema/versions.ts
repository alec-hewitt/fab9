import { pgTable, text, timestamp, uuid, primaryKey, index } from "drizzle-orm/pg-core";
import { objects } from "./objects";
import { refs } from "./refs";

export const versions = pgTable(
  "versions",
  {
    hash: text("hash")
      .notNull()
      .references(() => objects.hash),
    parentHash: text("parent_hash").references(() => objects.hash),
    refId: uuid("ref_id")
      .notNull()
      .references(() => refs.id),
    authorId: uuid("author_id").notNull(),
    message: text("message"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.refId, table.hash] }),
    index("versions_ref_idx").on(table.refId),
    index("versions_created_idx").on(table.createdAt),
  ],
);
