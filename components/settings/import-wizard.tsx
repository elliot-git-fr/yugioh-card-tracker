"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAnalyzeImportMutation, useRunImportMutation } from "@/hooks/use-import-export";
import { ImportFileStep, type LoadedFile } from "./import-file-step";
import { ImportMappingStep } from "./import-mapping-step";
import { ImportPreviewStep } from "./import-preview-step";
import { ImportOptionsStep } from "./import-options-step";
import { ImportReport } from "./import-report";
import type {
  AnalysisSummary,
  AnalyzedRow,
  CardCandidate,
  ColumnMapping,
  DuplicateStrategy,
  ImportReport as ImportReportType,
  PrintCandidate,
} from "@/lib/import-export/types";
import type { ResolvedImportRow } from "@/lib/validations/import-export";

type WizardStep = "file" | "analyzing" | "mapping" | "preview" | "importing" | "report";

export function ImportWizard({ onClose }: { onClose: () => void }) {
  const t = useTranslations("settings.importExport.wizard");
  const analyzeMutation = useAnalyzeImportMutation();
  const importMutation = useRunImportMutation();

  const [step, setStep] = useState<WizardStep>("file");
  const [loadedFile, setLoadedFile] = useState<LoadedFile | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [needsMapping, setNeedsMapping] = useState(false);
  const [summary, setSummary] = useState<AnalysisSummary | null>(null);
  const [rows, setRows] = useState<AnalyzedRow[]>([]);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [duplicateStrategy, setDuplicateStrategy] = useState<DuplicateStrategy>("merge");
  const [report, setReport] = useState<ImportReportType | null>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  async function runAnalysis(file: LoadedFile, explicitMapping?: ColumnMapping) {
    setStep("analyzing");
    setAnalyzeError(null);
    const result = await analyzeMutation.mutateAsync({
      fileKind: file.declaredFormat,
      fileText: file.fileText,
      mapping: explicitMapping,
    });

    if ("error" in result) {
      const key = `fileStep.errors.${result.error}`;
      setAnalyzeError(t.has(key) ? t(key) : t("fileStep.errors.generic"));
      setStep("file");
      return;
    }

    setHeaders(result.headers);
    setSummary(result.summary);
    setRows(result.rows);

    if (result.format === "generic-csv" && !explicitMapping) {
      setMapping(result.detectedMapping ?? {});
      setNeedsMapping(true);
      setStep("mapping");
    } else {
      setNeedsMapping(false);
      setStep("preview");
    }
  }

  function handleFileLoaded(file: LoadedFile) {
    setLoadedFile(file);
    void runAnalysis(file);
  }

  function handleMappingConfirmed() {
    if (!loadedFile) return;
    void runAnalysis(loadedFile, mapping);
  }

  function resolveCard(rowNumber: number, candidate: CardCandidate) {
    setRows((prev) =>
      prev.map((row) => (row.rowNumber === rowNumber ? { ...row, status: "ready", cardId: candidate.cardId, cardCandidates: undefined } : row)),
    );
  }

  function resolvePrint(rowNumber: number, candidate: PrintCandidate) {
    setRows((prev) =>
      prev.map((row) =>
        row.rowNumber === rowNumber ? { ...row, status: "ready", cardPrintId: candidate.id, printCandidates: undefined } : row,
      ),
    );
  }

  const importableRows: ResolvedImportRow[] = rows
    .filter((row): row is AnalyzedRow & { cardId: string; resolved: NonNullable<AnalyzedRow["resolved"]> } =>
      (row.status === "ready" || row.status === "duplicate") && !!row.cardId && !!row.resolved,
    )
    .map((row) => ({
      rowNumber: row.rowNumber,
      cardId: row.cardId,
      cardPrintId: row.cardPrintId ?? null,
      quantity: row.resolved.quantity,
      condition: row.resolved.condition as ResolvedImportRow["condition"],
      language: row.resolved.language as ResolvedImportRow["language"],
      purchasePrice: row.resolved.purchasePrice,
      purchasedAt: row.resolved.purchasedAt,
      notes: row.resolved.notes,
      isFirstEdition: row.resolved.isFirstEdition,
      isFoil: row.resolved.isFoil,
      estimatedPrice: row.resolved.estimatedPrice,
      storageLocation: row.resolved.storageLocation,
    }));

  async function handleImport() {
    setStep("importing");
    try {
      const result = await importMutation.mutateAsync({ rows: importableRows, duplicateStrategy });
      setReport(result.report);
      setStep("report");
    } catch {
      toast.error(t("importFailedToast"));
      setStep("preview");
    }
  }

  return (
    <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
      <div className="flex items-center justify-between">
        <h3 ref={headingRef} tabIndex={-1} className="text-sm font-semibold outline-none">
          {t(`steps.${step}`)}
        </h3>
        {step !== "importing" ? (
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t("cancel")}
          </Button>
        ) : null}
      </div>

      {step === "file" ? (
        <>
          <ImportFileStep onFileLoaded={handleFileLoaded} />
          {analyzeError ? (
            <p className="text-sm text-destructive" role="alert">
              {analyzeError}
            </p>
          ) : null}
        </>
      ) : null}

      {step === "analyzing" ? (
        <p className="text-sm text-muted-foreground" role="status">
          {t("analyzing")}
        </p>
      ) : null}

      {step === "mapping" && needsMapping ? (
        <div className="space-y-4">
          <ImportMappingStep headers={headers} mapping={mapping} onChange={setMapping} />
          <Button onClick={handleMappingConfirmed} disabled={analyzeMutation.isPending}>
            {t("mappingStep.confirm")}
          </Button>
        </div>
      ) : null}

      {step === "preview" && summary ? (
        <div className="space-y-4">
          <ImportPreviewStep summary={summary} rows={rows} onResolveCard={resolveCard} onResolvePrint={resolvePrint} />
          <ImportOptionsStep
            value={duplicateStrategy}
            onChange={setDuplicateStrategy}
            duplicateCount={summary.duplicate}
            onConfirm={handleImport}
            pending={importMutation.isPending}
            disabled={importableRows.length === 0}
          />
        </div>
      ) : null}

      {step === "importing" ? (
        <p className="text-sm text-muted-foreground" role="status">
          {t("importingProgress")}
        </p>
      ) : null}

      {step === "report" && report ? <ImportReport report={report} onDone={onClose} /> : null}
    </div>
  );
}
