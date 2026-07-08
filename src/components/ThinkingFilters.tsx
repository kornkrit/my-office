"use client";

import { COMPANIES } from "@/lib/agents";

export interface ThinkingFilter {
  company?: string;
  agent?: string;
  hasGaps?: boolean;
}

interface ThinkingFiltersProps {
  filter: ThinkingFilter;
  onChange: (filter: ThinkingFilter) => void;
  agentOptions: string[];
}

export function ThinkingFilters({ filter, onChange, agentOptions }: ThinkingFiltersProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
      <select
        value={filter.company || ""}
        onChange={(e) => onChange({ ...filter, company: e.target.value || undefined })}
        className="px-4 py-2 bg-gray-800 text-gray-200 rounded-lg border border-gray-700 focus:border-blue-500 focus:outline-none"
      >
        <option value="">All Companies</option>
        {COMPANIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>

      <select
        value={filter.agent || ""}
        onChange={(e) => onChange({ ...filter, agent: e.target.value || undefined })}
        className="px-4 py-2 bg-gray-800 text-gray-200 rounded-lg border border-gray-700 focus:border-blue-500 focus:outline-none"
      >
        <option value="">All Agents</option>
        {agentOptions.map((agent) => (
          <option key={agent} value={agent}>
            {agent}
          </option>
        ))}
      </select>

      <label className="flex items-center gap-2 px-4 py-2 bg-gray-800 rounded-lg border border-gray-700 cursor-pointer hover:bg-gray-700">
        <input
          type="checkbox"
          checked={filter.hasGaps || false}
          onChange={(e) => onChange({ ...filter, hasGaps: e.target.checked || undefined })}
          className="rounded"
        />
        <span className="text-gray-200">Only show agents with gaps</span>
      </label>
    </div>
  );
}
