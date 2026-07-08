"use client";

import { useEffect, useState } from "react";
import { AgentThinkingAnalysis } from "@/lib/agentThinking";

interface AgentThinkingViewerProps {
  jobId: string;
}

export function AgentThinkingViewer({ jobId }: AgentThinkingViewerProps) {
  const [analysis, setAnalysis] = useState<AgentThinkingAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedStep, setExpandedStep] = useState<number | null>(null);

  useEffect(() => {
    const fetchThinking = async () => {
      try {
        const response = await fetch(`/api/jobs/${jobId}/thinking`);
        if (!response.ok) throw new Error("Failed to load thinking analysis");
        const data = await response.json();
        setAnalysis(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };

    fetchThinking();
  }, [jobId]);

  if (loading) {
    return <div className="p-4 text-gray-400">Loading thinking analysis...</div>;
  }

  if (error) {
    return <div className="p-4 text-red-400">Error: {error}</div>;
  }

  if (!analysis) {
    return <div className="p-4 text-gray-400">No analysis available</div>;
  }

  return (
    <div className="space-y-6 p-4 bg-gray-900 rounded-lg border border-gray-800">
      {/* Reasoning Steps Table */}
      <div>
        <h3 className="text-lg font-semibold text-gray-100 mb-3">Reasoning Steps</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-700 bg-gray-800">
                <th className="px-4 py-2 text-left text-gray-300 font-medium">Phase</th>
                <th className="px-4 py-2 text-left text-gray-300 font-medium">Summary</th>
                <th className="px-4 py-2 text-center text-gray-300 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {analysis.steps.map((step, i) => (
                <tr key={i} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="px-4 py-3 text-gray-300 font-medium whitespace-nowrap">
                    Step {i + 1}
                  </td>
                  <td className="px-4 py-3 text-gray-400">{step.phase}</td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => setExpandedStep(expandedStep === i ? null : i)}
                      className="px-2 py-1 text-xs bg-blue-900/30 hover:bg-blue-900/50 text-blue-300 rounded"
                    >
                      {expandedStep === i ? "Hide" : "View"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {expandedStep !== null && (
          <div className="mt-4 p-3 bg-gray-800 rounded border border-gray-700">
            <p className="text-xs text-gray-400 mb-2">
              <strong>Step {expandedStep + 1}: {analysis.steps[expandedStep].phase}</strong>
            </p>
            <p className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">
              {analysis.steps[expandedStep].details}
            </p>
          </div>
        )}
      </div>

      {/* Key Insights */}
      {analysis.keyInsights.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-100 mb-3">Key Insights</h3>
          <div className="space-y-2">
            {analysis.keyInsights.map((insight, i) => (
              <div key={i} className="p-3 bg-blue-900/20 rounded border border-blue-900/40">
                <p className="text-sm text-blue-300">💡 {insight}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Prompt Alignment */}
      <div>
        <h3 className="text-lg font-semibold text-gray-100 mb-3">Prompt Alignment</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Strengths */}
          {analysis.promptStrengths.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-green-300 mb-2">✓ Strengths</h4>
              <ul className="space-y-1">
                {analysis.promptStrengths.map((strength, i) => (
                  <li key={i} className="text-sm text-green-400/80">{strength}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Gaps */}
          {analysis.promptGaps.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-yellow-300 mb-2">⚠️ Gaps</h4>
              <ul className="space-y-1">
                {analysis.promptGaps.map((gap, i) => (
                  <li key={i} className="text-sm text-yellow-400/80">{gap}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Suggested Improvements */}
      {analysis.suggestedImprovements.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-100 mb-3">💡 Suggested Prompt Improvements</h3>
          <div className="space-y-2">
            {analysis.suggestedImprovements.map((suggestion, i) => (
              <div key={i} className="p-3 bg-purple-900/20 rounded border border-purple-900/40">
                <p className="text-sm text-purple-300">{suggestion}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
