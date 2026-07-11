"use client";

import { useTranslations } from "next-intl";
import { SearchX } from "lucide-react";
import { CardThumb } from "@/components/card-thumb";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import type { CatalogCard } from "@/components/collection/add-card-form";

export function RecognitionCard({
  detectedName,
  confidence,
  results,
  onSelect,
}: {
  detectedName: string;
  confidence: number;
  results: CatalogCard[];
  onSelect: (card: CatalogCard) => void;
}) {
  const t = useTranslations("scanner");

  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      <div className="rounded-lg border bg-muted/50 p-3">
        <p className="text-xs text-muted-foreground">{t("detectedAs")}</p>
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-medium">{detectedName || t("noTextDetected")}</p>
          <Badge variant={confidence >= 60 ? "success" : "warning"}>{Math.round(confidence)}%</Badge>
        </div>
      </div>

      {results.length === 0 ? (
        <EmptyState icon={SearchX} title={t("noMatchTitle")} description={t("noMatchDescription")} />
      ) : (
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">{t("selectMatch")}</p>
          {results.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelect(card)}
              className="flex w-full items-center gap-3 rounded-md border p-2 text-left transition-colors hover:border-primary/40 hover:bg-muted/50"
            >
              <CardThumb src={card.imageUrlSmall} alt={card.name} className="w-12" sizes="48px" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{card.name}</p>
                <p className="text-xs text-muted-foreground">{card.type}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
