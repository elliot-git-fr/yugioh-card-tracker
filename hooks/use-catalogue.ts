"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getCatalogueAction, getCatalogueFilterOptionsAction } from "@/lib/actions/catalogue";
import type { CatalogueQuery } from "@/lib/validations/catalogue";

export function useCatalogueQuery(query: CatalogueQuery) {
  return useQuery({
    queryKey: ["catalogue", query],
    queryFn: () => getCatalogueAction(query),
    placeholderData: keepPreviousData,
  });
}

export function useCatalogueFilterOptions() {
  return useQuery({
    queryKey: ["catalogue-filter-options"],
    queryFn: () => getCatalogueFilterOptionsAction(),
    staleTime: 5 * 60_000,
  });
}
