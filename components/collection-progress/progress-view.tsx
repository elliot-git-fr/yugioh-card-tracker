"use client";

import { useCallback, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSetProgressQuery } from "@/hooks/use-collection-progress";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { CollectionProgressToolbar } from "./toolbar";
import { CollectionProgressTable } from "./progress-table";
import type { SetProgressQueryInput } from "@/lib/validations/collection-progress";

const PAGE_SIZE = 20;

function parseParams(params: URLSearchParams) {
  return {
    search: params.get("search") ?? "",
    sortBy: (params.get("sortBy") as SetProgressQueryInput["sortBy"]) ?? "percent",
    sortDir: (params.get("sortDir") as SetProgressQueryInput["sortDir"]) ?? "desc",
    page: Number(params.get("page") ?? "1"),
  };
}

export function CollectionProgressView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initial = useMemo(() => parseParams(searchParams), [searchParams]);
  const [search, setSearch] = useState(initial.search);
  const [sortBy, setSortBy] = useState(initial.sortBy);
  const [sortDir, setSortDir] = useState(initial.sortDir);
  const [page, setPage] = useState(initial.page);
  const debouncedSearch = useDebouncedValue(search);

  const syncUrl = useCallback(
    (next: { search: string; sortBy: SetProgressQueryInput["sortBy"]; sortDir: SetProgressQueryInput["sortDir"]; page: number }) => {
      const params = new URLSearchParams();
      if (next.search) params.set("search", next.search);
      if (next.sortBy !== "percent") params.set("sortBy", next.sortBy);
      if (next.sortDir !== "desc") params.set("sortDir", next.sortDir);
      if (next.page !== 1) params.set("page", String(next.page));
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  const query: SetProgressQueryInput = {
    search: debouncedSearch || undefined,
    sortBy,
    sortDir,
    page,
    pageSize: PAGE_SIZE,
  };

  const { data, isLoading, isPlaceholderData } = useSetProgressQuery(query);

  function update(partial: Partial<typeof initial>) {
    const nextSearch = partial.search ?? search;
    const nextSortBy = partial.sortBy ?? sortBy;
    const nextSortDir = partial.sortDir ?? sortDir;
    const nextPage = partial.page ?? page;

    if (partial.search !== undefined) setSearch(partial.search);
    if (partial.sortBy !== undefined) setSortBy(partial.sortBy);
    if (partial.sortDir !== undefined) setSortDir(partial.sortDir);
    setPage(nextPage);

    syncUrl({ search: nextSearch, sortBy: nextSortBy, sortDir: nextSortDir, page: nextPage });
  }

  return (
    <div className="space-y-4">
      <CollectionProgressToolbar
        search={search}
        onSearchChange={(v) => update({ search: v, page: 1 })}
        sortBy={sortBy}
        sortDir={sortDir}
        onSortChange={(sb, sd) => update({ sortBy: sb, sortDir: sd, page: 1 })}
      />

      <div className={isPlaceholderData ? "opacity-60 transition-opacity" : undefined}>
        <CollectionProgressTable
          rows={data?.rows ?? []}
          isLoading={isLoading}
          page={page}
          pageSize={PAGE_SIZE}
          total={data?.total ?? 0}
          onPageChange={(p) => update({ page: p })}
        />
      </div>
    </div>
  );
}
