"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/empty-state";
import { PartyPopper } from "lucide-react";
import { MissingCardTile, type MissingCard } from "./missing-card-tile";

export function MissingCardsGrid({ cards, isLoading }: { cards: MissingCard[]; isLoading: boolean }) {
  const t = useTranslations("collectionProgress.setDetail");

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
    return <EmptyState icon={PartyPopper} title={t("noMissingCardsTitle")} description={t("noMissingCardsDescription")} />;
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {cards.map((card) => (
        <MissingCardTile key={card.id} card={card} />
      ))}
    </div>
  );
}
