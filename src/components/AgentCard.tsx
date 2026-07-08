"use client";

import { AgentDefinition } from "@/types";
import { Pencil, Trash2 } from "lucide-react";

const colorMap: Record<string, string> = {
  blue: "border-blue-500/40 bg-blue-500/10 hover:border-blue-400/60 hover:bg-blue-500/20",
  purple: "border-purple-500/40 bg-purple-500/10 hover:border-purple-400/60 hover:bg-purple-500/20",
  green: "border-green-500/40 bg-green-500/10 hover:border-green-400/60 hover:bg-green-500/20",
  orange: "border-orange-500/40 bg-orange-500/10 hover:border-orange-400/60 hover:bg-orange-500/20",
  pink: "border-pink-500/40 bg-pink-500/10 hover:border-pink-400/60 hover:bg-pink-500/20",
  gold: "border-amber-500/40 bg-amber-500/10 hover:border-amber-400/60 hover:bg-amber-500/20",
};

const selectedColorMap: Record<string, string> = {
  blue: "border-blue-400 bg-blue-500/25 ring-2 ring-blue-500/50",
  purple: "border-purple-400 bg-purple-500/25 ring-2 ring-purple-500/50",
  green: "border-green-400 bg-green-500/25 ring-2 ring-green-500/50",
  orange: "border-orange-400 bg-orange-500/25 ring-2 ring-orange-500/50",
  pink: "border-pink-400 bg-pink-500/25 ring-2 ring-pink-500/50",
  gold: "border-amber-400 bg-amber-500/25 ring-2 ring-amber-500/50",
};

interface Props {
  agent: AgentDefinition;
  selected: boolean;
  onClick: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export default function AgentCard({ agent, selected, onClick, onEdit, onDelete }: Props) {
  const showActions = onEdit || onDelete;
  return (
    <div
      className={`relative w-full text-left p-4 rounded-xl border transition-all duration-150 ${
        selected ? selectedColorMap[agent.color] : colorMap[agent.color]
      }`}
    >
      <button onClick={onClick} className="w-full text-left">
        <div className="flex items-center gap-3 mb-1">
          <span className="text-2xl">{agent.icon}</span>
          <span className="font-semibold text-white pr-12">{agent.name}</span>
        </div>
        <p className="text-sm text-gray-400">{agent.description}</p>
      </button>
      {showActions && (
        <div className="absolute top-3 right-3 flex items-center gap-1">
          {onEdit && (
            <button
              onClick={onEdit}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Edit agent"
            >
              <Pencil size={14} />
            </button>
          )}
          {onDelete && (
            <button
              onClick={onDelete}
              className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              title="Delete agent"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
