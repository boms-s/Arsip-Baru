"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import {
  formatBendel,
  type ArchiveItem,
  type RecordSearch,
} from "@/components/arsip-types";

const MAX_SUGGESTIONS = 15;
const SEARCH_DEBOUNCE_MS = 300;

function optionLabel(record: ArchiveItem): string {
  return `${record.nama || "Nama belum tersedia"} — ${formatBendel(record.noBendel)}`;
}

export default function RecordCombobox({
  inputId,
  records,
  selected,
  onSelect,
  onSearch,
}: {
  inputId: string;
  records: ArchiveItem[];
  selected: ArchiveItem | null;
  onSelect: (record: ArchiveItem) => void;
  onSearch: RecordSearch;
}) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [suggestions, setSuggestions] = useState(
    records.slice(0, MAX_SUGGESTIONS),
  );
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const listId = `${inputId}-suggestions`;
  const selectedLabel = selected ? optionLabel(selected) : "";
  const displayedSuggestions = editing
    ? suggestions
    : records.slice(0, MAX_SUGGESTIONS);

  useEffect(() => {
    if (!editing) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setSearching(true);
      setSearchError("");
      void onSearch(query, "ALL", 1, MAX_SUGGESTIONS, controller.signal)
        .then((result) => {
          if (!controller.signal.aborted) {
            setSuggestions(result.records.slice(0, MAX_SUGGESTIONS));
          }
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          console.error("Gagal mencari pegawai untuk label.", error);
          setSuggestions([]);
          setSearchError(
            error instanceof Error ? error.message : "Pencarian gagal.",
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [editing, onSearch, query]);

  function chooseRecord(record: ArchiveItem) {
    setQuery(optionLabel(record));
    setEditing(false);
    setOpen(false);
    setActiveIndex(-1);
    setSearching(false);
    onSelect(record);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
      setEditing(false);
      setSearching(false);
      setQuery(selectedLabel);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) =>
        Math.min(current + 1, displayedSuggestions.length - 1),
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
    } else if (
      event.key === "Enter" &&
      open &&
      activeIndex >= 0 &&
      displayedSuggestions[activeIndex]
    ) {
      event.preventDefault();
      chooseRecord(displayedSuggestions[activeIndex]);
    }
  }

  return (
    <div className="relative mt-2">
      {editing ? (
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7A90]" />
      ) : null}
      <input
        id={inputId}
        type="text"
        role="combobox"
        value={editing ? query : selectedLabel}
        disabled={records.length === 0}
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={
          open && activeIndex >= 0
            ? `${inputId}-option-${displayedSuggestions[activeIndex]?.noBendel}`
            : undefined
        }
        placeholder={
          records.length === 0
            ? "Belum ada data arsip"
            : "Ketik nama, NIP, atau No. Bendel..."
        }
        onFocus={() => {
          setQuery("");
          setEditing(true);
          setOpen(true);
          setSearching(false);
          setSearchError("");
        }}
        onBlur={() => {
          setOpen(false);
          setActiveIndex(-1);
          setEditing(false);
          setSearching(false);
          setQuery(selectedLabel);
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setEditing(true);
          setOpen(true);
          setSearching(false);
          setSearchError("");
          setActiveIndex(-1);
        }}
        onKeyDown={handleKeyDown}
        className={`h-12 w-full rounded-xl border border-[#E5EAF2] bg-white pr-10 text-sm font-medium text-[#0B2447] outline-none transition duration-150 placeholder:font-normal placeholder:text-[#6B7A90]/80 focus:border-[#1D5FE0] focus:ring-4 focus:ring-[#1D5FE0]/10 disabled:bg-[#F5F7FB] ${
          editing ? "pl-10" : "pl-4"
        }`}
      />
      <ChevronDown
        aria-hidden="true"
        className={`pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7A90] transition-transform duration-150 ${
          open ? "rotate-180" : ""
        }`}
      />

      {open && records.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1.5 max-h-80 w-full overflow-y-auto rounded-2xl border border-[#E5EAF2] bg-white p-1.5 shadow-[0_14px_34px_rgba(11,36,71,0.14)]"
        >
          {searching && displayedSuggestions.length === 0 ? (
            <li className="px-3.5 py-3 text-sm text-[#6B7A90]">
              Mencari pegawai...
            </li>
          ) : displayedSuggestions.length > 0 ? (
            displayedSuggestions.map((record, index) => {
              const isSelected = selected?.noBendel === record.noBendel;
              const isActive = activeIndex === index;
              return (
                <li key={`${record.id}-${record.noBendel}`} role="presentation">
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
            })
          ) : (
            <li className="px-3.5 py-3 text-sm text-[#6B7A90]">
              {searchError || "Data tidak ditemukan."}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
