"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Pipeline, CompanyId } from "@/types";
import { COMPANIES } from "@/lib/agents";
import { BotIcon, RefreshCw, Building2, Users, Workflow, Crown, ChevronRight, Clock, CheckCircle, AlertCircle, Brain, Settings } from "lucide-react";

export default function Home() {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterKind, setFilterKind] = useState<"all" | "directive" | "feature">("all");

  const fetchPipelines = useCallback(async () => {
    const res = await fetch("/api/pipelines");
    if (res.ok) {
      const data: Pipeline[] = await res.json();
      setPipelines(data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPipelines();
  }, [fetchPipelines]);

  // Poll for updates when pipelines are actively running
  useEffect(() => {
    const hasActive = pipelines.some(
      (p) => p.status === "planning" || p.status === "in_progress" || p.status === "synthesizing"
    );
    if (!hasActive) return;
    const interval = setInterval(fetchPipelines, 3000);
    return () => clearInterval(interval);
  }, [pipelines, fetchPipelines]);

  const counts = {
    directives: pipelines.filter((p) => p.kind === "directive").length,
    features: pipelines.filter((p) => p.kind === "feature").length,
    active: pipelines.filter((p) => ["planning", "in_progress", "synthesizing"].includes(p.status)).length,
  };

  const visiblePipelines =
    filterKind === "all"
      ? pipelines
      : pipelines.filter((p) => p.kind === filterKind);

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
            <StatPill label="Directives" value={counts.directives} color="text-purple-400" />
            <StatPill label="Features" value={counts.features} color="text-blue-400" />
            <StatPill label="Active" value={counts.active} color="text-yellow-400" />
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
            <Link
              href="/thinking"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors text-sm"
              title="Review agent thinking and reasoning"
            >
              <Brain size={14} />
              Thinking
            </Link>
            <Link
              href="/jobs/create"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors text-sm"
              title="Manual job creation (testing only)"
            >
              ⚙️ Manual
            </Link>
            <Link
              href="/settings"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors text-sm"
              title="Company settings"
            >
              <Settings size={14} />
            </Link>
            <button
              onClick={fetchPipelines}
              className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-800 transition-colors"
              title="Refresh"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto w-full px-6 py-8 flex-1">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
            Active Pipelines ({visiblePipelines.length})
          </h2>
        </div>

        {/* Filter tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {["all", "directive", "feature"].map((kind) => (
            <button
              key={kind}
              onClick={() => setFilterKind(kind as any)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors capitalize ${
                filterKind === kind
                  ? "bg-white text-gray-900"
                  : "bg-gray-800 text-gray-400 hover:text-gray-200"
              }`}
            >
              {kind === "all" ? "All" : kind}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-20 text-gray-600">Loading...</div>
        ) : visiblePipelines.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="space-y-3">
            {visiblePipelines.map((pipeline) => (
              <PipelineCard key={pipeline.id} pipeline={pipeline} />
            ))}
          </div>
        )}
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

function PipelineCard({ pipeline }: { pipeline: Pipeline }) {
  const statusColor = {
    planning: "text-yellow-400",
    in_progress: "text-blue-400",
    synthesizing: "text-purple-400",
    completed: "text-green-400",
    failed: "text-red-400",
  }[pipeline.status] || "text-gray-400";

  const statusIcon = {
    planning: <Clock size={14} />,
    in_progress: <Clock size={14} />,
    synthesizing: <AlertCircle size={14} />,
    completed: <CheckCircle size={14} />,
    failed: <AlertCircle size={14} />,
  }[pipeline.status] || <Clock size={14} />;

  return (
    <Link href={pipeline.kind === "directive" ? "/sirikorn" : "/features"}>
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 hover:border-gray-700 transition-colors cursor-pointer">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-medium text-gray-500 uppercase">
                {pipeline.kind === "directive" ? "📋 Directive" : "⚙️ Feature"}
              </span>
              {pipeline.origin === "sirikorn" && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-purple-900/30 text-purple-400 border border-purple-800/50">
                  Autonomous
                </span>
              )}
            </div>
            <h3 className="font-medium text-white truncate">{pipeline.title}</h3>
            <p className="text-sm text-gray-400 mt-1 line-clamp-2">{pipeline.goal}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className={`flex items-center gap-1 text-xs ${statusColor}`}>
              {statusIcon}
              <span className="capitalize">{pipeline.status.replace("_", " ")}</span>
            </div>
            <ChevronRight size={14} className="text-gray-600" />
          </div>
        </div>
      </div>
    </Link>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-24">
      <Workflow size={40} className="mx-auto mb-4 text-gray-600" />
      <p className="text-lg font-medium text-gray-400">No pipelines yet</p>
      <p className="text-sm text-gray-600 mt-1 mb-6">Start by creating a directive for Sirikorn to orchestrate</p>
      <Link
        href="/sirikorn"
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-900/20 text-purple-400 hover:bg-purple-900/30 border border-purple-800/50 transition-colors text-sm font-medium"
      >
        <Crown size={14} />
        Create Directive
      </Link>
    </div>
  );
}
