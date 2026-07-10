"use client";

import { useCallback, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMissingCardsQuery } from "@/hooks/use-collection-progress";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { scrollToTop } from "@/lib/scroll-to-top";
import { MissingCardsGrid } from "./missing-cards-grid";
import type { MissingCardsQueryInput } from "@/lib/validations/collection-progress";

const PAGE_SIZE = 24;

function parseParams(params: URLSearchParams) {
  return {
    search: params.get("search") ?? "",
    sortDir: (params.get("sortDir") as MissingCardsQueryInput["sortDir"]) ?? "asc",
    page: Number(params.get("page") ?? "1"),
  };
}

export function MissingCardsView({ setName }: { setName: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations("collectionProgress.setDetail");

  const initial = useMemo(() => parseParams(searchParams), [searchParams]);
  const [search, setSearch] = useState(initial.search);
  const [sortDir, setSortDir] = useState(initial.sortDir);
  const [page, setPage] = useState(initial.page);
  const debouncedSearch = useDebouncedValue(search);

  const syncUrl = useCallback(
    (next: { search: string; sortDir: MissingCardsQueryInput["sortDir"]; page: number }) => {
      const params = new URLSearchParams();
      if (next.search) params.set("search", next.search);
      if (next.sortDir !== "asc") params.set("sortDir", next.sortDir);
      if (next.page !== 1) params.set("page", String(next.page));
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  const query: MissingCardsQueryInput = {
    setName,
    search: debouncedSearch || undefined,
    sortDir,
    page,
    pageSize: PAGE_SIZE,
  };

  const { data, isLoading, isPlaceholderData } = useMissingCardsQuery(query);
  const pageCount = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));

  function update(partial: Partial<{ search: string; sortDir: MissingCardsQueryInput["sortDir"]; page: number }>) {
    const nextSearch = partial.search ?? search;
    const nextSortDir = partial.sortDir ?? sortDir;
    const nextPage = partial.page ?? page;

    if (partial.search !== undefined) setSearch(partial.search);
    if (partial.sortDir !== undefined) setSortDir(partial.sortDir);
    setPage(nextPage);

    syncUrl({ search: nextSearch, sortDir: nextSortDir, page: nextPage });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t("searchPlaceholder")}
            value={search}
            onChange={(e) => update({ search: e.target.value, page: 1 })}
            className="pl-8"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => update({ sortDir: sortDir === "asc" ? "desc" : "asc", page: 1 })}
        >
          {sortDir === "asc" ? "A → Z" : "Z → A"}
        </Button>
      </div>

      <div className={isPlaceholderData ? "opacity-60 transition-opacity" : undefined}>
        <MissingCardsGrid cards={data?.rows ?? []} isLoading={isLoading} />
      </div>

      {data && data.total > 0 ? (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{t("pageInfo", { page, pageCount, total: data.total })}</span>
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
