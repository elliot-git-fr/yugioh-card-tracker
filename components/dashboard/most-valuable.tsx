import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CardThumb } from "@/components/card-thumb";
import { EmptyState } from "@/components/empty-state";
import { formatCurrency } from "@/lib/format";
import { Gem } from "lucide-react";

type Item = {
  id: string;
  cardName: string;
  imageUrlSmall: string | null;
  estimatedPrice: string | null;
  quantity: number;
};

export function MostValuable({ items }: { items: Item[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Cartes les plus chères</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState
            icon={Gem}
            title="Aucune estimation de valeur"
            description="Renseignez un prix estimé sur vos cartes"
          />
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                <CardThumb src={item.imageUrlSmall} alt={item.cardName} className="w-10" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.cardName}</p>
                  <p className="text-xs text-muted-foreground">Qté {item.quantity}</p>
                </div>
                <p className="text-sm font-medium tabular-nums">
                  {formatCurrency(Number(item.estimatedPrice ?? 0))}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
