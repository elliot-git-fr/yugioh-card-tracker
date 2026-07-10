import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { PieChart } from "lucide-react";

type Item = { label: string; count: number; percent?: number };

export function BreakdownList({
  title,
  items,
  emptyLabel,
}: {
  title: string;
  items: Item[];
  emptyLabel: string;
}) {
  const max = Math.max(...items.map((i) => i.count), 1);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState icon={PieChart} title={emptyLabel} />
        ) : (
          <ul className="space-y-2.5">
            {items.map((item) => (
              <li key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="truncate">{item.label}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {item.count}
                    {item.percent !== undefined ? ` · ${item.percent}%` : ""}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${(item.count / max) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
