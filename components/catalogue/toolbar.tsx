"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { LayoutGrid, List, Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CatalogueFilterControls, type CatalogueFilters } from "./filter-controls";
import type { CatalogueQuery } from "@/lib/validations/catalogue";

const SORT_VALUES: CatalogueQuery["sortBy"][] = ["name", "releaseDate", "atk", "recentlyAdded"];

export function CatalogueToolbar({
  search,
  onSearchChange,
  filters,
  onFiltersChange,
  sortBy,
  sortDir,
  onSortChange,
  view,
  onViewChange,
  onReset,
  hasActiveFilters,
  resultCount,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  filters: CatalogueFilters;
  onFiltersChange: (filters: CatalogueFilters) => void;
  sortBy: CatalogueQuery["sortBy"];
  sortDir: CatalogueQuery["sortDir"];
  onSortChange: (sortBy: CatalogueQuery["sortBy"], sortDir: CatalogueQuery["sortDir"]) => void;
  view: "grid" | "list";
  onViewChange: (view: "grid" | "list") => void;
  onReset: () => void;
  hasActiveFilters: boolean;
  resultCount: number;
}) {
  const t = useTranslations("catalogue");
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative max-w-sm flex-1">
            <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("searchPlaceholder")}
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-8"
            />
          </div>
          <span className="hidden shrink-0 text-sm text-muted-foreground sm:inline">
            {t("resultCount", { count: resultCount })}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
            <SheetTrigger render={<Button variant="outline" />}>
              <SlidersHorizontal className="size-4" />
              {t("filters.title")}
              {hasActiveFilters ? <span className="ml-1 size-1.5 rounded-full bg-foreground" /> : null}
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
              <SheetHeader>
                <SheetTitle>{t("filters.title")}</SheetTitle>
              </SheetHeader>
              <div className="space-y-4 p-4">
                <CatalogueFilterControls filters={filters} onChange={onFiltersChange} />
                {hasActiveFilters ? (
                  <Button variant="ghost" onClick={onReset} className="w-full">
                    <X className="size-4" />
                    {t("resetFilters")}
                  </Button>
                ) : null}
              </div>
            </SheetContent>
          </Sheet>

          <Select value={sortBy} onValueChange={(v) => onSortChange(v as CatalogueQuery["sortBy"], sortDir)}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_VALUES.map((value) => (
                <SelectItem key={value} value={value}>
                  {t(`sort.${value === "name" && sortDir === "desc" ? "nameDesc" : value}`)}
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

          <div className="flex items-center rounded-md border p-0.5">
            <Button
              variant={view === "grid" ? "secondary" : "ghost"}
              size="icon-sm"
              onClick={() => onViewChange("grid")}
              aria-label={t("viewGrid")}
            >
              <LayoutGrid className="size-4" />
            </Button>
            <Button
              variant={view === "list" ? "secondary" : "ghost"}
              size="icon-sm"
              onClick={() => onViewChange("list")}
              aria-label={t("viewList")}
            >
              <List className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
