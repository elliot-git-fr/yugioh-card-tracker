"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { SlidersHorizontal, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FilterControls, type Filters } from "./filter-controls";
import { AddCardDialog } from "./add-card-dialog";
import type { CollectionQuery } from "@/lib/validations/collection";

const SORT_OPTION_VALUES: CollectionQuery["sortBy"][] = ["createdAt", "name", "price", "rarity"];

export function CollectionToolbar({
  search,
  onSearchChange,
  filters,
  onFiltersChange,
  sortBy,
  sortDir,
  onSortChange,
  defaultLanguage,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
  sortBy: CollectionQuery["sortBy"];
  sortDir: CollectionQuery["sortDir"];
  onSortChange: (sortBy: CollectionQuery["sortBy"], sortDir: CollectionQuery["sortDir"]) => void;
  defaultLanguage: string;
}) {
  const t = useTranslations("collection");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-1 items-center gap-2">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t("searchPlaceholder")}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-8"
          />
        </div>

        <div className="hidden sm:flex sm:items-center sm:gap-2">
          <FilterControls filters={filters} onChange={onFiltersChange} />
        </div>

        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger render={<Button variant="outline" size="icon" className="sm:hidden" />}>
            <SlidersHorizontal className="size-4" />
            {activeFilterCount > 0 ? (
              <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-foreground text-[10px] text-background">
                {activeFilterCount}
              </span>
            ) : null}
          </SheetTrigger>
          <SheetContent side="bottom">
            <SheetHeader>
              <SheetTitle>{t("filters.title")}</SheetTitle>
            </SheetHeader>
            <div className="p-4">
              <FilterControls filters={filters} onChange={onFiltersChange} />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <div className="flex items-center gap-2">
        <Select
          value={sortBy}
          onValueChange={(v) => onSortChange(v as CollectionQuery["sortBy"], sortDir)}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTION_VALUES.map((value) => (
              <SelectItem key={value} value={value}>
                {t(`sort.${value}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          size="icon"
          onClick={() => onSortChange(sortBy, sortDir === "asc" ? "desc" : "asc")}
          aria-label={t("reverseOrder")}
        >
          {sortDir === "asc" ? "↑" : "↓"}
        </Button>
        <AddCardDialog defaultLanguage={defaultLanguage} />
      </div>
    </div>
  );
}
