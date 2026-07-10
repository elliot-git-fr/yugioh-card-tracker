"use client";

import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SetProgressQueryInput } from "@/lib/validations/collection-progress";

const SORT_VALUES: SetProgressQueryInput["sortBy"][] = ["percent", "name", "owned", "total"];

export function CollectionProgressToolbar({
  search,
  onSearchChange,
  sortBy,
  sortDir,
  onSortChange,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  sortBy: SetProgressQueryInput["sortBy"];
  sortDir: SetProgressQueryInput["sortDir"];
  onSortChange: (sortBy: SetProgressQueryInput["sortBy"], sortDir: SetProgressQueryInput["sortDir"]) => void;
}) {
  const t = useTranslations("collectionProgress");

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative max-w-sm flex-1">
        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder={t("searchPlaceholder")}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8"
        />
      </div>

      <div className="flex items-center gap-2">
        <Select value={sortBy} onValueChange={(v) => onSortChange(v as SetProgressQueryInput["sortBy"], sortDir)}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_VALUES.map((value) => (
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
      </div>
    </div>
  );
}
