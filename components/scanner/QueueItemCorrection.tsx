"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft, Search, SearchX } from "lucide-react";
import { CardThumb } from "@/components/card-thumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/empty-state";
import type { CatalogCard } from "@/components/collection/add-card-form";
import type { ScannedCatalogCard } from "@/lib/actions/scanner";
import type { QueueItem } from "@/lib/scanner/queue/queue-reducer";

function CandidateRow({ card, onSelect }: { card: ScannedCatalogCard; onSelect: (card: CatalogCard) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(card)}
      className="flex w-full items-center gap-3 rounded-md border p-2 text-left transition-colors hover:border-primary/40 hover:bg-muted/50"
    >
      <CardThumb src={card.imageUrlSmall} alt={card.name} className="w-12" sizes="48px" />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{card.nameFr || card.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {card.name !== card.nameFr ? card.name : card.type}
          {card.prints[0] ? ` · ${card.prints[0].setName}` : ""}
        </p>
      </div>
    </button>
  );
}

/** Correction panel for one ambiguous/failed queue item — shown on demand from the review screen, without disturbing the rest of the queue. */
export function QueueItemCorrection({
  item,
  onBack,
  onSelect,
  onSearchManually,
  onSearchByCode,
}: {
  item: QueueItem;
  onBack: () => void;
  onSelect: (card: CatalogCard) => void;
  onSearchManually: (query: string) => Promise<ScannedCatalogCard[]>;
  /** "Code manuel rapide": looks up an exact printed code. Auto-selects immediately when it matches a single print. */
  onSearchByCode: (code: string) => Promise<{ matches: ScannedCatalogCard[]; uniqueMatch: ScannedCatalogCard | null }>;
}) {
  const t = useTranslations("scanner");
  const tButtons = useTranslations("buttons");
  const [query, setQuery] = useState(item.rawName);
  const [manualResults, setManualResults] = useState<ScannedCatalogCard[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [codeQuery, setCodeQuery] = useState("");
  const [codeResults, setCodeResults] = useState<ScannedCatalogCard[] | null>(null);
  const [searchingCode, setSearchingCode] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearching(true);
    try {
      setManualResults(await onSearchManually(query));
    } finally {
      setSearching(false);
    }
  }

  async function handleSearchByCode(e: React.FormEvent) {
    e.preventDefault();
    setSearchingCode(true);
    try {
      const { matches, uniqueMatch } = await onSearchByCode(codeQuery);
      if (uniqueMatch) {
        onSelect(uniqueMatch);
        return;
      }
      setCodeResults(matches);
    } finally {
      setSearchingCode(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto">
      <div className="flex items-center gap-2 border-b p-3">
        <Button variant="ghost" size="icon" onClick={onBack} aria-label={tButtons("back")}>
          <ArrowLeft className="size-4" />
        </Button>
        <p className="text-sm font-medium">{t("queue.correct")}</p>
      </div>

      <div className="space-y-4 p-4">
        <div className="flex items-center gap-3 rounded-lg border bg-muted/50 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.thumbnailDataUrl} alt="" className="h-16 w-11 rounded object-cover" />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">{t("detectedAs")}</p>
            <p className="truncate text-sm font-medium">{item.rawName || t("noTextDetected")}</p>
          </div>
        </div>

        {item.candidates.length === 0 ? (
          <EmptyState icon={SearchX} title={t("noMatchTitle")} description={t("noMatchDescription")} />
        ) : (
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{t("selectMatchAmbiguous")}</p>
            {item.candidates.map(({ card }) => (
              <CandidateRow key={card.id} card={card} onSelect={onSelect} />
            ))}
          </div>
        )}

        <div className="space-y-2 border-t pt-4">
          <p className="text-sm font-medium text-muted-foreground">{t("manualSearchLabel")}</p>
          <form onSubmit={handleSearch} className="flex gap-2">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("manualSearchPlaceholder")}
              className="h-10"
            />
            <Button type="submit" size="icon" className="h-10 w-10 shrink-0" disabled={searching || query.trim().length < 2}>
              <Search className="size-4" />
            </Button>
          </form>
          {manualResults ? (
            <div className="space-y-1">
              {manualResults.length === 0 ? (
                <p className="p-2 text-sm text-muted-foreground">{t("noMatchTitle")}</p>
              ) : (
                manualResults.map((card) => <CandidateRow key={card.id} card={card} onSelect={onSelect} />)
              )}
            </div>
          ) : null}
        </div>

        <div className="space-y-2 border-t pt-4">
          <p className="text-sm font-medium text-muted-foreground">{t("quickCodeLabel")}</p>
          <form onSubmit={handleSearchByCode} className="flex gap-2">
            <Input
              value={codeQuery}
              onChange={(e) => setCodeQuery(e.target.value)}
              placeholder={t("quickCodePlaceholder")}
              className="h-10 font-mono uppercase"
            />
            <Button type="submit" size="icon" className="h-10 w-10 shrink-0" disabled={searchingCode || codeQuery.trim().length < 2}>
              <Search className="size-4" />
            </Button>
          </form>
          {codeResults ? (
            <div className="space-y-1">
              {codeResults.length === 0 ? (
                <p className="p-2 text-sm text-muted-foreground">{t("quickCodeNoMatch")}</p>
              ) : (
                <>
                  <p className="text-xs text-muted-foreground">{t("quickCodeVariantsTitle")}</p>
                  {codeResults.map((card) => (
                    <CandidateRow key={card.id} card={card} onSelect={onSelect} />
                  ))}
                </>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
