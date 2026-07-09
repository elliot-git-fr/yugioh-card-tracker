import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CardThumb } from "@/components/card-thumb";
import { EmptyState } from "@/components/empty-state";
import { Clock } from "lucide-react";

type Item = {
  id: string;
  cardName: string;
  imageUrlSmall: string | null;
  quantity: number;
  createdAt: Date;
};

const dateFormatter = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });

export function RecentAdditions({ items }: { items: Item[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Derniers ajouts</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState icon={Clock} title="Aucun ajout récent" description="Ajoutez des cartes à votre collection" />
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                <CardThumb src={item.imageUrlSmall} alt={item.cardName} className="w-10" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.cardName}</p>
                  <p className="text-xs text-muted-foreground">
                    Qté {item.quantity} · {dateFormatter.format(item.createdAt)}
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
