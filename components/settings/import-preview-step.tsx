"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { VariantProps } from "class-variance-authority";
import { Badge, badgeVariants } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { AnalysisSummary, AnalyzedRow, CardCandidate, PrintCandidate, RowStatus } from "@/lib/import-export/types";

const PAGE_SIZE = 25;

const STATUS_VARIANTS: Record<RowStatus, NonNullable<VariantProps<typeof badgeVariants>["variant"]>> = {
  ready: "success",
  ambiguous: "warning",
  invalid: "destructive",
  duplicate: "secondary",
  ignored: "outline",
};

function StatusBadge({ status }: { status: RowStatus }) {
  const t = useTranslations("settings.importExport.wizard.status");
  return <Badge variant={STATUS_VARIANTS[status]}>{t(status)}</Badge>;
}

function SummaryStat({ label, value, accent }: { label: string; value: number; accent?: "success" | "warning" | "destructive" }) {
  const colorClass =
    accent === "success" ? "text-success" : accent === "warning" ? "text-warning" : accent === "destructive" ? "text-destructive" : "";
  return (
    <div className="rounded-lg border p-2 text-center">
      <p className={`text-lg font-semibold tabular-nums ${colorClass}`}>{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

export function ImportPreviewStep({
  summary,
  rows,
  onResolveCard,
  onResolvePrint,
}: {
  summary: AnalysisSummary;
  rows: AnalyzedRow[];
  onResolveCard: (rowNumber: number, candidate: CardCandidate) => void;
  onResolvePrint: (rowNumber: number, candidate: PrintCandidate) => void;
}) {
  const t = useTranslations("settings.importExport.wizard.previewStep");
  const tErrors = useTranslations("settings.importExport.wizard.errors");
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = useMemo(() => rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [rows, page]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <SummaryStat label={t("summary.total")} value={summary.totalRows} />
        <SummaryStat label={t("summary.ready")} value={summary.ready} accent="success" />
        <SummaryStat label={t("summary.ambiguous")} value={summary.ambiguous} accent="warning" />
        <SummaryStat label={t("summary.duplicate")} value={summary.duplicate} />
        <SummaryStat label={t("summary.invalid")} value={summary.invalid} accent="destructive" />
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("table.row")}</TableHead>
              <TableHead>{t("table.status")}</TableHead>
              <TableHead>{t("table.card")}</TableHead>
              <TableHead>{t("table.details")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageRows.map((row) => (
              <TableRow key={row.rowNumber}>
                <TableCell className="tabular-nums text-muted-foreground">{row.rowNumber}</TableCell>
                <TableCell>
                  <StatusBadge status={row.status} />
                </TableCell>
                <TableCell>
                  {row.status === "ambiguous" && row.cardCandidates ? (
                    <div className="space-y-1">
                      {row.cardCandidates.slice(0, 5).map((c) => (
                        <Button
                          key={c.cardId}
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onResolveCard(row.rowNumber, c)}
                        >
                          {c.name}
                        </Button>
                      ))}
                    </div>
                  ) : row.status === "ambiguous" && row.printCandidates ? (
                    <div className="space-y-1">
                      <p className="text-sm font-medium">{row.input.cardName}</p>
                      {row.printCandidates.slice(0, 8).map((p) => (
                        <Button
                          key={p.id}
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onResolvePrint(row.rowNumber, p)}
                        >
                          {p.setName} · {p.setCode} {p.setRarity ? `(${p.setRarity})` : ""}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <span className="text-sm">{row.input.cardName ?? row.input.ygoprodeckId ?? "—"}</span>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {row.message
                    ? tErrors.has(row.message)
                      ? tErrors(row.message)
                      : row.message
                    : row.resolved
                      ? `${t("table.qty")} ${row.resolved.quantity}`
                      : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{t("table.pageInfo", { page, pageCount })}</span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            disabled={page >= pageCount}
            onClick={() => setPage((p) => p + 1)}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
