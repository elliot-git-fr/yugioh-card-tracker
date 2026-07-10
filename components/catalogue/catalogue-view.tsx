"use client";

import { useCallback, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCatalogueQuery } from "@/hooks/use-catalogue";
import { useAddCardMutation } from "@/hooks/use-collection";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { scrollToTop } from "@/lib/scroll-to-top";
import { CatalogueToolbar } from "./toolbar";
import { CatalogueGrid } from "./catalogue-grid";
import { CatalogueListView } from "./catalogue-list";
import type { CatalogueFilters } from "./filter-controls";
import type { CatalogueQuery } from "@/lib/validations/catalogue";

const PAGE_SIZE = 24;
const DEFAULT_FILTERS: CatalogueFilters = { owned: "all" };

function parseFiltersFromParams(params: URLSearchParams): {
  search: string;
  filters: CatalogueFilters;
  sortBy: CatalogueQuery["sortBy"];
  sortDir: CatalogueQuery["sortDir"];
  view: "grid" | "list";
  page: number;
} {
  const num = (key: string) => {
    const v = params.get(key);
    return v ? Number(v) : undefined;
  };
  return {
    search: params.get("search") ?? "",
    filters: {
      type: params.get("type") ?? undefined,
      frameType: params.get("frameType") ?? undefined,
      attribute: params.get("attribute") ?? undefined,
      race: params.get("race") ?? undefined,
      archetype: params.get("archetype") ?? undefined,
      level: num("level"),
      atkMin: num("atkMin"),
      atkMax: num("atkMax"),
      defMin: num("defMin"),
      defMax: num("defMax"),
      setName: params.get("setName") ?? undefined,
      rarity: params.get("rarity") ?? undefined,
      owned: (params.get("owned") as CatalogueFilters["owned"]) ?? "all",
    },
    sortBy: (params.get("sortBy") as CatalogueQuery["sortBy"]) ?? "name",
    sortDir: (params.get("sortDir") as CatalogueQuery["sortDir"]) ?? "asc",
    view: (params.get("view") as "grid" | "list") ?? "grid",
    page: num("page") ?? 1,
  };
}

export function CatalogueView({ defaultLanguage }: { defaultLanguage: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations("catalogue");
  const addCard = useAddCardMutation();

  const initial = useMemo(() => parseFiltersFromParams(searchParams), [searchParams]);
  const [search, setSearch] = useState(initial.search);
  const [filters, setFilters] = useState<CatalogueFilters>(initial.filters);
  const [sortBy, setSortBy] = useState(initial.sortBy);
  const [sortDir, setSortDir] = useState(initial.sortDir);
  const [view, setView] = useState(initial.view);
  const [page, setPage] = useState(initial.page);
  const debouncedSearch = useDebouncedValue(search);

  const syncUrl = useCallback(
    (next: {
      search: string;
      filters: CatalogueFilters;
      sortBy: CatalogueQuery["sortBy"];
      sortDir: CatalogueQuery["sortDir"];
      view: "grid" | "list";
      page: number;
    }) => {
      const params = new URLSearchParams();
      if (next.search) params.set("search", next.search);
      Object.entries(next.filters).forEach(([key, value]) => {
        if (value !== undefined && value !== "all" && value !== "") params.set(key, String(value));
      });
      if (next.sortBy !== "name") params.set("sortBy", next.sortBy);
      if (next.sortDir !== "asc") params.set("sortDir", next.sortDir);
      if (next.view !== "grid") params.set("view", next.view);
      if (next.page !== 1) params.set("page", String(next.page));
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  const query: CatalogueQuery = {
    search: debouncedSearch || undefined,
    ...filters,
    sortBy,
    sortDir,
    view,
    page,
    pageSize: PAGE_SIZE,
  };

  const { data, isLoading, isPlaceholderData } = useCatalogueQuery(query);
  const pageCount = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));
  const hasActiveFilters = Object.entries(filters).some(([k, v]) => k !== "owned" && v !== undefined) || filters.owned !== "all";

  function update(partial: Partial<typeof initial>) {
    const nextSearch = partial.search ?? search;
    const nextFilters = partial.filters ?? filters;
    const nextSortBy = partial.sortBy ?? sortBy;
    const nextSortDir = partial.sortDir ?? sortDir;
    const nextView = partial.view ?? view;
    const nextPage = partial.page ?? page;

    if (partial.search !== undefined) setSearch(partial.search);
    if (partial.filters !== undefined) setFilters(partial.filters);
    if (partial.sortBy !== undefined) setSortBy(partial.sortBy);
    if (partial.sortDir !== undefined) setSortDir(partial.sortDir);
    if (partial.view !== undefined) setView(partial.view);
    setPage(nextPage);

    syncUrl({
      search: nextSearch,
      filters: nextFilters,
      sortBy: nextSortBy,
      sortDir: nextSortDir,
      view: nextView,
      page: nextPage,
    });
  }

  return (
    <div className="space-y-4">
      <CatalogueToolbar
        search={search}
        onSearchChange={(v) => update({ search: v, page: 1 })}
        filters={filters}
        onFiltersChange={(f) => update({ filters: f, page: 1 })}
        sortBy={sortBy}
        sortDir={sortDir}
        onSortChange={(sb, sd) => update({ sortBy: sb, sortDir: sd })}
        view={view}
        onViewChange={(v) => update({ view: v })}
        onReset={() => update({ filters: DEFAULT_FILTERS, page: 1 })}
        hasActiveFilters={hasActiveFilters}
        resultCount={data?.total ?? 0}
      />

      <div className={isPlaceholderData ? "opacity-60 transition-opacity" : undefined}>
        {view === "grid" ? (
          <CatalogueGrid
            cards={data?.rows ?? []}
            isLoading={isLoading}
            onQuickAdd={(cardId) =>
              addCard.mutate({ cardId, cardPrintId: null, quantity: 1, condition: "near_mint", language: defaultLanguage })
            }
          />
        ) : (
          <CatalogueListView
            cards={data?.rows ?? []}
            isLoading={isLoading}
            onQuickAdd={(cardId) =>
              addCard.mutate({ cardId, cardPrintId: null, quantity: 1, condition: "near_mint", language: defaultLanguage })
            }
          />
        )}
      </div>

      {data && data.total > 0 ? (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{t("table.pageInfo", { page, pageCount, total: data.total })}</span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon-sm"
              disabled={page <= 1}
              onClick={() => {
                update({ page: page - 1 });
                scrollToTop();
              }}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              disabled={page >= pageCount}
              onClick={() => {
                update({ page: page + 1 });
                scrollToTop();
              }}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
