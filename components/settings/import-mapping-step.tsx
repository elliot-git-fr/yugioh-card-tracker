"use client";

import { useTranslations } from "next-intl";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MAPPABLE_FIELDS, type ColumnMapping } from "@/lib/import-export/types";

const NO_COLUMN = "__none__";

export function ImportMappingStep({
  headers,
  mapping,
  onChange,
}: {
  headers: string[];
  mapping: ColumnMapping;
  onChange: (mapping: ColumnMapping) => void;
}) {
  const t = useTranslations("settings.importExport.wizard.mappingStep");
  const tFields = useTranslations("settings.importExport.wizard.fields");

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{t("description")}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {MAPPABLE_FIELDS.map((field) => (
          <div key={field} className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">{tFields(field)}</Label>
            <Select
              value={mapping[field] ?? NO_COLUMN}
              onValueChange={(v) => onChange({ ...mapping, [field]: !v || v === NO_COLUMN ? undefined : v })}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_COLUMN}>{t("noColumn")}</SelectItem>
                {headers.map((header) => (
                  <SelectItem key={header} value={header}>
                    {header}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>
    </div>
  );
}
