"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CardThumb } from "@/components/card-thumb";
import { useCatalogSearch } from "@/hooks/use-catalog-search";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useAddCardMutation } from "@/hooks/use-collection";
import { AddCardForm, type CatalogCard } from "./add-card-form";

export function AddCardDialog({ defaultLanguage = "fr" }: { defaultLanguage?: string }) {
  const t = useTranslations("collection.addDialog");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<CatalogCard | null>(null);
  const debouncedSearch = useDebouncedValue(search);
  const { data: results, isFetching } = useCatalogSearch(debouncedSearch);
  const addCard = useAddCardMutation();

  function reset() {
    setSearch("");
    setSelected(null);
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) reset();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button />}>
        <Plus className="size-4" />
        {t("title")}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>

        {!selected ? (
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                autoFocus
                placeholder={t("searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
            <div className="max-h-80 space-y-1 overflow-y-auto">
              {isFetching ? (
                <p className="py-6 text-center text-sm text-muted-foreground">{t("searching")}</p>
              ) : results && results.length > 0 ? (
                results.map((card) => (
                  <button
                    key={card.id}
                    onClick={() => setSelected(card)}
                    className="flex w-full items-center gap-3 rounded-md p-2 text-left hover:bg-muted"
                  >
                    <CardThumb src={card.imageUrlSmall} alt={card.name} className="w-9" sizes="36px" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{card.name}</p>
                      <p className="text-xs text-muted-foreground">{card.type}</p>
                    </div>
                  </button>
                ))
              ) : debouncedSearch.trim().length >= 2 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">{t("noResults")}</p>
              ) : (
                <p className="py-6 text-center text-sm text-muted-foreground">{t("typeToSearch")}</p>
              )}
            </div>
          </div>
        ) : (
          <AddCardForm
            card={selected}
            defaultLanguage={defaultLanguage}
            onBack={() => setSelected(null)}
            onSubmit={async (values) => {
              await addCard.mutateAsync(values);
              handleOpenChange(false);
            }}
            pending={addCard.isPending}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
