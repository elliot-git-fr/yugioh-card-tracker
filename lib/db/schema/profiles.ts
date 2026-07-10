import { boolean, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { authUsers } from "./auth";

export const profiles = pgTable("profiles", {
  id: uuid("id")
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  isAdmin: boolean("is_admin").notNull().default(false),
  // UI language ("fr" | "en" — see i18n/locales.ts). Source of truth for
  // logged-in users; the NEXT_LOCALE cookie is only a fast-path cache.
  locale: text("locale").notNull().default("fr"),
  // Physical card language proposed by default when adding a card to the
  // collection — distinct from `locale` (interface language). See
  // lib/validations/collection.ts CARD_LANGUAGES for the allowed values.
  preferredCardLanguage: text("preferred_card_language").notNull().default("fr"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
