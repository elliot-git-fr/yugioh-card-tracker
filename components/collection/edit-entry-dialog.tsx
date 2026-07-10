"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useUpdateEntryMutation } from "@/hooks/use-collection";
import { CARD_CONDITIONS, CARD_LANGUAGES } from "@/lib/validations/collection";

export type EditableEntry = {
  id: string;
  condition: string;
  language: string;
  isFirstEdition: boolean;
  isFoil: boolean;
  purchasePrice: string | null;
  storageLocation: string | null;
  notes: string | null;
};

export function EditEntryDialog({ entry }: { entry: EditableEntry }) {
  const tDialog = useTranslations("collection.editDialog");
  const tAdd = useTranslations("collection.addDialog");
  const tButtons = useTranslations("buttons");
  const tConditions = useTranslations("cardConditions");
  const tLanguages = useTranslations("cardLanguages");
  const [open, setOpen] = useState(false);
  const [condition, setCondition] = useState(entry.condition);
  const [language, setLanguage] = useState(entry.language);
  const [isFirstEdition, setIsFirstEdition] = useState(entry.isFirstEdition);
  const [isFoil, setIsFoil] = useState(entry.isFoil);
  const [purchasePrice, setPurchasePrice] = useState(entry.purchasePrice ?? "");
  const [storageLocation, setStorageLocation] = useState(entry.storageLocation ?? "");
  const mutation = useUpdateEntryMutation();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="icon-sm" aria-label={tDialog("edit")} />}>
        <Pencil className="size-3.5" />
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{tDialog("title")}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await mutation.mutateAsync({
              entryId: entry.id,
              condition,
              language,
              isFirstEdition,
              isFoil,
              purchasePrice: purchasePrice ? Number(purchasePrice) : null,
              storageLocation: storageLocation || null,
            });
            setOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{tAdd("condition")}</Label>
              <Select value={condition} onValueChange={(v) => setCondition(v ?? condition)}>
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
              <Label>{tAdd("language")}</Label>
              <Select value={language} onValueChange={(v) => setLanguage(v ?? language)}>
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
            <Label htmlFor="edit-purchase-price">{tAdd("purchasePrice")}</Label>
            <Input
              id="edit-purchase-price"
              type="number"
              min={0}
              step="0.01"
              value={purchasePrice}
              onChange={(e) => setPurchasePrice(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-storage-location">{tAdd("storageLocation")}</Label>
            <Input
              id="edit-storage-location"
              placeholder={tAdd("storageLocationPlaceholder")}
              value={storageLocation}
              onChange={(e) => setStorageLocation(e.target.value)}
            />
          </div>

          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={isFirstEdition} onCheckedChange={(v) => setIsFirstEdition(v === true)} />
              {tAdd("firstEdition")}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={isFoil} onCheckedChange={(v) => setIsFoil(v === true)} />
              {tAdd("foil")}
            </label>
          </div>

          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {tButtons("save")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
