import type { Locale } from "@/i18n/locales";

export function resolveCardDescription(
  card: { description: string | null; descriptionFr?: string | null },
  locale: Locale,
): string | null {
  if (locale === "fr" && card.descriptionFr) return card.descriptionFr;
  return card.description;
}

export function CardDescription({
  card,
  locale,
  className,
}: {
  card: { description: string | null; descriptionFr?: string | null };
  locale: Locale;
  className?: string;
}) {
  const description = resolveCardDescription(card, locale);
  if (!description) return null;
  return <p className={className}>{description}</p>;
}
