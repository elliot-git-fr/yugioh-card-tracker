"use client";

import { useQuery } from "@tanstack/react-query";
import { searchCatalogAction } from "@/lib/actions/collection";

export function useCatalogSearch(query: string) {
  return useQuery({
    queryKey: ["catalog-search", query],
    queryFn: () => searchCatalogAction(query),
    enabled: query.trim().length >= 2,
  });
}
