"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { COMPANIES } from "@/lib/agents";
import { Settings, LayoutDashboard, Plus, Trash2, ChevronDown, ChevronUp } from "lucide-react";

type WorkspaceProfile = {
  name: string;
  path: string;
  roles?: string[];
};

type CompanySetting = {
  companyId: string;
  workspacePath: string | null;
  workspaces: WorkspaceProfile[];
  createdAt: string;
  updatedAt: string;
};

export default function SettingsPage() {
  const [allSettings, setAllSettings] = useState<Map<string, CompanySetting>>(new Map());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [expandedCompany, setExpandedCompany] = useState<string | null>(null);
  const [edited, setEdited] = useState<Map<string, CompanySetting>>(new Map());

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      const res = await fetch("/api/company-settings");
      if (!res.ok) {
        throw new Error(`API returned ${res.status}`);
      }
      const data: CompanySetting[] = await res.json();
      const settingsMap = new Map(data.map((s) => [s.companyId, s]));
      const editedMap = new Map(data.map((s) => [s.companyId, { ...s }]));
      setAllSettings(settingsMap);
      setEdited(editedMap);
    } catch (err) {
      console.error("Failed to load settings:", err);
      const defaultMap = new Map(
        COMPANIES.map((company) => [
          company.id,
          {
            companyId: company.id,
            workspacePath: null,
            workspaces: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          } as CompanySetting,
        ])
      );
      setAllSettings(defaultMap);
      setEdited(defaultMap);
    } finally {
      setLoading(false);
    }
  }

  async function handleSave(companyId: string) {
    setSaving(companyId);
    try {
      const setting = edited.get(companyId);
      if (!setting) return;

      const res = await fetch(`/api/company-settings/${companyId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspacePath: setting.workspacePath,
          workspaces: setting.workspaces,
        }),
      });

      if (res.ok) {
        const updated: CompanySetting = await res.json();
        setAllSettings((prev) => new Map(prev).set(companyId, updated));
        setEdited((prev) => new Map(prev).set(companyId, updated));
      }
    } catch (err) {
      console.error("Failed to save setting:", err);
    } finally {
      setSaving(null);
    }
  }

  function hasChanged(companyId: string): boolean {
    const current = allSettings.get(companyId);
    const edited_ = edited.get(companyId);
    if (!current || !edited_) return false;
    return JSON.stringify(current) !== JSON.stringify(edited_);
  }

  function updateWorkspacePath(companyId: string, value: string) {
    const setting = edited.get(companyId);
    if (!setting) return;
    const updated = { ...setting, workspacePath: value || null };
    setEdited((prev) => new Map(prev).set(companyId, updated));
  }

  function updateWorkspaceProfile(
    companyId: string,
    index: number,
    profile: WorkspaceProfile
  ) {
    const setting = edited.get(companyId);
    if (!setting) return;
    const workspaces = [...setting.workspaces];
    workspaces[index] = profile;
    const updated = { ...setting, workspaces };
    setEdited((prev) => new Map(prev).set(companyId, updated));
  }

  function deleteWorkspace(companyId: string, index: number) {
    const setting = edited.get(companyId);
    if (!setting) return;
    const workspaces = setting.workspaces.filter((_, i) => i !== index);
    const updated = { ...setting, workspaces };
    setEdited((prev) => new Map(prev).set(companyId, updated));
  }

  function addWorkspace(companyId: string) {
    const setting = edited.get(companyId);
    if (!setting) return;
    const workspaces = [
      ...setting.workspaces,
      { name: "New Workspace", path: "", roles: [] },
    ];
    const updated = { ...setting, workspaces };
    setEdited((prev) => new Map(prev).set(companyId, updated));
  }

  function toggleRole(companyId: string, workspaceIndex: number, role: string) {
    const setting = edited.get(companyId);
    if (!setting) return;

    const workspaces = [...setting.workspaces];
    const workspace = workspaces[workspaceIndex];
    const roles = [...(workspace.roles || [])];
    const idx = roles.indexOf(role);
    if (idx > -1) {
      roles.splice(idx, 1);
    } else {
      roles.push(role);
    }

    workspaces[workspaceIndex] = {
      ...workspace,
      roles: roles.length > 0 ? roles : undefined,
    };

    const updated = { ...setting, workspaces };
    setEdited((prev) => new Map(prev).set(companyId, updated));
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950">
        <div className="max-w-5xl mx-auto px-6 py-12">
          <div className="animate-pulse text-gray-400">Loading...</div>
        </div>
      </div>
    );
  }

  const commonRoles = ["po", "ux", "design", "eng", "backend", "frontend", "qa", "marketing", "research"];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950">
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Settings className="w-6 h-6 text-amber-500" />
            <h1 className="text-2xl font-bold text-white">Company Settings</h1>
          </div>
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <div className="max-w-5xl mx-auto px-6 py-12">
          <div className="space-y-6">
            {COMPANIES.map((company) => {
              const setting = edited.get(company.id);
              if (!setting) return null;

              const changed = hasChanged(company.id);
              const isExpanded = expandedCompany === company.id;

              return (
                <div
                  key={company.id}
                  className="bg-gray-900/50 border border-gray-800 rounded-lg overflow-hidden hover:border-gray-700 transition-colors"
                >
                  <button
                    onClick={() =>
                      setExpandedCompany(isExpanded ? null : company.id)
                    }
                    className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-900/70 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: company.color }}
                      />
                      <div>
                        <h2 className="text-lg font-semibold text-white">
                          {company.name}
                        </h2>
                        <p className="text-sm text-gray-400">
                          {company.tagline}
                        </p>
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
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Default Workspace
                        </label>
                        <input
                          type="text"
                          value={setting.workspacePath || ""}
                          onChange={(e) =>
                            updateWorkspacePath(company.id, e.target.value)
                          }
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
                          <label className="block text-sm font-medium text-gray-300">
                            Role-Based Workspaces
                          </label>
                          <button
                            onClick={() => addWorkspace(company.id)}
                            className="flex items-center gap-1 px-3 py-1.5 text-sm text-amber-500 hover:text-amber-400 transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                            Add
                          </button>
                        </div>

                        <div className="space-y-4">
                          {setting.workspaces.map((workspace, idx) => (
                            <div
                              key={idx}
                              className="bg-gray-950/50 border border-gray-800 rounded p-4 space-y-3"
                            >
                              <div className="flex gap-3">
                                <div className="flex-1">
                                  <label className="text-xs font-medium text-gray-400 block mb-1">
                                    Name
                                  </label>
                                  <input
                                    type="text"
                                    value={workspace.name}
                                    onChange={(e) =>
                                      updateWorkspaceProfile(company.id, idx, {
                                        ...workspace,
                                        name: e.target.value,
                                      })
                                    }
                                    placeholder="e.g., Frontend, Backend"
                                    className="w-full px-2 py-1.5 bg-gray-900 border border-gray-700 rounded text-sm text-gray-100 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
                                  />
                                </div>
                                <button
                                  onClick={() => deleteWorkspace(company.id, idx)}
                                  className="px-2 py-1.5 text-gray-500 hover:text-red-400 transition-colors self-end"
                                  title="Delete workspace"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>

                              <div>
                                <label className="text-xs font-medium text-gray-400 block mb-1">
                                  Path
                                </label>
                                <input
                                  type="text"
                                  value={workspace.path}
                                  onChange={(e) =>
                                    updateWorkspaceProfile(company.id, idx, {
                                      ...workspace,
                                      path: e.target.value,
                                    })
                                  }
                                  placeholder="e.g., /path/to/repo"
                                  className="w-full px-2 py-1.5 bg-gray-900 border border-gray-700 rounded text-sm text-gray-100 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
                                />
                              </div>

                              <div>
                                <label className="text-xs font-medium text-gray-400 block mb-2">
                                  Assign to Roles
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                  {commonRoles.map((role) => (
                                    <button
                                      key={role}
                                      onClick={() =>
                                        toggleRole(company.id, idx, role)
                                      }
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
                          onClick={() => handleSave(company.id)}
                          disabled={!changed || saving === company.id}
                          className={`px-4 py-2 text-sm font-medium rounded transition-colors ${
                            !changed
                              ? "text-gray-600 cursor-not-allowed"
                              : saving === company.id
                              ? "bg-amber-600 text-white"
                              : "bg-amber-500 text-white hover:bg-amber-600"
                          }`}
                        >
                          {saving === company.id ? "Saving..." : "Save"}
                        </button>
                        {changed && (
                          <button
                            onClick={() => {
                              const current = allSettings.get(company.id);
                              if (current) {
                                setEdited(
                                  (prev) =>
                                    new Map(prev).set(company.id, { ...current })
                                );
                              }
                            }}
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
            })}
          </div>

          <div className="mt-12 p-4 bg-blue-950/30 border border-blue-900/50 rounded-lg">
            <h3 className="text-sm font-semibold text-blue-200 mb-2">
              💡 How it works
            </h3>
            <ul className="text-sm text-blue-100/70 space-y-1">
              <li>
                • <strong>Default Workspace:</strong> Used by agents without a specific role mapping
              </li>
              <li>
                • <strong>Role-Based Workspaces:</strong> Map agent roles to specific paths (e.g., frontend agents use FE repo, backend agents use BE repo)
              </li>
              <li>
                • <strong>Priority:</strong> Agent's own path → Role-based workspace → Default workspace → System directory
              </li>
              <li>
                • <strong>Use case:</strong> Proterate has separate FE and BE repos — assign "fe", "ux" roles to FE workspace, "backend", "eng" roles to BE workspace
              </li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
