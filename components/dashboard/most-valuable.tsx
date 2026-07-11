import { getLocale, getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CardThumb } from "@/components/card-thumb";
import { EmptyState } from "@/components/empty-state";
import { formatCurrency } from "@/lib/format";
import type { Locale } from "@/i18n/locales";
import { Gem } from "lucide-react";

type Item = {
  id: string;
  cardName: string;
  imageUrlSmall: string | null;
  estimatedPrice: string | null;
  quantity: number;
};

export async function MostValuable({ items, totalEstimatedValue }: { items: Item[]; totalEstimatedValue: number }) {
  const t = await getTranslations("dashboard.mostValuable");
  const locale = (await getLocale()) as Locale;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t("title")}</CardTitle>
        <p className="text-2xl font-semibold tabular-nums">{formatCurrency(totalEstimatedValue, locale)}</p>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState icon={Gem} title={t("emptyTitle")} description={t("emptyDescription")} />
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                <CardThumb src={item.imageUrlSmall} alt={item.cardName} className="w-10" sizes="40px" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.cardName}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("quantity")} {item.quantity}
                  </p>
                </div>
                <p className="text-sm font-medium tabular-nums">
                  {formatCurrency(Number(item.estimatedPrice ?? 0), locale)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
