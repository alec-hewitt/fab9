import { pgTable, text, jsonb, timestamp, uuid, bigserial, index } from "drizzle-orm/pg-core";

export const events = pgTable(
  "events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    aggregateId: uuid("aggregate_id").notNull(),
    aggregateKind: text("aggregate_kind").notNull(),
    eventType: text("event_type").notNull(),
    payload: jsonb("payload").notNull(),
    actorId: uuid("actor_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("events_aggregate_idx").on(table.aggregateId),
    index("events_type_idx").on(table.eventType),
    index("events_created_idx").on(table.createdAt),
  ],
);
