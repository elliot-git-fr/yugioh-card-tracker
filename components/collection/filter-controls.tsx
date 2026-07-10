"use client";

import { useTranslations } from "next-intl";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCollectionFilterOptions } from "@/hooks/use-collection";
import type { CARD_LANGUAGES } from "@/lib/validations/collection";

export type Filters = {
  setName?: string;
  rarity?: string;
  type?: string;
  archetype?: string;
  language?: (typeof CARD_LANGUAGES)[number];
};

function FilterSelect({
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
    <Select value={value ?? "all"} onValueChange={(v) => onChange(!v || v === "all" ? undefined : v)}>
      <SelectTrigger className="w-full sm:w-44">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">
          {label} — {allLabel}
        </SelectItem>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {translate ? translate(option) : option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function FilterControls({
  filters,
  onChange,
}: {
  filters: Filters;
  onChange: (filters: Filters) => void;
}) {
  const t = useTranslations("collection.filters");
  const tLanguages = useTranslations("cardLanguages");
  const { data: options } = useCollectionFilterOptions();
  const allLabel = t("all");

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <FilterSelect
        label={t("set")}
        allLabel={allLabel}
        value={filters.setName}
        options={options?.setNames ?? []}
        onChange={(v) => onChange({ ...filters, setName: v })}
      />
      <FilterSelect
        label={t("rarity")}
        allLabel={allLabel}
        value={filters.rarity}
        options={options?.rarities ?? []}
        onChange={(v) => onChange({ ...filters, rarity: v })}
      />
      <FilterSelect
        label={t("type")}
        allLabel={allLabel}
        value={filters.type}
        options={options?.types ?? []}
        onChange={(v) => onChange({ ...filters, type: v })}
      />
      <FilterSelect
        label={t("archetype")}
        allLabel={allLabel}
        value={filters.archetype}
        options={options?.archetypes ?? []}
        onChange={(v) => onChange({ ...filters, archetype: v })}
      />
      <FilterSelect
        label={t("language")}
        allLabel={allLabel}
        value={filters.language}
        options={options?.languages ?? []}
        translate={(v) => tLanguages(v)}
        onChange={(v) => onChange({ ...filters, language: v as Filters["language"] })}
      />
    </div>
  );
}
