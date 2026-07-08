"use client";

import { Job } from "@/types";
import { COMPANIES } from "@/lib/agents";
import { useAgentsContext } from "./AgentsProvider";
import { Trash2, Play, Square, ChevronDown, ChevronUp, Brain } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { AgentThinkingViewer } from "./AgentThinkingViewer";

const statusStyles: Record<string, string> = {
  queued: "bg-gray-700 text-gray-300",
  running: "bg-blue-500/20 text-blue-300 animate-pulse",
  completed: "bg-green-500/20 text-green-300",
  failed: "bg-red-500/20 text-red-300",
};

const statusDot: Record<string, string> = {
  queued: "bg-gray-400",
  running: "bg-blue-400 animate-ping",
  completed: "bg-green-400",
  failed: "bg-red-400",
};

interface Props {
  job: Job;
  onRun: (id: string) => void;
  onDelete: (id: string) => void;
  onStop: (id: string) => void;
  isStreaming: boolean;
  liveOutput?: string;
}

export default function JobCard({ job, onRun, onDelete, onStop, isStreaming, liveOutput }: Props) {
  const { getAgent } = useAgentsContext();
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<"output" | "thinking">("output");
  const prevIsStreaming = useRef(isStreaming);

  useEffect(() => {
    if (prevIsStreaming.current && !isStreaming && job.output.length > 0) {
      setExpanded(true);
    }
    prevIsStreaming.current = isStreaming;
  }, [isStreaming, job.output.length]);

  const agent = getAgent(job.companyId, job.agentRole);
  const company = COMPANIES.find((c) => c.id === job.companyId);
  const output = isStreaming ? liveOutput ?? "" : job.output;
  const hasOutput = output.length > 0;

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
      <div className="p-4 flex items-start gap-3">
        <span className="text-xl mt-0.5">{agent?.icon ?? "🤖"}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-medium text-white truncate">{job.title}</span>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${statusStyles[job.status]}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusDot[job.status]}`} />
              {job.status}
            </span>
            {company && (
              <span
                className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border"
                style={{
                  color: company.color,
                  borderColor: company.color + "40",
                  background: company.color + "15",
                }}
              >
                {company.name}
              </span>
            )}
          </div>
          <p className="text-sm text-gray-400 line-clamp-1">{job.prompt}</p>
          <p className="text-xs text-gray-600 mt-1">
            {new Date(job.createdAt).toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {job.status === "queued" && (
            <button
              onClick={() => onRun(job.id)}
              className="p-2 rounded-lg text-green-400 hover:bg-green-500/10 transition-colors"
              title="Run agent"
            >
              <Play size={16} />
            </button>
          )}
          {job.status === "running" && (
            <button
              onClick={() => onStop(job.id)}
              className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors"
              title="Stop agent"
            >
              <Square size={16} />
            </button>
          )}
          {hasOutput && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="p-2 rounded-lg text-gray-400 hover:bg-gray-800 transition-colors"
            >
              {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          )}
          <button
            onClick={() => onDelete(job.id)}
            disabled={isStreaming}
            className="p-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-40"
            title="Delete job"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {(expanded || isStreaming) && hasOutput && (
        <div className="border-t border-gray-800 bg-gray-950">
          {/* Tabs */}
          <div className="flex gap-0 border-b border-gray-800 p-4 pb-0">
            <button
              onClick={() => setActiveTab("output")}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === "output"
                  ? "border-blue-500 text-blue-400"
                  : "border-transparent text-gray-400 hover:text-gray-300"
              }`}
            >
              Output
            </button>
            {job.status !== "running" && job.status !== "queued" && (
              <button
                onClick={() => setActiveTab("thinking")}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
                  activeTab === "thinking"
                    ? "border-purple-500 text-purple-400"
                    : "border-transparent text-gray-400 hover:text-gray-300"
                }`}
              >
                <Brain size={16} />
                Agent Thinking
              </button>
            )}
          </div>

          {/* Content */}
          <div className="p-4">
            {activeTab === "output" && (
              <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono leading-relaxed max-h-96 overflow-y-auto">
                {output}
                {isStreaming && (
                  <span className="inline-block w-2 h-4 bg-blue-400 ml-0.5 animate-pulse align-middle" />
                )}
              </pre>
            )}
            {activeTab === "thinking" && job.status !== "running" && job.status !== "queued" && (
              <AgentThinkingViewer jobId={job.id} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
