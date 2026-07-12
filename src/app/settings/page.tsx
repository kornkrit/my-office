"use client";

import { useEffect, useState } from "react";
import { COMPANIES } from "@/lib/agents";
import { Header } from "@/components/Header";
import { CompanyWorkspaceCard } from "@/components/settings/CompanyWorkspaceCard";
import { AutonomyCard } from "@/components/settings/AutonomyCard";
import { SettingsInfoBox } from "@/components/settings/SettingsInfoBox";
import { WorkspaceProfile, CompanySetting } from "@/components/settings/types";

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
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950">
        <Header breadcrumb="Settings" />
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="animate-pulse text-gray-400">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950">
      <Header breadcrumb="Settings" />

      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <AutonomyCard />

          <div className="space-y-6">
            {COMPANIES.map((company) => {
              const setting = edited.get(company.id);
              if (!setting) return null;

              return (
                <CompanyWorkspaceCard
                  key={company.id}
                  company={company}
                  setting={setting}
                  changed={hasChanged(company.id)}
                  saving={saving === company.id}
                  isExpanded={expandedCompany === company.id}
                  onToggleExpand={() =>
                    setExpandedCompany(expandedCompany === company.id ? null : company.id)
                  }
                  onWorkspacePathChange={(value) => updateWorkspacePath(company.id, value)}
                  onAddWorkspace={() => addWorkspace(company.id)}
                  onUpdateWorkspace={(idx, profile) =>
                    updateWorkspaceProfile(company.id, idx, profile)
                  }
                  onDeleteWorkspace={(idx) => deleteWorkspace(company.id, idx)}
                  onToggleRole={(idx, role) => toggleRole(company.id, idx, role)}
                  onSave={() => handleSave(company.id)}
                  onCancel={() => {
                    const current = allSettings.get(company.id);
                    if (current) {
                      setEdited((prev) => new Map(prev).set(company.id, { ...current }));
                    }
                  }}
                />
              );
            })}
          </div>

          <SettingsInfoBox />
        </div>
      </main>
    </div>
  );
}
