"use client";

import { useTranslations } from "next-intl";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ExportActions() {
  const t = useTranslations("settings.importExport.export");

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" render={<a href="/api/collection/export/csv" />}>
          <Download className="size-4" />
          {t("csvButton")}
        </Button>
        <Button variant="outline" render={<a href="/api/collection/export/json" />}>
          <Download className="size-4" />
          {t("jsonButton")}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{t("jsonDescription")}</p>
    </div>
  );
}
