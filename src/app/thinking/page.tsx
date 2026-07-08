"use client";

import { useEffect, useState } from "react";
import { Job } from "@/types";
import { Header } from "@/components/Header";
import { ThinkingFilters, ThinkingFilter } from "@/components/ThinkingFilters";
import { ThinkingStats } from "@/components/ThinkingStats";
import { AnalysisCard, JobAnalysis } from "@/components/AnalysisCard";
import { Brain } from "lucide-react";

export default function ThinkingReviewPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [analyses, setAnalyses] = useState<Map<string, JobAnalysis>>(new Map());
  const [filter, setFilter] = useState<ThinkingFilter>({});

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

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-900 via-gray-900 to-black">
      <Header breadcrumb="Thinking Review" />

      <main className="flex-1">
        <div className="max-w-7xl mx-auto w-full px-6 py-8">
          {/* Page title */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <Brain className="text-purple-400" size={32} />
              <h1 className="text-4xl font-bold text-white">Agent Thinking Review</h1>
            </div>
            <p className="text-gray-400">Analyze agent reasoning patterns and improve prompts</p>
          </div>

          <ThinkingFilters filter={filter} onChange={setFilter} agentOptions={agentOptions} />

          <ThinkingStats analyses={Array.from(analyses.values())} />

          {/* Analysis Grid */}
          <div className="grid grid-cols-1 gap-6">
            {filteredAnalyses.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                No analyses found. Complete some jobs first.
              </div>
            ) : (
              filteredAnalyses.map((item) => <AnalysisCard key={item.job.id} item={item} />)
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
