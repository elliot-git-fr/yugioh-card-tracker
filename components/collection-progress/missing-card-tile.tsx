"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { CardThumb } from "@/components/card-thumb";
import { CardName } from "@/components/card-name";
import { translateGameLabel } from "@/lib/i18n/game-labels";
import type { Locale } from "@/i18n/locales";

export type MissingCard = {
  id: string;
  name: string;
  nameFr: string | null;
  type: string;
  imageUrlSmall: string | null;
  rarity: string | null;
};

export function MissingCardTile({ card }: { card: MissingCard }) {
  const locale = useLocale() as Locale;

  return (
    <Link
      href={`/catalogue/${card.id}`}
      className="group block overflow-hidden rounded-lg border bg-card transition-all hover:border-primary/40 hover:shadow-sm"
    >
      <CardThumb
        src={card.imageUrlSmall}
        alt={card.name}
        className="w-full rounded-none"
        sizes="(min-width: 1280px) 160px, (min-width: 768px) 20vw, 33vw"
      />
      <div className="space-y-1 p-2">
        <CardName card={card} locale={locale} className="line-clamp-2 block text-sm font-medium" />
        <p className="truncate text-xs text-muted-foreground">
          {translateGameLabel("type", card.type, locale)}
          {card.rarity ? ` · ${card.rarity}` : ""}
        </p>
      </div>
    </Link>
  );
}
