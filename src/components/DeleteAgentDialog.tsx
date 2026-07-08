"use client";

import { AgentDefinition } from "@/types";
import { COMPANIES } from "@/lib/agents";

interface DeleteAgentDialogProps {
  agent: AgentDefinition;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteAgentDialog({ agent, deleting, onCancel, onConfirm }: DeleteAgentDialogProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h3 className="text-white font-semibold mb-2">Delete {agent.name}?</h3>
        <p className="text-sm text-gray-400 mb-5">
          This removes the agent from {COMPANIES.find((c) => c.id === agent.companyId)?.name}. Past jobs
          that used it will keep their history but can&apos;t be re-run with it.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2 rounded-lg border border-gray-700 text-gray-300 hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 bg-red-500/90 text-white font-medium py-2 rounded-lg hover:bg-red-500 disabled:opacity-50 transition-colors"
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
