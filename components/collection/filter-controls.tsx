"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCollectionFilterOptions } from "@/hooks/use-collection";

export type Filters = {
  setName?: string;
  rarity?: string;
  type?: string;
  archetype?: string;
};

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value?: string;
  options: string[];
  onChange: (value: string | undefined) => void;
}) {
  return (
    <Select value={value ?? "all"} onValueChange={(v) => onChange(!v || v === "all" ? undefined : v)}>
      <SelectTrigger className="w-full sm:w-44">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{label} — Tous</SelectItem>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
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
  const { data: options } = useCollectionFilterOptions();

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <FilterSelect
        label="Extension"
        value={filters.setName}
        options={options?.setNames ?? []}
        onChange={(v) => onChange({ ...filters, setName: v })}
      />
      <FilterSelect
        label="Rareté"
        value={filters.rarity}
        options={options?.rarities ?? []}
        onChange={(v) => onChange({ ...filters, rarity: v })}
      />
      <FilterSelect
        label="Type"
        value={filters.type}
        options={options?.types ?? []}
        onChange={(v) => onChange({ ...filters, type: v })}
      />
      <FilterSelect
        label="Archétype"
        value={filters.archetype}
        options={options?.archetypes ?? []}
        onChange={(v) => onChange({ ...filters, archetype: v })}
      />
    </div>
  );
}
