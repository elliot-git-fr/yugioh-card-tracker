"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DUPLICATE_STRATEGIES, type DuplicateStrategy } from "@/lib/import-export/types";

export function ImportOptionsStep({
  value,
  onChange,
  duplicateCount,
  onConfirm,
  pending,
  disabled,
}: {
  value: DuplicateStrategy;
  onChange: (v: DuplicateStrategy) => void;
  duplicateCount: number;
  onConfirm: () => void;
  pending: boolean;
  disabled: boolean;
}) {
  const t = useTranslations("settings.importExport.wizard.optionsStep");

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{t("description", { count: duplicateCount })}</p>
      <fieldset className="space-y-2">
        <legend className="sr-only">{t("legend")}</legend>
        {DUPLICATE_STRATEGIES.map((strategy) => (
          <label
            key={strategy}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
              value === strategy ? "border-primary bg-primary/5" : "hover:bg-muted/50",
            )}
          >
            <input
              type="radio"
              name="duplicate-strategy"
              value={strategy}
              checked={value === strategy}
              onChange={() => onChange(strategy)}
              className="mt-1"
            />
            <span>
              <span className="block text-sm font-medium">{t(`strategies.${strategy}.title`)}</span>
              <span className="block text-xs text-muted-foreground">{t(`strategies.${strategy}.description`)}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {disabled ? <p className="text-sm text-muted-foreground">{t("noRowsReady")}</p> : null}
      <Button className="w-full" onClick={onConfirm} disabled={pending || disabled}>
        {pending ? t("importing") : t("confirm")}
      </Button>
    </div>
  );
}
