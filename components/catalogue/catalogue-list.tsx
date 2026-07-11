"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/empty-state";
import { CardThumb } from "@/components/card-thumb";
import { CardName } from "@/components/card-name";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, List } from "lucide-react";
import { getMonsterLevelKind } from "@/lib/card-display";
import { translateGameLabel } from "@/lib/i18n/game-labels";
import type { Locale } from "@/i18n/locales";
import type { CatalogueCard } from "./card-tile";

export function CatalogueListView({
  cards,
  isLoading,
  onQuickAdd,
}: {
  cards: CatalogueCard[];
  isLoading: boolean;
  onQuickAdd: (cardId: string) => void;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("catalogue");

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <EmptyState icon={List} title={t("table.emptyTitle")} description={t("table.emptyDescription")} />
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("table.card")}</TableHead>
            <TableHead>{t("fields.type")}</TableHead>
            <TableHead>
              {t("fields.atk")}/{t("fields.def")}
            </TableHead>
            <TableHead>{t("owned")}</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {cards.map((card) => {
            const levelKind = getMonsterLevelKind(card.type);
            return (
              <TableRow key={card.id}>
                <TableCell>
                  <Link href={`/catalogue/${card.id}`} className="flex items-center gap-3">
                    <CardThumb src={card.imageUrlSmall} alt={card.name} className="w-10" sizes="40px" />
                    <div className="min-w-0">
                      <CardName card={card} locale={locale} className="block truncate text-sm font-medium" />
                      {card.archetype ? (
                        <p className="truncate text-xs text-muted-foreground">{card.archetype}</p>
                      ) : null}
                    </div>
                  </Link>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  <p>{translateGameLabel("type", card.type, locale)}</p>
                  {card.attribute ? <p>{translateGameLabel("attribute", card.attribute, locale)}</p> : null}
                  {levelKind ? (
                    <p>
                      {levelKind === "link" ? t("fields.linkRating") : t(`fields.${levelKind}`)}{" "}
                      {levelKind === "link" ? card.linkVal : card.level}
                    </p>
                  ) : null}
                </TableCell>
                <TableCell className="text-sm tabular-nums">
                  {levelKind ? (
                    <>
                      {card.atk ?? "—"} / {card.def ?? "—"}
                    </>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell>
                  {card.ownedQuantity > 0 ? (
                    <Badge variant="success">{t("ownedQuantity", { quantity: card.ownedQuantity })}</Badge>
                  ) : null}
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="icon-sm" onClick={() => onQuickAdd(card.id)} aria-label={t("quickAdd")}>
                    <Plus className="size-4" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
