"use client";

import { useState } from "react";
import { Directive, DirectiveTask, DirectiveTaskStatus } from "@/types";
import { COMPANIES } from "@/lib/agents";
import { useAgentsContext } from "./AgentsProvider";
import { Trash2, ChevronUp, Check, X, Loader2, Clock, Crown } from "lucide-react";

type EnrichedTask = DirectiveTask & { jobOutput?: string };
type EnrichedDirective = Omit<Directive, "tasks"> & {
  tasks: EnrichedTask[];
  planOutput?: string;
  summaryOutput?: string;
};

const directiveStatusStyles: Record<string, string> = {
  planning: "bg-yellow-500/20 text-yellow-300 animate-pulse",
  in_progress: "bg-blue-500/20 text-blue-300 animate-pulse",
  synthesizing: "bg-purple-500/20 text-purple-300 animate-pulse",
  completed: "bg-green-500/20 text-green-300",
  failed: "bg-red-500/20 text-red-300",
};

const taskStatusStyles: Record<DirectiveTaskStatus, string> = {
  pending: "border-gray-700 text-gray-500",
  queued: "border-gray-600 text-gray-300",
  running: "border-blue-500 text-blue-300",
  completed: "border-green-500 text-green-300",
  failed: "border-red-500 text-red-300",
};

function StatusIcon({ status }: { status: DirectiveTaskStatus }) {
  if (status === "completed") return <Check size={12} />;
  if (status === "failed") return <X size={12} />;
  if (status === "running") return <Loader2 size={12} className="animate-spin" />;
  return <Clock size={12} />;
}

interface Props {
  directive: EnrichedDirective;
  onDelete: (id: string) => void;
}

export default function DirectiveCard({ directive, onDelete }: Props) {
  const { getAgent } = useAgentsContext();
  const [expanded, setExpanded] = useState<string | null>(null);

  const activeTask = directive.tasks.find((t) => t.id === expanded);
  const showPlan = expanded === "plan";
  const showSummary = expanded === "summary";

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="font-medium text-white truncate">{directive.title}</span>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${directiveStatusStyles[directive.status]}`}
              >
                {directive.status.replace("_", " ")}
              </span>
            </div>
            <p className="text-sm text-gray-400 whitespace-pre-wrap max-h-24 overflow-y-auto">{directive.goal}</p>
            {directive.status === "failed" && directive.failureReason && (
              <div className="mt-2 flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                <X size={13} className="mt-0.5 shrink-0" />
                <span className="whitespace-pre-wrap">{directive.failureReason}</span>
              </div>
            )}
            <p className="text-xs text-gray-600 mt-1">{new Date(directive.createdAt).toLocaleString()}</p>
          </div>
          <button
            onClick={() => onDelete(directive.id)}
            className="p-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0"
            title="Delete directive"
          >
            <Trash2 size={16} />
          </button>
        </div>

        {/* Plan → fan-out tasks → summary */}
        <div className="flex items-center gap-1.5 mt-4 overflow-x-auto pb-1">
          <button
            onClick={() => setExpanded(showPlan ? null : "plan")}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors shrink-0 ${
              showPlan ? "bg-gray-800 border-amber-500 text-amber-300" : "border-gray-700 text-gray-400 hover:bg-gray-800/60"
            }`}
            title="Sirikorn's plan"
          >
            <Crown size={12} />
            Plan
          </button>

          {directive.tasks.length > 0 && <div className="w-3 h-px bg-gray-700 shrink-0" />}

          {directive.tasks.map((task, i) => {
            const agent = getAgent(task.companyId, task.agentRole);
            const company = COMPANIES.find((c) => c.id === task.companyId);
            const isExpanded = expanded === task.id;
            return (
              <div key={task.id} className="flex items-center gap-1.5 shrink-0">
                {i > 0 && <div className="w-3 h-px bg-gray-700" />}
                <button
                  onClick={() => setExpanded(isExpanded ? null : task.id)}
                  disabled={!task.jobId}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors disabled:cursor-default ${
                    taskStatusStyles[task.status]
                  } ${isExpanded ? "bg-gray-800" : "bg-transparent hover:bg-gray-800/60"}`}
                  title={`${company?.name ?? task.companyId} · ${agent?.name ?? task.agentRole}`}
                >
                  <StatusIcon status={task.status} />
                  <span>{agent?.icon}</span>
                  {task.label}
                </button>
              </div>
            );
          })}

          <div className="w-3 h-px bg-gray-700 shrink-0" />
          <button
            onClick={() => setExpanded(showSummary ? null : "summary")}
            disabled={!directive.summaryJobId}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors shrink-0 disabled:cursor-default disabled:opacity-40 ${
              showSummary ? "bg-gray-800 border-amber-500 text-amber-300" : "border-gray-700 text-gray-400 hover:bg-gray-800/60"
            }`}
            title="Sirikorn's summary for the Chairman"
          >
            <Crown size={12} />
            Summary
          </button>
        </div>
      </div>

      {(showPlan || activeTask || showSummary) && (
        <div className="border-t border-gray-800 bg-gray-950 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              {showPlan ? "Sirikorn's plan" : showSummary ? "Sirikorn's summary" : `${activeTask?.label} output`}
            </span>
            <button onClick={() => setExpanded(null)} className="text-gray-500 hover:text-gray-300">
              <ChevronUp size={14} />
            </button>
          </div>
          <OutputBody
            text={showPlan ? directive.planOutput : showSummary ? directive.summaryOutput : activeTask?.jobOutput}
            failed={showSummary ? directive.status === "failed" : activeTask?.status === "failed"}
          />
        </div>
      )}
    </div>
  );
}

function OutputBody({ text, failed }: { text?: string; failed?: boolean }) {
  if (text) {
    return (
      <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono leading-relaxed max-h-96 overflow-y-auto">
        {text}
      </pre>
    );
  }
  return <p className="text-sm text-gray-600">{failed ? "This failed with no output." : "Waiting for output..."}</p>;
}
