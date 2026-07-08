"use client";

import { useState } from "react";
import { Feature, FeatureStage, FeatureStageStatus } from "@/types";
import { COMPANIES } from "@/lib/agents";
import { useAgentsContext } from "./AgentsProvider";
import { Trash2, ChevronUp, Check, X, Loader2, Clock } from "lucide-react";

type EnrichedStage = FeatureStage & { jobOutput?: string };
type EnrichedFeature = Omit<Feature, "stages"> & { stages: EnrichedStage[] };

const featureStatusStyles: Record<string, string> = {
  in_progress: "bg-blue-500/20 text-blue-300 animate-pulse",
  completed: "bg-green-500/20 text-green-300",
  failed: "bg-red-500/20 text-red-300",
};

const stageStatusStyles: Record<FeatureStageStatus, string> = {
  pending: "border-gray-700 text-gray-500",
  queued: "border-gray-600 text-gray-300",
  running: "border-blue-500 text-blue-300",
  completed: "border-green-500 text-green-300",
  failed: "border-red-500 text-red-300",
};

function StageIcon({ status }: { status: FeatureStageStatus }) {
  if (status === "completed") return <Check size={12} />;
  if (status === "failed") return <X size={12} />;
  if (status === "running") return <Loader2 size={12} className="animate-spin" />;
  return <Clock size={12} />;
}

interface Props {
  feature: EnrichedFeature;
  onDelete: (id: string) => void;
}

export default function FeatureCard({ feature, onDelete }: Props) {
  const { getAgent } = useAgentsContext();
  const [expandedStage, setExpandedStage] = useState<string | null>(null);

  const company = COMPANIES.find((c) => c.id === feature.companyId);
  const activeStage = expandedStage ? feature.stages.find((s) => s.name === expandedStage) : undefined;

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="font-medium text-white truncate">{feature.title}</span>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${featureStatusStyles[feature.status]}`}
              >
                {feature.status.replace("_", " ")}
              </span>
              {company && (
                <span
                  className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border"
                  style={{ color: company.color, borderColor: company.color + "40", background: company.color + "15" }}
                >
                  {company.name}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-400 line-clamp-1">{feature.goal}</p>
            <p className="text-xs text-gray-600 mt-1">{new Date(feature.createdAt).toLocaleString()}</p>
          </div>
          <button
            onClick={() => onDelete(feature.id)}
            className="p-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0"
            title="Delete feature"
          >
            <Trash2 size={16} />
          </button>
        </div>

        {/* Stage tracker */}
        <div className="flex items-center gap-1.5 mt-4 overflow-x-auto pb-1">
          {feature.stages.map((stage, i) => {
            const agent = getAgent(feature.companyId, stage.agentRole);
            const isExpanded = expandedStage === stage.name;
            return (
              <div key={stage.name} className="flex items-center gap-1.5 shrink-0">
                {i > 0 && <div className="w-3 h-px bg-gray-700" />}
                <button
                  onClick={() => setExpandedStage(isExpanded ? null : stage.name)}
                  disabled={!stage.jobId}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors disabled:cursor-default ${
                    stageStatusStyles[stage.status]
                  } ${isExpanded ? "bg-gray-800" : "bg-transparent hover:bg-gray-800/60"}`}
                  title={agent?.name ?? stage.agentRole}
                >
                  <StageIcon status={stage.status} />
                  <span>{agent?.icon}</span>
                  {stage.label}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {activeStage && (
        <div className="border-t border-gray-800 bg-gray-950 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              {activeStage.label} output
            </span>
            <button onClick={() => setExpandedStage(null)} className="text-gray-500 hover:text-gray-300">
              <ChevronUp size={14} />
            </button>
          </div>
          {activeStage.jobOutput ? (
            <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono leading-relaxed max-h-96 overflow-y-auto">
              {activeStage.jobOutput}
            </pre>
          ) : (
            <p className="text-sm text-gray-600">
              {activeStage.status === "failed" ? "This stage failed with no output." : "Waiting for output..."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
