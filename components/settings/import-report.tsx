"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { ImportReport as ImportReportType } from "@/lib/import-export/types";

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border p-2 text-center">
      <p className="text-lg font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

export function ImportReport({ report, onDone }: { report: ImportReportType; onDone: () => void }) {
  const t = useTranslations("settings.importExport.wizard.report");

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <Stat label={t("imported")} value={report.imported} />
        <Stat label={t("merged")} value={report.merged} />
        <Stat label={t("replaced")} value={report.replaced} />
        <Stat label={t("skipped")} value={report.skipped} />
        <Stat label={t("failed")} value={report.failed} />
      </div>
      {report.errors.length > 0 ? (
        <div className="max-h-40 overflow-y-auto rounded-lg border p-3 text-xs text-muted-foreground">
          {report.errors.map((e) => (
            <p key={e.rowNumber}>
              {t("rowError", { row: e.rowNumber })}: {e.message}
            </p>
          ))}
        </div>
      ) : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button render={<Link href="/collection" />}>{t("viewCollection")}</Button>
        <Button variant="outline" onClick={onDone}>
          {t("close")}
        </Button>
      </div>
    </div>
  );
}
