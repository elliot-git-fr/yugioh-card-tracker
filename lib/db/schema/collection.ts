import {
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "./auth";
import { cardPrints, cards } from "./cards";

export const userCollection = pgTable(
  "user_collection",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    cardPrintId: uuid("card_print_id").references(() => cardPrints.id, {
      onDelete: "set null",
    }),
    quantity: integer("quantity").notNull().default(1),
    condition: text("condition").notNull().default("near_mint"),
    language: text("language").notNull().default("fr"),
    isFirstEdition: boolean("is_first_edition").notNull().default(false),
    isFoil: boolean("is_foil").notNull().default(false),
    purchasePrice: numeric("purchase_price", { precision: 10, scale: 2 }),
    estimatedPrice: numeric("estimated_price", { precision: 10, scale: 2 }),
    // Nullable: not collected by the manual add-card form (out of scope for
    // now), but exported/imported by the collection backup feature so a
    // JSON round-trip doesn't silently lose it if a future form sets it.
    purchasedAt: timestamp("purchased_at", { withTimezone: true, mode: "date" }),
    storageLocation: text("storage_location"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("user_collection_user_id_idx").on(table.userId),
    index("user_collection_card_id_idx").on(table.cardId),
  ],
);
