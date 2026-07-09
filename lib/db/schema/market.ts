import {
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "./auth";
import { cardPrints } from "./cards";

export const priceSnapshots = pgTable(
  "price_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cardPrintId: uuid("card_print_id")
      .notNull()
      .references(() => cardPrints.id, { onDelete: "cascade" }),
    source: text("source").notNull(),
    priceLow: numeric("price_low", { precision: 10, scale: 2 }),
    priceAvg: numeric("price_avg", { precision: 10, scale: 2 }),
    priceTrend: numeric("price_trend", { precision: 10, scale: 2 }),
    currency: text("currency").notNull().default("EUR"),
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("price_snapshots_card_print_id_idx").on(table.cardPrintId)],
);

/**
 * Phase 5 feature — table created now for schema stability, no scraping or
 * UI implemented in phase 1.
 */
export const marketWatch = pgTable(
  "market_watch",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    query: text("query"),
    productName: text("product_name"),
    targetPrice: numeric("target_price", { precision: 10, scale: 2 }),
    source: text("source"),
    url: text("url"),
    lastSeenPrice: numeric("last_seen_price", { precision: 10, scale: 2 }),
    status: text("status").notNull().default("watching"), // watching | interesting | too_expensive | unavailable
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("market_watch_user_id_idx").on(table.userId)],
);
