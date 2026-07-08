"use client";

import Link from "next/link";
import { Job } from "@/types";
import { AgentThinkingAnalysis } from "@/lib/agentThinking";
import { COMPANIES } from "@/lib/agents";
import { TrendingUp, AlertCircle } from "lucide-react";

export interface JobAnalysis {
  job: Job;
  analysis: AgentThinkingAnalysis | null;
  loading: boolean;
  error: string | null;
}

export function AnalysisCard({ item }: { item: JobAnalysis }) {
  if (item.loading) {
    return (
      <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6 animate-pulse">
        <div className="h-6 bg-gray-700 rounded w-1/3"></div>
      </div>
    );
  }

  if (!item.analysis) return null;

  const company = COMPANIES.find((c) => c.id === item.job.companyId);
  const hasIssues = item.analysis.promptGaps.length > 0;

  return (
    <div
      className={`border rounded-lg p-6 transition-colors ${
        hasIssues ? "bg-yellow-900/20 border-yellow-700/50" : "bg-green-900/20 border-green-700/50"
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-lg font-semibold text-white">{item.job.title}</h3>
            {hasIssues && <AlertCircle size={20} className="text-yellow-400" />}
          </div>
          <p className="text-sm text-gray-400">
            <span className="font-medium">{item.job.agentRole}</span>
            {company && <span className="ml-2">@ {company.name}</span>}
          </p>
        </div>
        <Link
          href={`/?job=${item.job.id}`}
          className="px-3 py-1 bg-blue-900/30 hover:bg-blue-900/50 text-blue-300 text-sm rounded transition-colors"
        >
          View Job
        </Link>
      </div>

      {/* Thinking Steps Summary */}
      <div className="mb-4 pb-4 border-b border-gray-700">
        <div className="text-sm font-medium text-gray-300 mb-2">
          Reasoning Steps ({item.analysis.steps.length})
        </div>
        <div className="flex flex-wrap gap-2">
          {item.analysis.steps.map((step, i) => (
            <span
              key={i}
              className="px-2 py-1 bg-gray-800/50 text-gray-300 text-xs rounded border border-gray-700"
            >
              {step.phase}
            </span>
          ))}
        </div>
      </div>

      {/* Strengths & Gaps */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {item.analysis.promptStrengths.length > 0 && (
          <div>
            <div className="text-sm font-medium text-green-300 mb-2">✓ Strengths</div>
            <ul className="space-y-1">
              {item.analysis.promptStrengths.map((s, i) => (
                <li key={i} className="text-sm text-green-400/80">
                  • {s}
                </li>
              ))}
            </ul>
          </div>
        )}

        {item.analysis.promptGaps.length > 0 && (
          <div>
            <div className="text-sm font-medium text-yellow-300 mb-2">⚠️ Gaps</div>
            <ul className="space-y-1">
              {item.analysis.promptGaps.map((g, i) => (
                <li key={i} className="text-sm text-yellow-400/80">
                  • {g}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Suggested Improvements */}
      {item.analysis.suggestedImprovements.length > 0 && (
        <div className="pt-4 border-t border-gray-700">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={16} className="text-purple-400" />
            <span className="text-sm font-medium text-purple-300">Suggested Improvements</span>
          </div>
          <ul className="space-y-1">
            {item.analysis.suggestedImprovements.map((imp, i) => (
              <li key={i} className="text-sm text-purple-400/80">
                • {imp}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
