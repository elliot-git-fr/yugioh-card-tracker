"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { analyzeImportAction, runImportAction } from "@/lib/actions/import-export";

export function useAnalyzeImportMutation() {
  return useMutation({ mutationFn: analyzeImportAction });
}

export function useRunImportMutation() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: runImportAction,
    onSuccess: () => {
      // Collection/catalogue-progress lists are cached client-side via
      // TanStack Query; the dashboard is a plain Server Component, so its
      // numbers need a router refresh rather than a query invalidation.
      queryClient.invalidateQueries({ queryKey: ["collection"] });
      queryClient.invalidateQueries({ queryKey: ["collection-filter-options"] });
      queryClient.invalidateQueries({ queryKey: ["collection-progress"] });
      queryClient.invalidateQueries({ queryKey: ["collection-progress-missing"] });
      router.refresh();
    },
  });
}
