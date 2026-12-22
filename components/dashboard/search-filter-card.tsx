"use client";

import type { ReactNode, RefObject } from "react";
import { Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SearchInput } from "@/components/ui/search-input";
import { FilterChips } from "@/components/dashboard/filter-chips";
import type {
  CategoryFilter,
  StatusFilter,
} from "@/components/arsip-types";

export function SearchFilterCard({
  inputRef,
  query,
  onQueryChange,
  onClearQuery,
  category,
  status = "ALL",
  onSelectCategory,
  onSelectStatus,
  onClearStatus,
  onReset,
  hasActiveFilters,
  ribbonTitle,
  ribbonActions,
}: {
  inputRef?: RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (value: string) => void;
  onClearQuery: () => void;
  category: CategoryFilter;
  status?: StatusFilter;
  onSelectCategory: (value: CategoryFilter) => void;
  onSelectStatus?: (
    value: Exclude<StatusFilter, "ALL" | "lengkap">,
  ) => void;
  onClearStatus?: () => void;
  onReset: () => void;
  hasActiveFilters: boolean;
  ribbonTitle?: string;
  ribbonActions?: ReactNode;
}) {
  return (
    <Card className="overflow-hidden">
      {ribbonTitle ? (
        <div className="flex items-center justify-between gap-4 border-b border-[#DCE6F5] bg-gradient-to-r from-[#F0F6FF] to-white pr-4">
          <div className="inline-flex items-center gap-2.5 rounded-br-2xl bg-gradient-to-r from-[#082356] via-[#0F3D8F] to-[#1D63ED] px-5 py-3 text-sm font-bold text-white shadow-xs">
            <Search className="h-4 w-4 text-[#FCE596]" />
            <span>{ribbonTitle}</span>
          </div>
          {ribbonActions ? (
            <div className="flex items-center gap-2 py-2">{ribbonActions}</div>
          ) : null}
        </div>
      ) : null}
      <div className="p-5">
        <SearchInput
          inputRef={inputRef}
          value={query}
          onChange={onQueryChange}
          onClear={onClearQuery}
          placeholder="Cari nama, NIP, atau No. Bendel..."
        />
        <FilterChips
          activeCategory={category}
          activeStatus={status}
          onSelectCategory={onSelectCategory}
          onSelectStatus={onSelectStatus}
          onClearStatus={onClearStatus}
          onReset={onReset}
          hasActiveFilters={hasActiveFilters}
        />
      </div>
    </Card>
  );
}
