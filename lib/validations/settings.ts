import { z } from "zod";
import { LOCALES } from "@/i18n/locales";
import { CARD_LANGUAGES } from "./collection";

export const localeSchema = z.object({
  locale: z.enum(LOCALES),
});

export const preferredCardLanguageSchema = z.object({
  preferredCardLanguage: z.enum(CARD_LANGUAGES),
});
