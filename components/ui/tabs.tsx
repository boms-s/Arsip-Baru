"use client";

import type { ReactNode } from "react";

export interface TabOption<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
}

export function Tabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  idPrefix,
  className = "",
}: {
  tabs: TabOption<T>[];
  activeTab: T;
  onChange: (id: T) => void;
  idPrefix?: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`flex flex-wrap items-center gap-2 border-b border-[#E5EAF2] ${className}`}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeTab;
        const tabId = idPrefix ? `${idPrefix}-tab-${tab.id}` : undefined;
        const panelId = idPrefix ? `${idPrefix}-panel-${tab.id}` : undefined;
        return (
          <button
            key={tab.id}
            id={tabId}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={panelId}
            onClick={() => onChange(tab.id)}
            className={`relative -mb-px inline-flex min-h-[46px] items-center gap-2 border-b-[3px] px-4 py-2.5 text-[15px] font-semibold transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5FE0] ${
              active
                ? "border-[#0B2447] text-[#0B2447]"
                : "border-transparent text-[#6B7A90] hover:text-[#0B2447]"
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
