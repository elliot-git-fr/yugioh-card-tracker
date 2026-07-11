import { CARD_CONDITIONS, CARD_LANGUAGES } from "@/lib/validations/collection";
import { MAPPABLE_FIELDS, type ColumnMapping, type MappableField } from "./types";

type CardLanguage = (typeof CARD_LANGUAGES)[number];
type CardCondition = (typeof CARD_CONDITIONS)[number];

const LANGUAGE_ALIASES: Record<string, CardLanguage> = {
  fr: "fr",
  french: "fr",
  français: "fr",
  francais: "fr",
  en: "en",
  english: "en",
  anglais: "en",
  de: "de",
  german: "de",
  allemand: "de",
  deutsch: "de",
  it: "it",
  italian: "it",
  italien: "it",
  es: "es",
  spanish: "es",
  espagnol: "es",
  español: "es",
  pt: "pt",
  portuguese: "pt",
  portugais: "pt",
  ja: "ja",
  jp: "ja",
  japanese: "ja",
  japonais: "ja",
  ko: "ko",
  kr: "ko",
  korean: "ko",
  coréen: "ko",
  coreen: "ko",
};

/** Returns null when the value can't be mapped to a known physical language. */
export function normalizeLanguage(raw: string | undefined | null): CardLanguage | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  if (!key) return null;
  if ((CARD_LANGUAGES as readonly string[]).includes(key)) return key as CardLanguage;
  return LANGUAGE_ALIASES[key] ?? null;
}

const CONDITION_ALIASES: Record<string, CardCondition> = {
  mint: "mint",
  m: "mint",
  neuf: "mint",
  near_mint: "near_mint",
  nm: "near_mint",
  "quasi neuf": "near_mint",
  excellent: "excellent",
  ex: "excellent",
  good: "good",
  gd: "good",
  bon: "good",
  light_played: "light_played",
  "light played": "light_played",
  lp: "light_played",
  "légèrement joué": "light_played",
  "legerement joue": "light_played",
  played: "played",
  pl: "played",
  joué: "played",
  joue: "played",
  poor: "poor",
  pr: "poor",
  mauvais: "poor",
  abîmé: "poor",
  abime: "poor",
};

/** Returns null when the value can't be mapped to a known condition. */
export function normalizeCondition(raw: string | undefined | null): CardCondition | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  if (!key) return null;
  if ((CARD_CONDITIONS as readonly string[]).includes(key)) return key as CardCondition;
  return CONDITION_ALIASES[key] ?? null;
}

/** Common header spellings for a generic (non-app) CSV export from another tool. */
const HEADER_ALIASES: Record<MappableField, string[]> = {
  cardName: ["name", "card_name", "nom", "card"],
  ygoprodeckId: ["ygoprodeck_id", "ygoprodeckid", "ygoprodeck"],
  setName: ["set", "set_name"],
  setCode: ["set_code"],
  rarity: ["rarity"],
  language: ["language"],
  condition: ["condition"],
  quantity: ["quantity", "qty"],
  purchasePrice: ["price", "purchase_price"],
  notes: ["notes"],
};

/** Auto-detects a best-effort column mapping from a generic CSV's header row. */
export function detectColumnMapping(headers: string[]): ColumnMapping {
  const normalized = headers.map((header) => ({ original: header, key: header.trim().toLowerCase() }));
  const mapping: ColumnMapping = {};
  for (const field of MAPPABLE_FIELDS) {
    const match = normalized.find((h) => HEADER_ALIASES[field].includes(h.key));
    if (match) mapping[field] = match.original;
  }
  return mapping;
}
