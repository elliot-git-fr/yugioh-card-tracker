import { getLocale, getTranslations } from "next-intl/server";
import { Card, CardContent } from "@/components/ui/card";
import { ProgressRing } from "./progress-ring";
import { formatNumber } from "@/lib/format";
import type { Locale } from "@/i18n/locales";

export async function GlobalProgress({
  totalCardsInCatalog,
  uniqueCardsOwned,
  totalCopiesOwned,
}: {
  totalCardsInCatalog: number;
  uniqueCardsOwned: number;
  totalCopiesOwned: number;
}) {
  const t = await getTranslations("dashboard.globalProgress");
  const locale = (await getLocale()) as Locale;
  const percent = totalCardsInCatalog > 0 ? Math.round((uniqueCardsOwned / totalCardsInCatalog) * 1000) / 10 : 0;

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-6 p-6 sm:flex-row">
        <div className="relative shrink-0">
          <ProgressRing percent={percent} size={160} strokeWidth={14} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold tabular-nums">{percent}%</span>
            <span className="text-xs text-muted-foreground">{t("percentComplete")}</span>
          </div>
        </div>
        <div className="grid flex-1 grid-cols-1 gap-4 text-center sm:grid-cols-3 sm:text-left">
          <div>
            <p className="text-2xl font-semibold tabular-nums">{formatNumber(totalCardsInCatalog, locale)}</p>
            <p className="text-sm text-muted-foreground">{t("totalCardsInCatalog")}</p>
          </div>
          <div>
            <p className="text-2xl font-semibold tabular-nums">{formatNumber(uniqueCardsOwned, locale)}</p>
            <p className="text-sm text-muted-foreground">{t("uniqueCardsOwned")}</p>
          </div>
          <div>
            <p className="text-2xl font-semibold tabular-nums">{formatNumber(totalCopiesOwned, locale)}</p>
            <p className="text-sm text-muted-foreground">{t("totalCopiesOwned")}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
