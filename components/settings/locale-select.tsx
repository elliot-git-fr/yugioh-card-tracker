"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateLocaleAction } from "@/lib/actions/settings";
import { LOCALES, type Locale } from "@/i18n/locales";

export function LocaleSelect({ initialLocale }: { initialLocale: Locale }) {
  const router = useRouter();
  const t = useTranslations("settings.language");
  const [pending, startTransition] = useTransition();

  function onChange(value: string | null) {
    if (!value) return;
    startTransition(async () => {
      const result = await updateLocaleAction({ locale: value });
      if (result.status === "error") {
        toast.error(t("updateError"));
        return;
      }
      router.refresh();
    });
  }

  return (
    <Select value={initialLocale} onValueChange={onChange} disabled={pending}>
      <SelectTrigger className="w-full sm:w-48">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {LOCALES.map((locale) => (
          <SelectItem key={locale} value={locale}>
            {locale === "fr" ? "Français" : "English"}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
