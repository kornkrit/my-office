"use client";

import { COMPANIES } from "@/lib/agents";

export const ALL_COMPANIES = "__all__";

interface CompanyFilterPillsProps {
  active: string;
  onSelect: (id: string) => void;
  /** Show an "All companies" pill (value = ALL_COMPANIES) before the companies. */
  includeAll?: boolean;
  /** Hide the executive "office" company. */
  excludeOffice?: boolean;
}

export function CompanyFilterPills({
  active,
  onSelect,
  includeAll = false,
  excludeOffice = false,
}: CompanyFilterPillsProps) {
  const companies = excludeOffice ? COMPANIES.filter((c) => c.id !== "office") : COMPANIES;

  return (
    <div className="flex flex-wrap gap-2">
      {includeAll && (
        <button
          onClick={() => onSelect(ALL_COMPANIES)}
          className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
            active === ALL_COMPANIES
              ? "bg-white text-gray-900"
              : "bg-gray-800 text-gray-400 hover:text-gray-200"
          }`}
        >
          All companies
        </button>
      )}
      {companies.map((c) => {
        const isActive = active === c.id;
        return (
          <button
            key={c.id}
            onClick={() => onSelect(c.id)}
            className="px-3 py-1 rounded-full text-xs font-medium transition-all border"
            style={
              isActive
                ? { background: c.color + "30", color: c.color, borderColor: c.color + "60" }
                : { background: c.color + "10", color: c.color + "bb", borderColor: c.color + "25" }
            }
          >
            {c.name}
          </button>
        );
      })}
    </div>
  );
}
