"use client";

import { Trash2 } from "lucide-react";
import { WorkspaceProfile, COMMON_ROLES } from "./types";

interface WorkspaceProfileEditorProps {
  workspace: WorkspaceProfile;
  onChange: (profile: WorkspaceProfile) => void;
  onDelete: () => void;
  onToggleRole: (role: string) => void;
}

export function WorkspaceProfileEditor({
  workspace,
  onChange,
  onDelete,
  onToggleRole,
}: WorkspaceProfileEditorProps) {
  return (
    <div className="bg-gray-950/50 border border-gray-800 rounded p-4 space-y-3">
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="text-xs font-medium text-gray-400 block mb-1">Name</label>
          <input
            type="text"
            value={workspace.name}
            onChange={(e) => onChange({ ...workspace, name: e.target.value })}
            placeholder="e.g., Frontend, Backend"
            className="w-full px-2 py-1.5 bg-gray-900 border border-gray-700 rounded text-sm text-gray-100 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
          />
        </div>
        <button
          onClick={onDelete}
          className="px-2 py-1.5 text-gray-500 hover:text-red-400 transition-colors self-end"
          title="Delete workspace"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div>
        <label className="text-xs font-medium text-gray-400 block mb-1">Path</label>
        <input
          type="text"
          value={workspace.path}
          onChange={(e) => onChange({ ...workspace, path: e.target.value })}
          placeholder="e.g., /path/to/repo"
          className="w-full px-2 py-1.5 bg-gray-900 border border-gray-700 rounded text-sm text-gray-100 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-gray-400 block mb-2">Assign to Roles</label>
        <div className="grid grid-cols-3 gap-2">
          {COMMON_ROLES.map((role) => (
            <button
              key={role}
              onClick={() => onToggleRole(role)}
              className={`px-2 py-1.5 text-xs rounded font-medium transition-colors ${
                workspace.roles?.includes(role)
                  ? "bg-amber-600/30 text-amber-300 border border-amber-600/50"
                  : "bg-gray-900 text-gray-400 border border-gray-700 hover:border-gray-600"
              }`}
            >
              {role}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Click roles to assign them to this workspace. Agents with assigned roles will automatically use this path.
        </p>
      </div>
    </div>
  );
}
