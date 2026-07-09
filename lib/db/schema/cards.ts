import {
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const sets = pgTable(
  "sets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    code: text("code").notNull().unique(),
    numberOfCards: integer("number_of_cards"),
    releaseDate: timestamp("release_date", { withTimezone: true, mode: "date" }),
  },
  (table) => [index("sets_code_idx").on(table.code)],
);

export const cards = pgTable(
  "cards",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ygoprodeckId: integer("ygoprodeck_id").notNull().unique(),
    name: text("name").notNull(),
    type: text("type").notNull(),
    frameType: text("frame_type"),
    description: text("description"),
    race: text("race"),
    attribute: text("attribute"),
    archetype: text("archetype"),
    atk: integer("atk"),
    def: integer("def"),
    level: integer("level"),
    // Served to the UI: mirrored copy in Supabase Storage (falls back to the
    // raw YGOPRODeck URL while the mirror job hasn't caught up yet).
    imageUrl: text("image_url"),
    imageUrlSmall: text("image_url_small"),
    // Original source URLs, never exposed directly to the client — used by
    // the image-mirroring job to know what to (re)download.
    ygoprodeckImageUrl: text("ygoprodeck_image_url"),
    ygoprodeckImageUrlSmall: text("ygoprodeck_image_url_small"),
    imageMirroredAt: timestamp("image_mirrored_at", { withTimezone: true }),
    rawData: jsonb("raw_data"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("cards_name_idx").on(table.name),
    index("cards_archetype_idx").on(table.archetype),
    index("cards_image_mirrored_at_idx").on(table.imageMirroredAt),
  ],
);

export const cardPrints = pgTable(
  "card_prints",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cardId: uuid("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    setName: text("set_name").notNull(),
    setCode: text("set_code").notNull(),
    setRarity: text("set_rarity"),
    setRarityCode: text("set_rarity_code"),
    setPrice: numeric("set_price", { precision: 10, scale: 2 }),
    tcgDate: timestamp("tcg_date", { withTimezone: true, mode: "date" }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("card_prints_card_id_idx").on(table.cardId),
    index("card_prints_set_code_idx").on(table.setCode),
    index("card_prints_set_rarity_idx").on(table.setRarity),
    unique("card_prints_natural_key").on(table.cardId, table.setCode, table.setRarityCode),
  ],
);
