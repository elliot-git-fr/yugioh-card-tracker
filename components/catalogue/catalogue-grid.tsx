"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/empty-state";
import { useTranslations } from "next-intl";
import { LayoutGrid } from "lucide-react";
import { CardTile, type CatalogueCard } from "./card-tile";

export function CatalogueGrid({
  cards,
  isLoading,
  onQuickAdd,
}: {
  cards: CatalogueCard[];
  isLoading: boolean;
  onQuickAdd: (cardId: string) => void;
}) {
  const t = useTranslations("catalogue.table");

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: 12 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[59/86] w-full" />
        ))}
      </div>
    );
  }

  if (cards.length === 0) {
    return <EmptyState icon={LayoutGrid} title={t("emptyTitle")} description={t("emptyDescription")} />;
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {cards.map((card) => (
        <CardTile key={card.id} card={card} onQuickAdd={onQuickAdd} />
      ))}
    </div>
  );
}
