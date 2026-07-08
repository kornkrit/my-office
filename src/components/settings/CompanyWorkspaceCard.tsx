"use client";

import { Company } from "@/types";
import { ChevronDown, ChevronUp, Plus } from "lucide-react";
import { CompanySetting, WorkspaceProfile } from "./types";
import { WorkspaceProfileEditor } from "./WorkspaceProfileEditor";

interface CompanyWorkspaceCardProps {
  company: Company;
  setting: CompanySetting;
  changed: boolean;
  saving: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onWorkspacePathChange: (value: string) => void;
  onAddWorkspace: () => void;
  onUpdateWorkspace: (index: number, profile: WorkspaceProfile) => void;
  onDeleteWorkspace: (index: number) => void;
  onToggleRole: (index: number, role: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function CompanyWorkspaceCard({
  company,
  setting,
  changed,
  saving,
  isExpanded,
  onToggleExpand,
  onWorkspacePathChange,
  onAddWorkspace,
  onUpdateWorkspace,
  onDeleteWorkspace,
  onToggleRole,
  onSave,
  onCancel,
}: CompanyWorkspaceCardProps) {
  return (
    <div className="bg-gray-900/50 border border-gray-800 rounded-lg overflow-hidden hover:border-gray-700 transition-colors">
      <button
        onClick={onToggleExpand}
        className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-900/70 transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: company.color }} />
          <div>
            <h2 className="text-lg font-semibold text-white">{company.name}</h2>
            <p className="text-sm text-gray-400">{company.tagline}</p>
          </div>
        </div>
        {isExpanded ? (
          <ChevronUp className="w-5 h-5 text-gray-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-400" />
        )}
      </button>

      {isExpanded && (
        <div className="border-t border-gray-800 px-6 py-6 space-y-6">
          {/* Default workspace */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Default Workspace</label>
            <input
              type="text"
              value={setting.workspacePath || ""}
              onChange={(e) => onWorkspacePathChange(e.target.value)}
              placeholder="e.g., /path/to/workspace (leave empty for system default)"
              className="w-full px-3 py-2 bg-gray-950 border border-gray-700 rounded text-gray-100 placeholder-gray-600 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
            />
            <p className="text-xs text-gray-500 mt-1">
              Fallback workspace for agents without a specific role mapping.
            </p>
          </div>

          {/* Workspace profiles */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-medium text-gray-300">Role-Based Workspaces</label>
              <button
                onClick={onAddWorkspace}
                className="flex items-center gap-1 px-3 py-1.5 text-sm text-amber-500 hover:text-amber-400 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>

            <div className="space-y-4">
              {setting.workspaces.map((workspace, idx) => (
                <WorkspaceProfileEditor
                  key={idx}
                  workspace={workspace}
                  onChange={(profile) => onUpdateWorkspace(idx, profile)}
                  onDelete={() => onDeleteWorkspace(idx)}
                  onToggleRole={(role) => onToggleRole(idx, role)}
                />
              ))}

              {setting.workspaces.length === 0 && (
                <p className="text-sm text-gray-500 py-4 text-center">
                  No workspace profiles yet. Add one to route agents by role.
                </p>
              )}
            </div>
          </div>

          {/* Save/Cancel buttons */}
          <div className="flex gap-2 pt-4 border-t border-gray-800">
            <button
              onClick={onSave}
              disabled={!changed || saving}
              className={`px-4 py-2 text-sm font-medium rounded transition-colors ${
                !changed
                  ? "text-gray-600 cursor-not-allowed"
                  : saving
                  ? "bg-amber-600 text-white"
                  : "bg-amber-500 text-white hover:bg-amber-600"
              }`}
            >
              {saving ? "Saving..." : "Save"}
            </button>
            {changed && (
              <button
                onClick={onCancel}
                className="px-4 py-2 text-sm font-medium text-gray-400 hover:text-gray-200 transition-colors"
              >
                Cancel
              </button>
            )}
          </div>

          {setting.updatedAt && (
            <div className="text-xs text-gray-500">
              Last updated: {new Date(setting.updatedAt).toLocaleString()}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
