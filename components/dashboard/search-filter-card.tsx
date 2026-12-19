"use client";

import type { RefObject } from "react";
import { Card } from "@/components/ui/card";
import { SearchInput } from "@/components/ui/search-input";
import { FilterChips } from "@/components/dashboard/filter-chips";
import type { CategoryFilter } from "@/components/arsip-types";

export function SearchFilterCard({
  inputRef,
  query,
  onQueryChange,
  onClearQuery,
  category,
  onSelectCategory,
  onReset,
}: {
  inputRef?: RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (value: string) => void;
  onClearQuery: () => void;
  category: CategoryFilter;
  onSelectCategory: (value: CategoryFilter) => void;
  onReset: () => void;
}) {
  return (
    <Card className="p-5 sm:p-6">
      <SearchInput
        inputRef={inputRef}
        value={query}
        onChange={onQueryChange}
        onClear={onClearQuery}
        placeholder="Cari nama, NIP, atau No. Bendel..."
      />
      <FilterChips
        activeCategory={category}
        onSelectCategory={onSelectCategory}
        onReset={onReset}
      />
    </Card>
  );
}
