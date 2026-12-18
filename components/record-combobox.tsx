"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { formatBendel, type ArchiveItem } from "@/components/arsip-types";

const MAX_SUGGESTIONS = 15;
const SEARCH_DEBOUNCE_MS = 140;

function optionLabel(record: ArchiveItem): string {
  return `${record.nama || "Nama belum tersedia"} — ${formatBendel(record.noBendel)}`;
}

export default function RecordCombobox({
  inputId,
  records,
  selected,
  onSelect,
}: {
  inputId: string;
  records: ArchiveItem[];
  selected: ArchiveItem | null;
  onSelect: (record: ArchiveItem) => void;
}) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const listId = `${inputId}-suggestions`;
  const selectedLabel = selected ? optionLabel(selected) : "";

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedQuery(query),
      SEARCH_DEBOUNCE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [query]);

  const suggestions = useMemo(() => {
    const needle = debouncedQuery.trim().toLocaleLowerCase("id-ID");
    const matches = needle
      ? records.filter((record) =>
          [
            record.nama,
            record.nip,
            String(record.noBendel),
            formatBendel(record.noBendel),
          ]
            .join(" ")
            .toLocaleLowerCase("id-ID")
            .includes(needle),
        )
      : records;
    return matches.slice(0, MAX_SUGGESTIONS);
  }, [debouncedQuery, records]);

  function chooseRecord(record: ArchiveItem) {
    setQuery(optionLabel(record));
    setEditing(false);
    setOpen(false);
    setActiveIndex(-1);
    onSelect(record);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
      setEditing(false);
      setQuery(selectedLabel);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) =>
        Math.min(current + 1, suggestions.length - 1),
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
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
    <div className="relative mt-2">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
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
            ? `${inputId}-option-${suggestions[activeIndex]?.noBendel}`
            : undefined
        }
        placeholder={
          records.length === 0
            ? "Belum ada data arsip"
            : "Cari nama, NIP, atau No. Bendel..."
        }
        onFocus={(event) => {
          setQuery(selectedLabel);
          setEditing(true);
          setOpen(true);
          event.currentTarget.select();
        }}
        onBlur={() => {
          setOpen(false);
          setActiveIndex(-1);
          setEditing(false);
          setQuery(selectedLabel);
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setEditing(true);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={handleKeyDown}
        className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm font-normal outline-none transition focus:border-[#C8A24A] focus:ring-4 focus:ring-[#C8A24A]/15 disabled:bg-slate-50"
      />
      {open && records.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-80 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
        >
          {suggestions.length > 0 ? (
            suggestions.map((record, index) => {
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
                    className={`w-full rounded-lg px-3 py-2 text-left transition ${
                      isActive || isSelected
                        ? "bg-blue-50 text-[#0B2545]"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span className="block truncate text-sm font-semibold">
                      {record.nama || "Nama belum tersedia"}
                    </span>
                    <span className="mt-0.5 block truncate font-identity text-xs text-slate-500">
                      NIP {record.nip || "-"} · {formatBendel(record.noBendel)}
                    </span>
                  </button>
                </li>
              );
            })
          ) : (
            <li className="px-3 py-3 text-sm text-slate-500">
              Tidak ada pegawai yang cocok.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
