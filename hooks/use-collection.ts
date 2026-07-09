"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  addCardToCollectionAction,
  deleteEntryAction,
  getCollectionAction,
  getCollectionFilterOptionsAction,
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
  const invalidate = useInvalidateCollection();
  return useMutation({
    mutationFn: addCardToCollectionAction,
    onSuccess: () => {
      invalidate();
      toast.success("Carte ajoutée à la collection.");
    },
    onError: () => toast.error("Impossible d'ajouter la carte."),
  });
}

export function useUpdateQuantityMutation() {
  const invalidate = useInvalidateCollection();
  return useMutation({
    mutationFn: updateQuantityAction,
    onSuccess: invalidate,
    onError: () => toast.error("Impossible de mettre à jour la quantité."),
  });
}

export function useDeleteEntryMutation() {
  const invalidate = useInvalidateCollection();
  return useMutation({
    mutationFn: deleteEntryAction,
    onSuccess: () => {
      invalidate();
      toast.success("Carte supprimée.");
    },
    onError: () => toast.error("Impossible de supprimer la carte."),
  });
}
