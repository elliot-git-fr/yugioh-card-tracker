"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Upload } from "lucide-react";
import { MAX_IMPORT_FILE_SIZE_BYTES } from "@/lib/validations/import-export";

export type LoadedFile = { fileName: string; fileText: string; declaredFormat: "csv" | "json" };

export function ImportFileStep({ onFileLoaded }: { onFileLoaded: (file: LoadedFile) => void }) {
  const t = useTranslations("settings.importExport.wizard.fileStep");
  const inputId = useId();
  const [error, setError] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);

  async function handleFile(file: File) {
    setError(null);
    const lowerName = file.name.toLowerCase();
    const isCsv = lowerName.endsWith(".csv");
    const isJson = lowerName.endsWith(".json");
    if (!isCsv && !isJson) {
      setError(t("invalidType"));
      return;
    }
    if (file.size > MAX_IMPORT_FILE_SIZE_BYTES) {
      setError(t("tooLarge"));
      return;
    }
    if (file.size === 0) {
      setError(t("emptyFile"));
      return;
    }

    setIsReading(true);
    try {
      const text = await file.text();
      onFileLoaded({ fileName: file.name, fileText: text, declaredFormat: isCsv ? "csv" : "json" });
    } catch {
      setError(t("readError"));
    } finally {
      setIsReading(false);
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("description")}</p>
      <input
        id={inputId}
        type="file"
        accept=".csv,.json"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />
      <label
        htmlFor={inputId}
        className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-center transition-colors hover:border-primary/40 hover:bg-muted/50"
      >
        <Upload className="size-6 text-muted-foreground" />
        <span className="text-sm font-medium">{t("chooseFile")}</span>
        <span className="text-xs text-muted-foreground">{t("acceptedFormats")}</span>
      </label>
      {isReading ? (
        <p className="text-sm text-muted-foreground" role="status">
          {t("reading")}
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
