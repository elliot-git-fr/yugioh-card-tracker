import type { Locale } from "@/i18n/locales";

// Currency stays EUR regardless of interface language (the collection is
// priced in euros) — only the number formatting conventions (decimal
// separator, symbol position) follow the interface locale.
const CURRENCY_LOCALE: Record<Locale, string> = { fr: "fr-FR", en: "en-IE" };

export function formatCurrency(value: number, locale: Locale = "fr") {
  return new Intl.NumberFormat(CURRENCY_LOCALE[locale], {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(value: number, locale: Locale = "fr") {
  return new Intl.NumberFormat(CURRENCY_LOCALE[locale]).format(value);
}
