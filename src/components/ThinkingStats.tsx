"use client";

import { JobAnalysis } from "./AnalysisCard";

export function ThinkingStats({ analyses }: { analyses: JobAnalysis[] }) {
  const total = analyses.length;
  const withGaps = analyses.filter((a) => a.analysis?.promptGaps.length).length;
  const avgImprovements =
    total > 0
      ? Math.round(
          analyses.reduce((sum, a) => sum + (a.analysis?.suggestedImprovements.length || 0), 0) / total
        )
      : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
      <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
        <div className="text-gray-400 text-sm mb-1">Total Jobs Analyzed</div>
        <div className="text-2xl font-bold text-white">{total}</div>
      </div>
      <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
        <div className="text-gray-400 text-sm mb-1">Agents with Gaps</div>
        <div className="text-2xl font-bold text-yellow-400">{withGaps}</div>
      </div>
      <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
        <div className="text-gray-400 text-sm mb-1">Avg Improvements Suggested</div>
        <div className="text-2xl font-bold text-purple-400">{avgImprovements}</div>
      </div>
    </div>
  );
}
