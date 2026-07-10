"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getMissingCardsAction, getSetProgressListAction } from "@/lib/actions/collection-progress";
import type { SetProgressQueryInput, MissingCardsQueryInput } from "@/lib/validations/collection-progress";

export function useSetProgressQuery(query: SetProgressQueryInput) {
  return useQuery({
    queryKey: ["collection-progress", query],
    queryFn: () => getSetProgressListAction(query),
    placeholderData: keepPreviousData,
  });
}

export function useMissingCardsQuery(query: MissingCardsQueryInput) {
  return useQuery({
    queryKey: ["collection-progress-missing", query],
    queryFn: () => getMissingCardsAction(query),
    placeholderData: keepPreviousData,
  });
}
