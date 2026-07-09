import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Tracks the last known YGOPRODeck database version so the daily job can
 * skip the (expensive) full sync when nothing changed.
 */
export const syncState = pgTable("sync_state", {
  id: uuid("id").primaryKey().defaultRandom(),
  source: text("source").notNull().unique(),
  lastVersion: text("last_version"),
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
});
