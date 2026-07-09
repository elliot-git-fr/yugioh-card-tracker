import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "./auth";
import { cardPrints, cards } from "./cards";

/**
 * Kept in the schema from phase 1 (per user request) so phase 2 can add the
 * "add full deck/product to collection" UI without a schema migration.
 */
export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    productType: text("product_type").notNull(), // booster | structure_deck | starter_deck | display | tin | box
    releaseDate: timestamp("release_date", { withTimezone: true, mode: "date" }),
    imageUrl: text("image_url"),
    sourceUrl: text("source_url"),
  },
  (table) => [index("products_product_type_idx").on(table.productType)],
);

export const productCards = pgTable(
  "product_cards",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    cardPrintId: uuid("card_print_id").references(() => cardPrints.id, {
      onDelete: "set null",
    }),
    quantity: integer("quantity").notNull().default(1),
    rarity: text("rarity"),
  },
  (table) => [index("product_cards_product_id_idx").on(table.productId)],
);

export const userProducts = pgTable(
  "user_products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
    openedAt: timestamp("opened_at", { withTimezone: true }),
  },
  (table) => [index("user_products_user_id_idx").on(table.userId)],
);
