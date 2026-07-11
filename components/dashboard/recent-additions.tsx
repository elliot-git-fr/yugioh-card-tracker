import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CardThumb } from "@/components/card-thumb";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Clock } from "lucide-react";

type Item = {
  id: string;
  cardName: string;
  imageUrlSmall: string | null;
  quantity: number;
  createdAt: Date;
};

export async function RecentAdditions({ items }: { items: Item[] }) {
  const t = await getTranslations("dashboard.recentAdditions");
  const locale = await getLocale();
  const dateFormatter = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t("title")}</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState
            icon={Clock}
            title={t("emptyTitle")}
            description={t("emptyDescription")}
            action={
              <Button variant="outline" size="sm" render={<Link href="/catalogue" />}>
                {t("emptyAction")}
              </Button>
            }
          />
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                <CardThumb src={item.imageUrlSmall} alt={item.cardName} className="w-10" sizes="40px" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.cardName}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("quantity")} {item.quantity} · {dateFormatter.format(item.createdAt)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
