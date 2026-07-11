"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload } from "lucide-react";
import { ExportActions } from "./export-actions";
import { ImportWizard } from "./import-wizard";

export function ImportExportSettings() {
  const t = useTranslations("settings.importExport");
  const [importOpen, setImportOpen] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <p className="text-sm font-medium">{t("export.title")}</p>
          <ExportActions />
        </div>

        <div className="space-y-2 border-t pt-4">
          <p className="text-sm font-medium">{t("import.title")}</p>
          {importOpen ? (
            <ImportWizard onClose={() => setImportOpen(false)} />
          ) : (
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload className="size-4" />
              {t("import.startButton")}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
