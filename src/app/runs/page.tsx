"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AgentDefinition, Job } from "@/types";
import { COMPANIES } from "@/lib/agents";
import { Header } from "@/components/Header";
import { StatPill } from "@/components/StatPill";
import { CompanyFilterPills, ALL_COMPANIES } from "@/components/CompanyFilterPills";
import {
  RefreshCw,
  Bot,
  ChevronDown,
  ChevronRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  CircleDashed,
  ListChecks,
  GitBranch,
  Crown,
  Workflow,
} from "lucide-react";

const STATUS_META: Record<
  Job["status"],
  { label: string; color: string; icon: typeof Clock }
> = {
  queued: { label: "Queued", color: "#9ca3af", icon: CircleDashed },
  running: { label: "Running", color: "#eab308", icon: Loader2 },
  completed: { label: "Completed", color: "#22c55e", icon: CheckCircle2 },
  failed: { label: "Failed", color: "#ef4444", icon: AlertCircle },
};

function companyOf(id: string) {
  return COMPANIES.find((c) => c.id === id);
}

function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(startIso: string, endIso: string): string {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (isNaN(start) || isNaN(end) || end < start) return "";
  const ms = end - start;
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

/** How this job was spawned — origin badge shown per run. */
function originBadge(job: Job): { label: string; icon: typeof Clock } | null {
  if (job.directiveId) return { label: "Directive", icon: Crown };
  if (job.pipelineId) return { label: "Pipeline", icon: GitBranch };
  if (job.featureId) return { label: "Feature", icon: Workflow };
  return null;
}

function RunRow({ job }: { job: Job }) {
  const [open, setOpen] = useState(false);
  const meta = STATUS_META[job.status];
  const StatusIcon = meta.icon;
  const origin = originBadge(job);
  const OriginIcon = origin?.icon;
  const duration = formatDuration(job.createdAt, job.updatedAt);

  return (
    <div className="rounded-lg border border-gray-800 bg-gray-900/40 overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-gray-800/40 transition-colors"
      >
        <span className="mt-0.5 text-gray-600">
          {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </span>
        <StatusIcon
          size={16}
          className={`mt-0.5 shrink-0 ${job.status === "running" ? "animate-spin" : ""}`}
          style={{ color: meta.color }}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-gray-100 truncate">{job.title}</span>
            {origin && OriginIcon && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-800 text-gray-400">
                <OriginIcon size={10} />
                {origin.label}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1">
              <Clock size={11} /> {formatWhen(job.createdAt)}
            </span>
            {duration && job.status !== "queued" && (
              <span className="text-gray-600">· {duration}</span>
            )}
          </div>
        </div>
        <span
          className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium"
          style={{ background: meta.color + "22", color: meta.color }}
        >
          {meta.label}
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 space-y-3 border-t border-gray-800/60">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
              Prompt
            </div>
            <pre className="text-xs text-gray-300 bg-black/40 rounded-md p-3 whitespace-pre-wrap break-words max-h-72 overflow-y-auto font-mono">
              {job.prompt || "—"}
            </pre>
          </div>
          {job.output && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                Output
              </div>
              <pre className="text-xs text-gray-400 bg-black/40 rounded-md p-3 whitespace-pre-wrap break-words max-h-72 overflow-y-auto font-mono">
                {job.output}
              </pre>
            </div>
          )}
          <div className="flex items-center gap-4 text-[11px] text-gray-600 font-mono">
            <span>id: {job.id.slice(0, 8)}</span>
            <span>updated: {formatWhen(job.updatedAt)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

interface AgentGroup {
  key: string;
  companyId: string;
  agentRole: string;
  agent?: AgentDefinition;
  jobs: Job[];
}

export default function RunsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [agents, setAgents] = useState<AgentDefinition[]>([]);
  const [company, setCompany] = useState<string>(ALL_COMPANIES);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    const [jobsRes, agentsRes] = await Promise.all([
      fetch("/api/jobs"),
      fetch("/api/agents"),
    ]);
    if (jobsRes.ok) setJobs(await jobsRes.json());
    if (agentsRes.ok) setAgents(await agentsRes.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Live-refresh while any run is still active.
  useEffect(() => {
    const active = jobs.some((j) => j.status === "queued" || j.status === "running");
    if (!active) return;
    const t = setInterval(fetchAll, 4000);
    return () => clearInterval(t);
  }, [jobs, fetchAll]);

  const agentByKey = useMemo(() => {
    const m = new Map<string, AgentDefinition>();
    for (const a of agents) m.set(`${a.companyId}:${a.role}`, a);
    return m;
  }, [agents]);

  const groups: AgentGroup[] = useMemo(() => {
    const filtered =
      company === ALL_COMPANIES ? jobs : jobs.filter((j) => j.companyId === company);
    const byAgent = new Map<string, AgentGroup>();
    for (const job of filtered) {
      const key = `${job.companyId}:${job.agentRole}`;
      let g = byAgent.get(key);
      if (!g) {
        g = {
          key,
          companyId: job.companyId,
          agentRole: job.agentRole,
          agent: agentByKey.get(key),
          jobs: [],
        };
        byAgent.set(key, g);
      }
      g.jobs.push(job);
    }
    const arr = Array.from(byAgent.values());
    // Most-recently-active agents first.
    arr.sort((a, b) => {
      const ta = Math.max(...a.jobs.map((j) => new Date(j.createdAt).getTime()));
      const tb = Math.max(...b.jobs.map((j) => new Date(j.createdAt).getTime()));
      return tb - ta;
    });
    for (const g of arr) {
      g.jobs.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return arr;
  }, [jobs, company, agentByKey]);

  const counts = useMemo(
    () => ({
      agents: groups.length,
      runs: groups.reduce((n, g) => n + g.jobs.length, 0),
      running: jobs.filter((j) => j.status === "running" || j.status === "queued").length,
    }),
    [groups, jobs]
  );

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-900 via-gray-900 to-black">
      <Header
        breadcrumb="Agent Runs"
        actions={
          <>
            <StatPill label="Agents" value={counts.agents} color="text-blue-400" />
            <StatPill label="Runs" value={counts.runs} color="text-purple-400" />
            <StatPill label="Active" value={counts.running} color="text-yellow-400" />
            <button
              onClick={fetchAll}
              className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-800 transition-colors"
              title="Refresh"
            >
              <RefreshCw size={15} />
            </button>
          </>
        }
      />

      <main className="flex-1">
        <div className="max-w-7xl mx-auto w-full px-6 py-8">
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-2">
              <ListChecks className="text-blue-400" size={30} />
              <h1 className="text-3xl font-bold text-white">Agent Runs</h1>
            </div>
            <p className="text-gray-400">
              Every agent that was spawned, with its schedule, task, and prompt.
            </p>
          </div>

          <div className="mb-6">
            <CompanyFilterPills active={company} onSelect={setCompany} includeAll />
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-500 gap-2">
              <Loader2 className="animate-spin" size={18} /> Loading runs…
            </div>
          ) : groups.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              No agent runs yet. Spawn a job to see it here.
            </div>
          ) : (
            <div className="space-y-6">
              {groups.map((g) => {
                const c = companyOf(g.companyId);
                const accent = g.agent?.color || c?.color || "#6366f1";
                const active = g.jobs.some(
                  (j) => j.status === "running" || j.status === "queued"
                );
                return (
                  <section
                    key={g.key}
                    className="rounded-xl border border-gray-800 bg-gray-950/50 overflow-hidden"
                  >
                    <div
                      className="flex items-center gap-3 px-5 py-4 border-b border-gray-800"
                      style={{ background: accent + "0d" }}
                    >
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-lg shrink-0"
                        style={{ background: accent + "22" }}
                      >
                        {g.agent?.icon || <Bot size={18} style={{ color: accent }} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-white truncate">
                            {g.agent?.name || g.agentRole}
                          </span>
                          {active && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-yellow-400">
                              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
                              live
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs mt-0.5">
                          <span style={{ color: accent }}>{c?.name || g.companyId}</span>
                          <span className="text-gray-600">·</span>
                          <span className="text-gray-500 font-mono">{g.agentRole}</span>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs text-gray-500">
                        {g.jobs.length} run{g.jobs.length === 1 ? "" : "s"}
                      </span>
                    </div>

                    <div className="p-3 space-y-2">
                      {g.jobs.map((job) => (
                        <RunRow key={job.id} job={job} />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
