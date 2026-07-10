"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Layers } from "lucide-react";
import { scrollToTop } from "@/lib/scroll-to-top";
import type { SetProgressRow } from "@/lib/queries/collection-progress";

export function CollectionProgressTable({
  rows,
  isLoading,
  page,
  pageSize,
  total,
  onPageChange,
}: {
  rows: SetProgressRow[];
  isLoading: boolean;
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const t = useTranslations("collectionProgress");
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return <EmptyState icon={Layers} title={t("emptyTitle")} description={t("emptyDescription")} />;
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("table.setName")}</TableHead>
              <TableHead>{t("table.owned")}</TableHead>
              <TableHead>{t("table.percent")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.setName}>
                <TableCell>
                  <Link href={`/collection-progress/${encodeURIComponent(row.setName)}`} className="hover:underline">
                    {row.setName}
                  </Link>
                </TableCell>
                <TableCell className="tabular-nums">
                  {row.ownedCards} / {row.totalCards}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${row.percent}%` }} />
                    </div>
                    <span className="tabular-nums text-sm text-muted-foreground">{row.percent}%</span>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{t("table.pageInfo", { page, pageCount, total })}</span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            disabled={page <= 1}
            onClick={() => {
              onPageChange(page - 1);
              scrollToTop();
            }}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            disabled={page >= pageCount}
            onClick={() => {
              onPageChange(page + 1);
              scrollToTop();
            }}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
