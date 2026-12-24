"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown, Search } from "lucide-react";
import {
  formatBendel,
  formatNumber,
  type ArchiveItem,
  type RecordSearch,
} from "@/components/arsip-types";

const PAGE_SIZE = 50;
const SEARCH_DEBOUNCE_MS = 300;

function optionLabel(record: ArchiveItem): string {
  return `${record.nama || "Nama belum tersedia"} — ${formatBendel(record.noBendel)}`;
}

export default function RecordCombobox({
  inputId,
  selected,
  onSelect,
  onSearch,
  searchType = "bendel",
}: {
  inputId: string;
  selected: ArchiveItem | null;
  onSelect: (record: ArchiveItem) => void;
  onSearch: RecordSearch;
  searchType?: "bendel" | "nama" | "nip";
}) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [suggestions, setSuggestions] = useState<ArchiveItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [searching, setSearching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchError, setSearchError] = useState("");
  const requestController = useRef<AbortController | null>(null);
  const listId = `${inputId}-suggestions`;
  const selectedLabel = selected ? optionLabel(selected) : "";

  function cancelActiveRequest() {
    requestController.current?.abort();
    requestController.current = null;
  }

  useEffect(() => {
    if (!editing) {
      return;
    }

    const controller = new AbortController();
    requestController.current?.abort();
    requestController.current = controller;

    const timer = window.setTimeout(() => {
      const fieldFilters =
        searchType === "nama"
          ? { nama: query }
          : searchType === "nip"
            ? { nip: query }
            : { noBendel: query };
      void onSearch(
        "",
        "ALL",
        1,
        PAGE_SIZE,
        controller.signal,
        "ALL",
        fieldFilters,
      )
        .then((result) => {
          if (!controller.signal.aborted) {
            setSuggestions(result.records);
            setPage(1);
            setTotalPages(result.totalPages);
            setTotalFiltered(result.totalFiltered);
          }
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          console.error("Gagal mencari pegawai untuk label.", error);
          setSuggestions([]);
          setTotalFiltered(0);
          setSearchError(
            error instanceof Error ? error.message : "Pencarian gagal.",
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setSearching(false);
            if (requestController.current === controller) {
              requestController.current = null;
            }
          }
        });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
      requestController.current?.abort();
      requestController.current = null;
    };
  }, [editing, onSearch, query, searchType]);

  async function loadMore() {
    const nextPage = page + 1;
    if (loadingMore || searching || nextPage > totalPages) return;

    const controller = new AbortController();
    requestController.current?.abort();
    requestController.current = controller;
    setLoadingMore(true);
    setSearchError("");
    try {
      const fieldFilters =
        searchType === "nama"
          ? { nama: query }
          : searchType === "nip"
            ? { nip: query }
            : { noBendel: query };
      const result = await onSearch(
        "",
        "ALL",
        nextPage,
        PAGE_SIZE,
        controller.signal,
        "ALL",
        fieldFilters,
      );
      if (controller.signal.aborted) return;
      setSuggestions((current) => [...current, ...result.records]);
      setPage(nextPage);
      setTotalPages(result.totalPages);
      setTotalFiltered(result.totalFiltered);
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error("Gagal memuat halaman pegawai berikutnya.", error);
      setSearchError(
        error instanceof Error
          ? error.message
          : "Gagal memuat data pegawai berikutnya.",
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoadingMore(false);
        if (requestController.current === controller) {
          requestController.current = null;
        }
      }
    }
  }

  function chooseRecord(record: ArchiveItem) {
    cancelActiveRequest();
    setQuery(optionLabel(record));
    setEditing(false);
    setOpen(false);
    setActiveIndex(-1);
    setSearching(false);
    setLoadingMore(false);
    onSelect(record);
  }

  function resetSearchState() {
    setSuggestions([]);
    setPage(1);
    setTotalPages(0);
    setTotalFiltered(0);
    setSearching(true);
    setLoadingMore(false);
    setSearchError("");
    setActiveIndex(-1);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      cancelActiveRequest();
      setOpen(false);
      setActiveIndex(-1);
      setEditing(false);
      setSearching(false);
      setLoadingMore(false);
      setQuery(selectedLabel);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      if (suggestions.length > 0) {
        setActiveIndex((current) =>
          Math.min(current + 1, suggestions.length - 1),
        );
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (suggestions.length > 0) {
        setActiveIndex((current) => Math.max(current - 1, 0));
      }
    } else if (
      event.key === "Enter" &&
      open &&
      activeIndex >= 0 &&
      suggestions[activeIndex]
    ) {
      event.preventDefault();
      chooseRecord(suggestions[activeIndex]);
    }
  }

  return (
    <div className="relative">
      {editing ? (
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7A90]" />
      ) : null}
      <input
        id={inputId}
        type="text"
        role="combobox"
        value={editing ? query : selectedLabel}
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={
          open && activeIndex >= 0
            ? `${inputId}-option-${suggestions[activeIndex]?.noBendel}`
            : undefined
        }
        placeholder="Ketik nama, NIP, atau No. Bendel..."
        onFocus={() => {
          setQuery("");
          setEditing(true);
          setOpen(true);
          resetSearchState();
        }}
        onBlur={() => {
          cancelActiveRequest();
          setOpen(false);
          setActiveIndex(-1);
          setEditing(false);
          setSearching(false);
          setLoadingMore(false);
          setQuery(selectedLabel);
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setEditing(true);
          setOpen(true);
          resetSearchState();
        }}
        onKeyDown={handleKeyDown}
        className={`h-11 w-full rounded-xl border border-[#E5EAF2] bg-white pr-10 text-sm font-medium text-[#0B2447] outline-none transition duration-150 placeholder:font-normal placeholder:text-[#6B7A90]/80 focus:border-[#1D5FE0] focus:ring-4 focus:ring-[#1D5FE0]/10 disabled:bg-[#F5F7FB] ${
          editing ? "pl-10" : "pl-4"
        }`}
      />
      <ChevronDown
        aria-hidden="true"
        className={`pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7A90] transition-transform duration-150 ${
          open ? "rotate-180" : ""
        }`}
      />

      {open && (
        <div className="absolute z-30 mt-1.5 max-h-80 w-full overflow-y-auto rounded-2xl border border-[#E5EAF2] bg-white p-1.5 shadow-[0_14px_34px_rgba(11,36,71,0.14)]">
          <ul id={listId} role="listbox">
            {suggestions.map((record, index) => {
              const isSelected = selected?.noBendel === record.noBendel;
              const isActive = activeIndex === index;
              return (
                <li
                  key={`option-${index}-${record.id}-${record.noBendel}`}
                  role="presentation"
                >
                  <button
                    type="button"
                    id={`${inputId}-option-${record.noBendel}`}
                    role="option"
                    aria-selected={isSelected}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => chooseRecord(record)}
                    className={`w-full rounded-xl px-3.5 py-2.5 text-left transition duration-150 ${
                      isActive || isSelected
                        ? "bg-[#EEF4FF] text-[#0B2447]"
                        : "text-[#0B2447] hover:bg-[#F5F7FB]"
                    }`}
                  >
                    <span className="block truncate text-sm font-semibold">
                      {record.nama || "Nama belum tersedia"} &mdash;{" "}
                      {formatBendel(record.noBendel)}
                    </span>
                    <span className="mt-0.5 block truncate font-identity text-xs text-[#6B7A90]">
                      NIP {record.nip || "-"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <p
            role="status"
            aria-live="polite"
            className={`px-3.5 py-2 text-xs ${
              searchError ? "text-red-600" : "text-[#6B7A90]"
            }`}
          >
            {searching
              ? "Mencari pegawai..."
              : searchError ||
                (totalFiltered === 0
                  ? "Data pegawai tidak ditemukan."
                  : `${formatNumber(totalFiltered)} hasil ditemukan.`)}
          </p>

          {totalFiltered > 0 && page < totalPages && (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => void loadMore()}
              disabled={searching || loadingMore}
              className="w-full rounded-xl border-t border-[#E5EAF2] px-3.5 py-2.5 text-sm font-semibold text-[#0B2545] transition hover:bg-[#F5F7FB] disabled:cursor-wait disabled:opacity-60"
            >
              {loadingMore
                ? "Memuat..."
                : `Muat lebih banyak (${formatNumber(
                    Math.max(totalFiltered - suggestions.length, 0),
                  )} tersisa)`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
