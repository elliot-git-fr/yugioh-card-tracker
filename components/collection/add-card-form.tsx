"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CardThumb } from "@/components/card-thumb";
import { CARD_CONDITIONS, CARD_LANGUAGES } from "@/lib/validations/collection";

export type CatalogCard = {
  id: string;
  name: string;
  type: string;
  imageUrlSmall: string | null;
  prints: { id: string; setName: string; setCode: string; setRarity: string | null }[];
};

export type AddCardValues = {
  cardId: string;
  cardPrintId: string | null;
  quantity: number;
  condition: string;
  language: string;
  isFirstEdition: boolean;
  isFoil: boolean;
  purchasePrice: number | null;
  storageLocation: string | null;
};

export function AddCardForm({
  card,
  defaultLanguage,
  defaultCardPrintId,
  onBack,
  onSubmit,
  pending,
}: {
  card: CatalogCard;
  defaultLanguage: string;
  defaultCardPrintId?: string;
  onBack?: () => void;
  onSubmit: (values: AddCardValues) => Promise<void>;
  pending: boolean;
}) {
  const t = useTranslations("collection.addDialog");
  const tButtons = useTranslations("buttons");
  const tConditions = useTranslations("cardConditions");
  const tLanguages = useTranslations("cardLanguages");
  const [cardPrintId, setCardPrintId] = useState<string>(defaultCardPrintId ?? card.prints[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [condition, setCondition] = useState<string>("near_mint");
  const [language, setLanguage] = useState<string>(defaultLanguage);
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
        <CardThumb src={card.imageUrlSmall} alt={card.name} className="w-10" sizes="40px" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{card.name}</p>
          <p className="text-xs text-muted-foreground">{card.type}</p>
        </div>
        {onBack ? (
          <Button type="button" variant="ghost" size="sm" onClick={onBack}>
            {tButtons("change")}
          </Button>
        ) : null}
      </div>

      {card.prints.length > 0 ? (
        <div className="space-y-2">
          <Label>{t("print")}</Label>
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
          <Label htmlFor="quantity">{t("quantity")}</Label>
          <Input
            id="quantity"
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="purchasePrice">{t("purchasePrice")}</Label>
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
          <Label>{t("condition")}</Label>
          <Select value={condition} onValueChange={(v) => setCondition(v ?? "near_mint")}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CARD_CONDITIONS.map((c) => (
                <SelectItem key={c} value={c}>
                  {tConditions(c)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>{t("language")}</Label>
          <Select value={language} onValueChange={(v) => setLanguage(v ?? defaultLanguage)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CARD_LANGUAGES.map((l) => (
                <SelectItem key={l} value={l}>
                  {tLanguages(l)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="storageLocation">{t("storageLocation")}</Label>
        <Input
          id="storageLocation"
          placeholder={t("storageLocationPlaceholder")}
          value={storageLocation}
          onChange={(e) => setStorageLocation(e.target.value)}
        />
      </div>

      <div className="flex gap-4">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={isFirstEdition} onCheckedChange={(v) => setIsFirstEdition(v === true)} />
          {t("firstEdition")}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={isFoil} onCheckedChange={(v) => setIsFoil(v === true)} />
          {t("foil")}
        </label>
      </div>

      <Button type="submit" className="w-full" disabled={pending}>
        {t("submit")}
      </Button>
    </form>
  );
}
