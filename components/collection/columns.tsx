"use client";

import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { CardThumb } from "@/components/card-thumb";
import { QuantityCell } from "./quantity-cell";
import { DeleteEntryButton } from "./delete-entry-button";
import { EditEntryDialog } from "./edit-entry-dialog";
import { formatCurrency } from "@/lib/format";
import type { Locale } from "@/i18n/locales";

export type CollectionRow = {
  id: string;
  cardId: string;
  quantity: number;
  condition: string;
  language: string;
  isFirstEdition: boolean;
  isFoil: boolean;
  purchasePrice: string | null;
  estimatedPrice: string | null;
  storageLocation: string | null;
  notes: string | null;
  cardName: string;
  cardType: string;
  archetype: string | null;
  imageUrlSmall: string | null;
  setName: string | null;
  setRarity: string | null;
};

/** Minimal translator shape shared by `useTranslations`/`getTranslations`. */
type Translator = (key: string) => string;

export function getCollectionColumns({
  t,
  tConditions,
  tLanguages,
  locale,
}: {
  t: Translator;
  tConditions: Translator;
  tLanguages: Translator;
  locale: Locale;
}): ColumnDef<CollectionRow>[] {
  const unknown = t("table.unknown");

  return [
    {
      id: "card",
      header: t("table.card"),
      cell: ({ row }) => (
        <Link href={`/catalogue/${row.original.cardId}`} className="flex items-center gap-3">
          <CardThumb src={row.original.imageUrlSmall} alt={row.original.cardName} className="w-10" sizes="40px" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{row.original.cardName}</p>
            <p className="truncate text-xs text-muted-foreground">
              {row.original.cardType}
              {row.original.archetype ? ` · ${row.original.archetype}` : ""}
            </p>
          </div>
        </Link>
      ),
    },
    {
      id: "print",
      header: t("table.print"),
      cell: ({ row }) => (
        <div className="text-sm">
          <p className="truncate">{row.original.setName ?? unknown}</p>
          <p className="truncate text-xs text-muted-foreground">{row.original.setRarity || unknown}</p>
        </div>
      ),
    },
    {
      id: "details",
      header: t("table.details"),
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          <Badge variant="secondary">{tConditions(row.original.condition) || row.original.condition}</Badge>
          <Badge variant="secondary">{tLanguages(row.original.language) || row.original.language}</Badge>
          {row.original.isFirstEdition ? <Badge variant="secondary">{t("badges.firstEdition")}</Badge> : null}
          {row.original.isFoil ? <Badge variant="secondary">{t("badges.foil")}</Badge> : null}
        </div>
      ),
    },
    {
      id: "quantity",
      header: t("table.quantity"),
      cell: ({ row }) => <QuantityCell entryId={row.original.id} quantity={row.original.quantity} />,
    },
    {
      id: "price",
      header: t("table.value"),
      cell: ({ row }) => (
        <span className="text-sm tabular-nums">
          {formatCurrency(Number(row.original.estimatedPrice ?? row.original.purchasePrice ?? 0), locale)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <EditEntryDialog entry={row.original} />
          <DeleteEntryButton entryId={row.original.id} cardName={row.original.cardName} />
        </div>
      ),
    },
  ];
}
