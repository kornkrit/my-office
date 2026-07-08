"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Job } from "@/types";
import { AgentThinkingAnalysis } from "@/lib/agentThinking";
import { COMPANIES } from "@/lib/agents";
import { Brain, TrendingUp, AlertCircle } from "lucide-react";

interface JobAnalysis {
  job: Job;
  analysis: AgentThinkingAnalysis | null;
  loading: boolean;
  error: string | null;
}

export default function ThinkingReviewPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [analyses, setAnalyses] = useState<Map<string, JobAnalysis>>(new Map());
  const [filter, setFilter] = useState<{
    company?: string;
    agent?: string;
    hasGaps?: boolean;
  }>({});

  useEffect(() => {
    // Fetch all jobs
    const fetchJobs = async () => {
      const response = await fetch("/api/jobs");
      const data = await response.json();
      setJobs(data);

      // Fetch thinking analysis for completed/failed jobs
      const newAnalyses = new Map<string, JobAnalysis>();
      for (const job of data) {
        if (job.status !== "queued" && job.status !== "running") {
          newAnalyses.set(job.id, {
            job,
            analysis: null,
            loading: true,
            error: null,
          });
        }
      }

      setAnalyses(newAnalyses);

      // Fetch each analysis
      for (const [jobId] of newAnalyses) {
        try {
          const response = await fetch(`/api/jobs/${jobId}/thinking`);
          const analysis = await response.json();
          setAnalyses((prev) => {
            const updated = new Map(prev);
            updated.set(jobId, { job: data.find((j: Job) => j.id === jobId)!, analysis, loading: false, error: null });
            return updated;
          });
        } catch (err) {
          setAnalyses((prev) => {
            const updated = new Map(prev);
            const existing = updated.get(jobId)!;
            updated.set(jobId, { ...existing, loading: false, error: "Failed to load" });
            return updated;
          });
        }
      }
    };

    fetchJobs();
  }, []);

  const filteredAnalyses = Array.from(analyses.values()).filter((item) => {
    if (filter.company && item.job.companyId !== filter.company) return false;
    if (filter.agent && item.job.agentRole !== filter.agent) return false;
    if (filter.hasGaps && item.analysis && item.analysis.promptGaps.length === 0) return false;
    return true;
  });

  const agentOptions = Array.from(new Set(jobs.map((j) => j.agentRole)));
  const hasAnyGaps = Array.from(analyses.values()).some((item) => item.analysis?.promptGaps.length);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-black p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Brain className="text-purple-400" size={32} />
            <h1 className="text-4xl font-bold text-white">Agent Thinking Review</h1>
          </div>
          <p className="text-gray-400">Analyze agent reasoning patterns and improve prompts</p>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <select
            value={filter.company || ""}
            onChange={(e) => setFilter({ ...filter, company: e.target.value || undefined })}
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
            onChange={(e) => setFilter({ ...filter, agent: e.target.value || undefined })}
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
              onChange={(e) => setFilter({ ...filter, hasGaps: e.target.checked || undefined })}
              className="rounded"
            />
            <span className="text-gray-200">Only show agents with gaps</span>
          </label>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
            <div className="text-gray-400 text-sm mb-1">Total Jobs Analyzed</div>
            <div className="text-2xl font-bold text-white">{analyses.size}</div>
          </div>
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
            <div className="text-gray-400 text-sm mb-1">Agents with Gaps</div>
            <div className="text-2xl font-bold text-yellow-400">
              {Array.from(analyses.values()).filter((a) => a.analysis?.promptGaps.length).length}
            </div>
          </div>
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
            <div className="text-gray-400 text-sm mb-1">Avg Improvements Suggested</div>
            <div className="text-2xl font-bold text-purple-400">
              {analyses.size > 0
                ? Math.round(
                    Array.from(analyses.values()).reduce(
                      (sum, a) => sum + (a.analysis?.suggestedImprovements.length || 0),
                      0
                    ) / analyses.size
                  )
                : 0}
            </div>
          </div>
        </div>

        {/* Analysis Grid */}
        <div className="grid grid-cols-1 gap-6">
          {filteredAnalyses.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              No analyses found. Complete some jobs first.
            </div>
          ) : (
            filteredAnalyses.map((item) => {
              if (item.loading) {
                return (
                  <div
                    key={item.job.id}
                    className="bg-gray-800/50 border border-gray-700 rounded-lg p-6 animate-pulse"
                  >
                    <div className="h-6 bg-gray-700 rounded w-1/3"></div>
                  </div>
                );
              }

              if (!item.analysis) return null;

              const company = COMPANIES.find((c) => c.id === item.job.companyId);
              const hasIssues = item.analysis.promptGaps.length > 0;

              return (
                <div
                  key={item.job.id}
                  className={`border rounded-lg p-6 transition-colors ${
                    hasIssues
                      ? "bg-yellow-900/20 border-yellow-700/50"
                      : "bg-green-900/20 border-green-700/50"
                  }`}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-lg font-semibold text-white">{item.job.title}</h3>
                        {hasIssues && (
                          <AlertCircle size={20} className="text-yellow-400" />
                        )}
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
                    <div className="text-sm font-medium text-gray-300 mb-2">Reasoning Steps ({item.analysis.steps.length})</div>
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
            })
          )}
        </div>
      </div>
    </div>
  );
}
