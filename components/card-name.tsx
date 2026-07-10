import type { Locale } from "@/i18n/locales";

/**
 * Centralizes the name-of-record fallback: French when the interface is in
 * French AND a translation exists, English otherwise. Never returns an
 * empty string — English is always populated (it's the sync's source of
 * truth), French is only ~81% covered.
 */
export function resolveCardName(card: { name: string; nameFr?: string | null }, locale: Locale): string {
  if (locale === "fr" && card.nameFr) return card.nameFr;
  return card.name;
}

export function CardName({
  card,
  locale,
  className,
}: {
  card: { name: string; nameFr?: string | null };
  locale: Locale;
  className?: string;
}) {
  return <span className={className}>{resolveCardName(card, locale)}</span>;
}
