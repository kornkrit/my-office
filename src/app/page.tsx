"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Job, CompanyId } from "@/types";
import { COMPANIES } from "@/lib/agents";
import NewJobForm from "@/components/NewJobForm";
import JobCard from "@/components/JobCard";
import { BotIcon, RefreshCw, Building2, Users, Workflow, Crown } from "lucide-react";

export default function Home() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [streamingJobId, setStreamingJobId] = useState<string | null>(null);
  const [liveOutput, setLiveOutput] = useState<string>("");
  const [activeCompany, setActiveCompany] = useState<CompanyId | "__all__">("__all__");

  const fetchJobs = useCallback(async () => {
    const res = await fetch("/api/jobs");
    if (res.ok) {
      const data: Job[] = await res.json();
      setJobs(data);
    }
    setLoadingJobs(false);
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  // Poll for updates when jobs are actively running
  useEffect(() => {
    const hasActive = jobs.some(
      (j) => j.status === "running" || j.status === "queued"
    );
    if (!hasActive) return;
    const interval = setInterval(fetchJobs, 3000);
    return () => clearInterval(interval);
  }, [jobs, fetchJobs]);

  function handleJobCreated(job: Job) {
    setJobs((prev) => [job, ...prev]);
    handleRun(job.id);
  }

  async function handleRun(id: string) {
    if (streamingJobId) return;

    setStreamingJobId(id);
    setLiveOutput("");

    setJobs((prev) =>
      prev.map((j) => (j.id === id ? { ...j, status: "running" } : j))
    );

    const trigger = await fetch(`/api/jobs/${id}/stream`, { method: "POST" });
    if (!trigger.ok) {
      setStreamingJobId(null);
      return;
    }

    const reader = trigger.body?.getReader();
    if (!reader) return;

    const decoder = new TextDecoder();
    let buffer = "";
    let accumulated = "";

    const pump = async () => {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const payload = JSON.parse(line.slice(6));
            if (payload.text) {
              accumulated += payload.text;
              setLiveOutput(accumulated);
            } else if (payload.done) {
              setJobs((prev) =>
                prev.map((j) =>
                  j.id === id ? { ...j, status: "completed", output: accumulated } : j
                )
              );
              setStreamingJobId(null);
            } else if (payload.error) {
              setJobs((prev) =>
                prev.map((j) =>
                  j.id === id ? { ...j, status: "failed", output: accumulated } : j
                )
              );
              setStreamingJobId(null);
            }
          } catch {
            // malformed SSE line, skip
          }
        }
      }
    };

    pump().catch(() => {
      setStreamingJobId(null);
      setJobs((prev) =>
        prev.map((j) => (j.id === id ? { ...j, status: "failed" } : j))
      );
    });
  }

  async function handleDelete(id: string) {
    await fetch(`/api/jobs/${id}`, { method: "DELETE" });
    setJobs((prev) => prev.filter((j) => j.id !== id));
  }

  async function handleStop(id: string) {
    await fetch(`/api/jobs/${id}/stop`, { method: "POST" });
    if (streamingJobId === id) setStreamingJobId(null);
    setJobs((prev) =>
      prev.map((j) => (j.id === id ? { ...j, status: "failed" } : j))
    );
    fetchJobs();
  }

  const counts = {
    queued: jobs.filter((j) => j.status === "queued").length,
    running: jobs.filter((j) => j.status === "running").length,
    completed: jobs.filter((j) => j.status === "completed").length,
    failed: jobs.filter((j) => j.status === "failed").length,
  };

  const visibleJobs =
    activeCompany === "__all__"
      ? jobs
      : jobs.filter((j) => j.companyId === activeCompany);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
              <BotIcon size={18} className="text-white" />
            </div>
            <span className="font-semibold text-white text-lg">AI Agent Office</span>
          </div>
          <div className="flex items-center gap-6 text-sm">
            <StatPill label="Queued" value={counts.queued} color="text-gray-400" />
            <StatPill label="Running" value={counts.running} color="text-blue-400" />
            <StatPill label="Done" value={counts.completed} color="text-green-400" />
            <StatPill label="Failed" value={counts.failed} color="text-red-400" />
            <Link
              href="/office"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors text-sm"
            >
              <Building2 size={14} />
              Office
            </Link>
            <Link
              href="/sirikorn"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors text-sm"
            >
              <Crown size={14} />
              Sirikorn
            </Link>
            <Link
              href="/features"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors text-sm"
            >
              <Workflow size={14} />
              Features
            </Link>
            <Link
              href="/agents"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors text-sm"
            >
              <Users size={14} />
              Agents
            </Link>
            <button
              onClick={fetchJobs}
              className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-800 transition-colors"
              title="Refresh"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto w-full px-6 py-8 flex-1 flex gap-8">
        <aside className="w-96 shrink-0">
          <div className="sticky top-24">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
              New Job
            </h2>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <NewJobForm onJobCreated={handleJobCreated} />
            </div>
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
              Jobs ({visibleJobs.length})
            </h2>
          </div>

          {/* Company filter tabs */}
          <div className="flex flex-wrap gap-2 mb-4">
            <button
              onClick={() => setActiveCompany("__all__")}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                activeCompany === "__all__"
                  ? "bg-white text-gray-900"
                  : "bg-gray-800 text-gray-400 hover:text-gray-200"
              }`}
            >
              All companies
            </button>
            {COMPANIES.map((c) => {
              const isActive = activeCompany === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveCompany(c.id)}
                  className="px-3 py-1 rounded-full text-xs font-medium transition-all border"
                  style={
                    isActive
                      ? {
                          background: c.color + "30",
                          color: c.color,
                          borderColor: c.color + "60",
                        }
                      : {
                          background: c.color + "10",
                          color: c.color + "bb",
                          borderColor: c.color + "25",
                        }
                  }
                >
                  {c.name}
                </button>
              );
            })}
          </div>

          {loadingJobs ? (
            <div className="text-center py-20 text-gray-600">Loading...</div>
          ) : visibleJobs.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="space-y-3">
              {visibleJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  onRun={handleRun}
                  onDelete={handleDelete}
                  onStop={handleStop}
                  isStreaming={streamingJobId === job.id}
                  liveOutput={streamingJobId === job.id ? liveOutput : undefined}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function StatPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <span className={`${color} font-medium`}>
      <span className="text-gray-500 font-normal">{label} </span>
      {value}
    </span>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-24 text-gray-600">
      <BotIcon size={40} className="mx-auto mb-4 opacity-30" />
      <p className="text-lg font-medium text-gray-500">No jobs yet</p>
      <p className="text-sm mt-1">Create a job using the panel on the left</p>
    </div>
  );
}
