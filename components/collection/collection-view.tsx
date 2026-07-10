"use client";

import { useState } from "react";
import { useCollectionQuery } from "@/hooks/use-collection";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { CollectionToolbar } from "./toolbar";
import { CollectionTable } from "./collection-table";
import type { Filters } from "./filter-controls";
import type { CollectionQuery } from "@/lib/validations/collection";

const PAGE_SIZE = 25;

export function CollectionView({ defaultLanguage }: { defaultLanguage: string }) {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Filters>({});
  const [sortBy, setSortBy] = useState<CollectionQuery["sortBy"]>("createdAt");
  const [sortDir, setSortDir] = useState<CollectionQuery["sortDir"]>("desc");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search);

  const query: CollectionQuery = {
    search: debouncedSearch || undefined,
    setName: filters.setName,
    rarity: filters.rarity,
    type: filters.type,
    archetype: filters.archetype,
    language: filters.language,
    sortBy,
    sortDir,
    page,
    pageSize: PAGE_SIZE,
  };

  const { data, isLoading, isPlaceholderData } = useCollectionQuery(query);

  function updateFilters(next: Filters) {
    setFilters(next);
    setPage(1);
  }

  function updateSearch(next: string) {
    setSearch(next);
    setPage(1);
  }

  function updateSort(nextSortBy: CollectionQuery["sortBy"], nextSortDir: CollectionQuery["sortDir"]) {
    setSortBy(nextSortBy);
    setSortDir(nextSortDir);
    setPage(1);
  }

  return (
    <div className="space-y-4">
      <CollectionToolbar
        search={search}
        onSearchChange={updateSearch}
        filters={filters}
        onFiltersChange={updateFilters}
        sortBy={sortBy}
        sortDir={sortDir}
        onSortChange={updateSort}
        defaultLanguage={defaultLanguage}
      />
      <div className={isPlaceholderData ? "opacity-60 transition-opacity" : undefined}>
        <CollectionTable
          rows={data?.rows ?? []}
          isLoading={isLoading}
          page={page}
          pageSize={PAGE_SIZE}
          total={data?.total ?? 0}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
