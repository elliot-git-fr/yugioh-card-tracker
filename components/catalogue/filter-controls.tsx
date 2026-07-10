"use client";

import { useTranslations, useLocale } from "next-intl";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCatalogueFilterOptions } from "@/hooks/use-catalogue";
import { translateGameLabel } from "@/lib/i18n/game-labels";
import type { Locale } from "@/i18n/locales";

export type CatalogueFilters = {
  type?: string;
  frameType?: string;
  attribute?: string;
  race?: string;
  archetype?: string;
  level?: number;
  atkMin?: number;
  atkMax?: number;
  defMin?: number;
  defMax?: number;
  setName?: string;
  rarity?: string;
  owned: "all" | "owned" | "missing";
};

function LabeledSelect({
  label,
  allLabel,
  value,
  options,
  translate,
  onChange,
}: {
  label: string;
  allLabel: string;
  value?: string;
  options: string[];
  translate?: (value: string) => string;
  onChange: (value: string | undefined) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Select value={value ?? "all"} onValueChange={(v) => onChange(!v || v === "all" ? undefined : v)}>
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{allLabel}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {translate ? translate(option) : option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function CatalogueFilterControls({
  filters,
  onChange,
}: {
  filters: CatalogueFilters;
  onChange: (filters: CatalogueFilters) => void;
}) {
  const t = useTranslations("catalogue.filters");
  const locale = useLocale() as Locale;
  const { data: options } = useCatalogueFilterOptions();
  const allLabel = t("all");

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      <LabeledSelect
        label={t("type")}
        allLabel={allLabel}
        value={filters.type}
        options={options?.types ?? []}
        translate={(v) => translateGameLabel("type", v, locale)}
        onChange={(v) => onChange({ ...filters, type: v })}
      />
      <LabeledSelect
        label={t("attribute")}
        allLabel={allLabel}
        value={filters.attribute}
        options={options?.attributes ?? []}
        translate={(v) => translateGameLabel("attribute", v, locale)}
        onChange={(v) => onChange({ ...filters, attribute: v })}
      />
      <LabeledSelect
        label={t("race")}
        allLabel={allLabel}
        value={filters.race}
        options={options?.races ?? []}
        translate={(v) => translateGameLabel("race", v, locale)}
        onChange={(v) => onChange({ ...filters, race: v })}
      />
      <LabeledSelect
        label={t("archetype")}
        allLabel={allLabel}
        value={filters.archetype}
        options={options?.archetypes ?? []}
        onChange={(v) => onChange({ ...filters, archetype: v })}
      />
      <LabeledSelect
        label={t("set")}
        allLabel={allLabel}
        value={filters.setName}
        options={options?.setNames ?? []}
        onChange={(v) => onChange({ ...filters, setName: v })}
      />
      <LabeledSelect
        label={t("rarity")}
        allLabel={allLabel}
        value={filters.rarity}
        options={options?.rarities ?? []}
        onChange={(v) => onChange({ ...filters, rarity: v })}
      />

      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">{t("level")}</Label>
        <Input
          type="number"
          min={0}
          max={13}
          value={filters.level ?? ""}
          onChange={(e) => onChange({ ...filters, level: e.target.value ? Number(e.target.value) : undefined })}
        />
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">{t("owned")}</Label>
        <Select value={filters.owned} onValueChange={(v) => onChange({ ...filters, owned: (v ?? "all") as CatalogueFilters["owned"] })}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("ownedAll")}</SelectItem>
            <SelectItem value="owned">{t("ownedOwned")}</SelectItem>
            <SelectItem value="missing">{t("ownedMissing")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="col-span-2 grid grid-cols-2 gap-3 sm:col-span-1">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">{t("atkMin")}</Label>
          <Input
            type="number"
            min={0}
            value={filters.atkMin ?? ""}
            onChange={(e) => onChange({ ...filters, atkMin: e.target.value ? Number(e.target.value) : undefined })}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">{t("atkMax")}</Label>
          <Input
            type="number"
            min={0}
            value={filters.atkMax ?? ""}
            onChange={(e) => onChange({ ...filters, atkMax: e.target.value ? Number(e.target.value) : undefined })}
          />
        </div>
      </div>
      <div className="col-span-2 grid grid-cols-2 gap-3 sm:col-span-1">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">{t("defMin")}</Label>
          <Input
            type="number"
            min={0}
            value={filters.defMin ?? ""}
            onChange={(e) => onChange({ ...filters, defMin: e.target.value ? Number(e.target.value) : undefined })}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">{t("defMax")}</Label>
          <Input
            type="number"
            min={0}
            value={filters.defMax ?? ""}
            onChange={(e) => onChange({ ...filters, defMax: e.target.value ? Number(e.target.value) : undefined })}
          />
        </div>
      </div>
    </div>
  );
}
