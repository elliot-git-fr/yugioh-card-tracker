"use client";

import { useTranslations } from "next-intl";
import { ScanText, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import type { QueueItem, QueueItemStatus } from "@/lib/scanner/queue/queue-reducer";

const STATUS_VARIANT: Record<QueueItemStatus, "success" | "warning" | "destructive"> = {
  recognized: "success",
  ambiguous: "warning",
  failed: "destructive",
};

export function ScanQueue({
  queue,
  onRemove,
  onQuantityChange,
  onCorrect,
}: {
  queue: QueueItem[];
  onRemove: (id: string) => void;
  onQuantityChange: (id: string, quantity: number) => void;
  onCorrect: (id: string) => void;
}) {
  const t = useTranslations("scanner.queue");

  if (queue.length === 0) {
    return <EmptyState icon={ScanText} title={t("emptyTitle")} description={t("emptyDescription")} />;
  }

  return (
    <div className="space-y-2 p-4">
      {queue.map((item) => (
        <div key={item.id} className="flex items-center gap-3 rounded-lg border p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.thumbnailDataUrl} alt="" className="h-14 w-10 shrink-0 rounded object-cover" />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate text-sm font-medium">
              {item.card?.nameFr || item.card?.name || item.rawName || t("unrecognized")}
            </p>
            <Badge variant={STATUS_VARIANT[item.status]}>{t(`status.${item.status}`)}</Badge>
          </div>
          {item.status === "recognized" ? (
            <Input
              type="number"
              min={1}
              max={999}
              value={item.quantity}
              onChange={(e) => onQuantityChange(item.id, Number(e.target.value))}
              className="h-9 w-16 shrink-0 text-center"
              aria-label={t("quantity")}
            />
          ) : (
            <Button variant="outline" size="sm" className="shrink-0" onClick={() => onCorrect(item.id)}>
              {t("correct")}
            </Button>
          )}
          <Button variant="ghost" size="icon" className="shrink-0" onClick={() => onRemove(item.id)} aria-label={t("remove")}>
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}
    </div>
  );
}
