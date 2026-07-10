"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  addCardToCollectionAction,
  deleteEntryAction,
  getCollectionAction,
  getCollectionFilterOptionsAction,
  updateEntryAction,
  updateQuantityAction,
} from "@/lib/actions/collection";
import type { CollectionQuery } from "@/lib/validations/collection";

export function useCollectionQuery(query: CollectionQuery) {
  return useQuery({
    queryKey: ["collection", query],
    queryFn: () => getCollectionAction(query),
    placeholderData: keepPreviousData,
  });
}

export function useCollectionFilterOptions() {
  return useQuery({
    queryKey: ["collection-filter-options"],
    queryFn: () => getCollectionFilterOptionsAction(),
    staleTime: 60_000,
  });
}

function useInvalidateCollection() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["collection"] });
    queryClient.invalidateQueries({ queryKey: ["collection-filter-options"] });
  };
}

export function useAddCardMutation() {
  const t = useTranslations("collection.addDialog");
  const invalidate = useInvalidateCollection();
  return useMutation({
    mutationFn: addCardToCollectionAction,
    onSuccess: () => {
      invalidate();
      toast.success(t("success"));
    },
    onError: () => toast.error(t("error")),
  });
}

export function useUpdateQuantityMutation() {
  const t = useTranslations("collection");
  const invalidate = useInvalidateCollection();
  return useMutation({
    mutationFn: updateQuantityAction,
    onSuccess: invalidate,
    onError: () => toast.error(t("updateQuantityError")),
  });
}

export function useUpdateEntryMutation() {
  const t = useTranslations("collection.editDialog");
  const invalidate = useInvalidateCollection();
  return useMutation({
    mutationFn: updateEntryAction,
    onSuccess: () => {
      invalidate();
      toast.success(t("success"));
    },
    onError: () => toast.error(t("error")),
  });
}

export function useDeleteEntryMutation() {
  const t = useTranslations("collection.deleteEntry");
  const invalidate = useInvalidateCollection();
  return useMutation({
    mutationFn: deleteEntryAction,
    onSuccess: () => {
      invalidate();
      toast.success(t("success"));
    },
    onError: () => toast.error(t("error")),
  });
}
