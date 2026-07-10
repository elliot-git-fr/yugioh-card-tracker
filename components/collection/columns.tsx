"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { CardThumb } from "@/components/card-thumb";
import { QuantityCell } from "./quantity-cell";
import { DeleteEntryButton } from "./delete-entry-button";
import { formatCurrency } from "@/lib/format";
import { CONDITION_LABELS, LANGUAGE_LABELS } from "@/lib/labels";

export type CollectionRow = {
  id: string;
  quantity: number;
  condition: string;
  language: string;
  isFirstEdition: boolean;
  isFoil: boolean;
  purchasePrice: string | null;
  estimatedPrice: string | null;
  cardName: string;
  cardType: string;
  archetype: string | null;
  imageUrlSmall: string | null;
  setName: string | null;
  setRarity: string | null;
};

export const collectionColumns: ColumnDef<CollectionRow>[] = [
  {
    id: "card",
    header: "Carte",
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <CardThumb src={row.original.imageUrlSmall} alt={row.original.cardName} className="w-10" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{row.original.cardName}</p>
          <p className="truncate text-xs text-muted-foreground">
            {row.original.cardType}
            {row.original.archetype ? ` · ${row.original.archetype}` : ""}
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "print",
    header: "Extension / Rareté",
    cell: ({ row }) => (
      <div className="text-sm">
        <p className="truncate">{row.original.setName ?? "—"}</p>
        <p className="truncate text-xs text-muted-foreground">{row.original.setRarity || "—"}</p>
      </div>
    ),
  },
  {
    id: "details",
    header: "Détails",
    cell: ({ row }) => (
      <div className="flex flex-wrap gap-1">
        <Badge variant="secondary">{CONDITION_LABELS[row.original.condition] ?? row.original.condition}</Badge>
        <Badge variant="secondary">{LANGUAGE_LABELS[row.original.language] ?? row.original.language}</Badge>
        {row.original.isFirstEdition ? <Badge variant="secondary">1st Ed.</Badge> : null}
        {row.original.isFoil ? <Badge variant="secondary">Foil</Badge> : null}
      </div>
    ),
  },
  {
    id: "quantity",
    header: "Quantité",
    cell: ({ row }) => <QuantityCell entryId={row.original.id} quantity={row.original.quantity} />,
  },
  {
    id: "price",
    header: "Valeur",
    cell: ({ row }) => (
      <span className="text-sm tabular-nums">
        {formatCurrency(Number(row.original.estimatedPrice ?? row.original.purchasePrice ?? 0))}
      </span>
    ),
  },
  {
    id: "actions",
    header: "",
    cell: ({ row }) => <DeleteEntryButton entryId={row.original.id} cardName={row.original.cardName} />,
  },
];
