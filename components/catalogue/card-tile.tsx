"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { CardThumb } from "@/components/card-thumb";
import { CardName } from "@/components/card-name";
import { Badge } from "@/components/ui/badge";
import { Plus } from "lucide-react";
import { getMonsterLevelKind } from "@/lib/card-display";
import { translateGameLabel } from "@/lib/i18n/game-labels";
import type { Locale } from "@/i18n/locales";

export type CatalogueCard = {
  id: string;
  name: string;
  nameFr: string | null;
  type: string;
  frameType: string | null;
  attribute: string | null;
  race: string | null;
  archetype: string | null;
  atk: number | null;
  def: number | null;
  level: number | null;
  linkVal: number | null;
  imageUrlSmall: string | null;
  ownedQuantity: number;
};

export function CardTile({ card, onQuickAdd }: { card: CatalogueCard; onQuickAdd: (cardId: string) => void }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("catalogue");
  const levelKind = getMonsterLevelKind(card.type);

  return (
    <div className="group relative overflow-hidden rounded-lg border bg-card transition-colors hover:border-foreground/20">
      <Link href={`/catalogue/${card.id}`} className="block">
        <CardThumb
          src={card.imageUrlSmall}
          alt={card.name}
          className="w-full rounded-none"
          sizes="(min-width: 1280px) 160px, (min-width: 768px) 20vw, 33vw"
        />
      </Link>
      {card.ownedQuantity > 0 ? (
        <Badge className="absolute top-2 left-2 bg-emerald-600 text-white hover:bg-emerald-600">
          {t("ownedQuantity", { quantity: card.ownedQuantity })}
        </Badge>
      ) : null}
      <button
        type="button"
        onClick={() => onQuickAdd(card.id)}
        aria-label={t("quickAdd")}
        className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-background/90 text-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
      >
        <Plus className="size-4" />
      </button>
      <div className="space-y-1 p-2">
        <Link href={`/catalogue/${card.id}`}>
          <CardName card={card} locale={locale} className="line-clamp-2 text-sm font-medium hover:underline" />
        </Link>
        <p className="truncate text-xs text-muted-foreground">
          {translateGameLabel("type", card.type, locale)}
          {card.attribute ? ` · ${translateGameLabel("attribute", card.attribute, locale)}` : ""}
        </p>
        {levelKind ? (
          <p className="text-xs text-muted-foreground">
            {levelKind === "link" ? t("fields.linkRating") : t(`fields.${levelKind}`)}{" "}
            {levelKind === "link" ? card.linkVal : card.level}
            {card.atk != null ? ` · ${t("fields.atk")} ${card.atk}` : ""}
            {card.def != null ? ` · ${t("fields.def")} ${card.def}` : ""}
          </p>
        ) : null}
      </div>
    </div>
  );
}
