"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updatePreferredCardLanguageAction } from "@/lib/actions/settings";
import { CARD_LANGUAGES } from "@/lib/validations/collection";

export function PreferredCardLanguageSelect({ initialValue }: { initialValue: string }) {
  const router = useRouter();
  const t = useTranslations("settings.language");
  const tLanguages = useTranslations("cardLanguages");
  const [pending, startTransition] = useTransition();

  function onChange(value: string | null) {
    if (!value) return;
    startTransition(async () => {
      const result = await updatePreferredCardLanguageAction({ preferredCardLanguage: value });
      if (result.status === "error") {
        toast.error(t("updateError"));
        return;
      }
      router.refresh();
    });
  }

  return (
    <Select value={initialValue} onValueChange={onChange} disabled={pending}>
      <SelectTrigger className="w-full sm:w-48">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {CARD_LANGUAGES.map((language) => (
          <SelectItem key={language} value={language}>
            {tLanguages(language)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
