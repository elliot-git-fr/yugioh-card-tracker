import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Layers } from "lucide-react";
import type { SetProgressRow } from "@/lib/queries/collection-progress";

export async function TopSetsProgress({ items }: { items: SetProgressRow[] }) {
  const t = await getTranslations("dashboard.topSets");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t("title")}</CardTitle>
        <CardAction>
          <Button variant="ghost" size="sm" render={<Link href="/collection-progress" />}>
            {t("viewAll")}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState icon={Layers} title={t("emptyTitle")} />
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.setName}>
                <Link
                  href={`/collection-progress/${encodeURIComponent(item.setName)}`}
                  className="-mx-1 block space-y-1 rounded-md px-1 py-0.5 hover:bg-muted/50"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="truncate">{item.setName}</span>
                    <span className="ml-2 shrink-0 tabular-nums text-muted-foreground">
                      {item.ownedCards}/{item.totalCards} · {item.percent}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${item.percent}%` }} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
