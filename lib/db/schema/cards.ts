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
import { sql } from "drizzle-orm";

export const sets = pgTable(
  "sets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Business key. YGOPRODeck's `set_code` is NOT unique — e.g. "CT10"
    // covers both "2013 Collectible Tins Wave 1" and "Wave 2", "ABPF" covers
    // "Absolute Powerforce" and its Sneak Peek / Special Edition variants.
    // `set_name` is the only field verified unique across all ~1021 sets.
    name: text("name").notNull().unique(),
    code: text("code").notNull(),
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
    // English is the canonical source (`name`/`description`, unchanged
    // column names to avoid a disruptive rename across ~15 call sites).
    // French is a best-effort addition — YGOPRODeck only translates
    // name/desc, and only for ~81% of cards, so both are nullable and the
    // UI must fall back to English when null (see components/card-name.tsx
    // and components/card-description.tsx).
    name: text("name").notNull(),
    nameFr: text("name_fr"),
    type: text("type").notNull(),
    frameType: text("frame_type"),
    description: text("description"),
    descriptionFr: text("description_fr"),
    // race/attribute/type are NOT translated by YGOPRODeck at all — they're
    // a small fixed vocabulary translated via the static dictionary in
    // lib/i18n/game-labels.ts instead of being duplicated per-card here.
    race: text("race"),
    attribute: text("attribute"),
    archetype: text("archetype"),
    atk: integer("atk"),
    def: integer("def"),
    level: integer("level"),
    // Link Monsters: `level` is always 0 and meaningless for them — the
    // real value is linkVal (the Link Rating) + linkMarkers (arrow
    // directions). Both null for every non-Link card.
    linkVal: integer("link_val"),
    linkMarkers: text("link_markers").array(),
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
    // Catalogue search matches on name/name_fr regardless of accents or
    // case (e.g. "deesse" must match "Déesse"). Uses public.immutable_unaccent
    // (a wrapper making unaccent() IMMUTABLE, required for index expressions
    // — see the migration) rather than the bare unaccent() function.
    index("cards_name_unaccent_idx").on(sql`lower(public.immutable_unaccent(${table.name}))`),
    index("cards_name_fr_unaccent_idx").on(sql`lower(public.immutable_unaccent(${table.nameFr}))`),
    // The two indexes above are plain btree — they can't accelerate a
    // `%term%` (both-sides-wildcard) search, only a leading-anchor one.
    // Search always looks for the term anywhere in the name, so it needs a
    // trigram (pg_trgm) GIN index instead — measured ~650x faster on this
    // table (see the Lot 2C performance audit).
    index("cards_name_trgm_idx").using("gin", sql`lower(public.immutable_unaccent(${table.name})) gin_trgm_ops`),
    index("cards_name_fr_trgm_idx").using(
      "gin",
      sql`lower(public.immutable_unaccent(${table.nameFr})) gin_trgm_ops`,
    ),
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
    // NOT NULL + default '' on purpose: this column is part of the natural
    // key below. Two NULLs are never equal in a Postgres unique constraint,
    // so a nullable key column would silently defeat ON CONFLICT matching
    // and let duplicate prints pile up on every sync instead of erroring.
    // `set_rarity_code` (the short "(ScR)"-style code) is NOT part of the
    // key: YGOPRODeck has real prints that share (card, set_code) with an
    // empty rarity code but a different rarity label — e.g. "Iron Knight of
    // Revolution" in 2017-EN002 has both "Extra Secret" and "Extra Secret
    // Rare" rows, both with set_rarity_code: "".
    setRarity: text("set_rarity").notNull().default(""),
    setRarityCode: text("set_rarity_code"),
    setPrice: numeric("set_price", { precision: 10, scale: 2 }),
    tcgDate: timestamp("tcg_date", { withTimezone: true, mode: "date" }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("card_prints_card_id_idx").on(table.cardId),
    index("card_prints_set_code_idx").on(table.setCode),
    index("card_prints_set_rarity_idx").on(table.setRarity),
    // set_name is filtered/grouped on constantly (catalogue set filter,
    // collection-progress set detail, dashboard per-set aggregation) but
    // was previously only reachable via the natural-key composite index
    // below, where it isn't the leading column — measured ~800x faster
    // with its own index (see the Lot 2C performance audit).
    index("card_prints_set_name_idx").on(table.setName),
    unique("card_prints_natural_key").on(table.cardId, table.setCode, table.setName, table.setRarity),
  ],
);
