"use client";

import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CardThumb } from "@/components/card-thumb";
import { useCatalogSearch } from "@/hooks/use-catalog-search";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useAddCardMutation } from "@/hooks/use-collection";
import { CARD_CONDITIONS, CARD_LANGUAGES } from "@/lib/validations/collection";
import { CONDITION_LABELS, LANGUAGE_LABELS } from "@/lib/labels";

type CatalogCard = {
  id: string;
  name: string;
  type: string;
  imageUrlSmall: string | null;
  prints: { id: string; setName: string; setCode: string; setRarity: string | null }[];
};

export function AddCardDialog() {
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
        Ajouter une carte
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ajouter une carte</DialogTitle>
        </DialogHeader>

        {!selected ? (
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                autoFocus
                placeholder="Rechercher une carte par nom..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
            <div className="max-h-80 space-y-1 overflow-y-auto">
              {isFetching ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Recherche...</p>
              ) : results && results.length > 0 ? (
                results.map((card) => (
                  <button
                    key={card.id}
                    onClick={() => setSelected(card)}
                    className="flex w-full items-center gap-3 rounded-md p-2 text-left hover:bg-muted"
                  >
                    <CardThumb src={card.imageUrlSmall} alt={card.name} className="w-9" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{card.name}</p>
                      <p className="text-xs text-muted-foreground">{card.type}</p>
                    </div>
                  </button>
                ))
              ) : debouncedSearch.trim().length >= 2 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Aucun résultat</p>
              ) : (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Tapez au moins 2 caractères
                </p>
              )}
            </div>
          </div>
        ) : (
          <AddCardForm
            card={selected}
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

function AddCardForm({
  card,
  onBack,
  onSubmit,
  pending,
}: {
  card: CatalogCard;
  onBack: () => void;
  onSubmit: (values: {
    cardId: string;
    cardPrintId: string | null;
    quantity: number;
    condition: string;
    language: string;
    isFirstEdition: boolean;
    isFoil: boolean;
    purchasePrice: number | null;
    storageLocation: string | null;
  }) => Promise<void>;
  pending: boolean;
}) {
  const [cardPrintId, setCardPrintId] = useState<string>(card.prints[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [condition, setCondition] = useState<string>("near_mint");
  const [language, setLanguage] = useState<string>("en");
  const [isFirstEdition, setIsFirstEdition] = useState(false);
  const [isFoil, setIsFoil] = useState(false);
  const [purchasePrice, setPurchasePrice] = useState("");
  const [storageLocation, setStorageLocation] = useState("");

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        await onSubmit({
          cardId: card.id,
          cardPrintId: cardPrintId || null,
          quantity,
          condition,
          language,
          isFirstEdition,
          isFoil,
          purchasePrice: purchasePrice ? Number(purchasePrice) : null,
          storageLocation: storageLocation || null,
        });
      }}
      className="space-y-4"
    >
      <div className="flex items-center gap-3 rounded-md bg-muted p-2">
        <CardThumb src={card.imageUrlSmall} alt={card.name} className="w-10" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{card.name}</p>
          <p className="text-xs text-muted-foreground">{card.type}</p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={onBack}>
          Changer
        </Button>
      </div>

      {card.prints.length > 0 ? (
        <div className="space-y-2">
          <Label>Édition</Label>
          <Select value={cardPrintId} onValueChange={(v) => setCardPrintId(v ?? "")}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {card.prints.map((print) => (
                <SelectItem key={print.id} value={print.id}>
                  {print.setName} · {print.setCode} {print.setRarity ? `(${print.setRarity})` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="quantity">Quantité</Label>
          <Input
            id="quantity"
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="purchasePrice">Prix d&apos;achat (€)</Label>
          <Input
            id="purchasePrice"
            type="number"
            min={0}
            step="0.01"
            value={purchasePrice}
            onChange={(e) => setPurchasePrice(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>État</Label>
          <Select value={condition} onValueChange={(v) => setCondition(v ?? "near_mint")}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CARD_CONDITIONS.map((c) => (
                <SelectItem key={c} value={c}>
                  {CONDITION_LABELS[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Langue</Label>
          <Select value={language} onValueChange={(v) => setLanguage(v ?? "en")}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CARD_LANGUAGES.map((l) => (
                <SelectItem key={l} value={l}>
                  {LANGUAGE_LABELS[l]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="storageLocation">Emplacement de stockage</Label>
        <Input
          id="storageLocation"
          placeholder="Classeur 1, page 3..."
          value={storageLocation}
          onChange={(e) => setStorageLocation(e.target.value)}
        />
      </div>

      <div className="flex gap-4">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={isFirstEdition} onCheckedChange={(v) => setIsFirstEdition(v === true)} />
          Première édition
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={isFoil} onCheckedChange={(v) => setIsFoil(v === true)} />
          Foil
        </label>
      </div>

      <Button type="submit" className="w-full" disabled={pending}>
        Ajouter à la collection
      </Button>
    </form>
  );
}
