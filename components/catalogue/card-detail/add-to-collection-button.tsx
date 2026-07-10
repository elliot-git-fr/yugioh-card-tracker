"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AddCardForm, type CatalogCard } from "@/components/collection/add-card-form";
import { useAddCardMutation } from "@/hooks/use-collection";

export function AddToCollectionButton({
  card,
  defaultLanguage,
}: {
  card: CatalogCard;
  defaultLanguage: string;
}) {
  const t = useTranslations("cardDetail");
  const [open, setOpen] = useState(false);
  const addCard = useAddCardMutation();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>{t("addToCollection")}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("addToCollection")}</DialogTitle>
        </DialogHeader>
        <AddCardForm
          card={card}
          defaultLanguage={defaultLanguage}
          onSubmit={async (values) => {
            await addCard.mutateAsync(values);
            setOpen(false);
          }}
          pending={addCard.isPending}
        />
      </DialogContent>
    </Dialog>
  );
}
