"use client";

import { useEffect, useState } from "react";
import { AgentDefinition, CompanyId, DepartmentId } from "@/types";
import { AGENT_COLORS, COMPANIES, DEPARTMENTS } from "@/lib/agents";
import { X } from "lucide-react";

const SWATCH_HEX: Record<string, string> = {
  blue: "#3B82F6",
  purple: "#A855F7",
  green: "#22C55E",
  orange: "#F97316",
  pink: "#EC4899",
  gold: "#F59E0B",
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

interface Props {
  agent?: AgentDefinition; // present when editing
  defaultCompanyId?: CompanyId;
  onSaved: (agent: AgentDefinition) => void;
  onCancel: () => void;
}

export default function AgentForm({ agent, defaultCompanyId, onSaved, onCancel }: Props) {
  const isEditing = !!agent;
  const [companyId, setCompanyId] = useState<CompanyId>(agent?.companyId ?? defaultCompanyId ?? COMPANIES[0].id);
  const company = COMPANIES.find((c) => c.id === companyId)!;
  const [department, setDepartment] = useState<DepartmentId>(agent?.department ?? company.departments[0]);
  const [name, setName] = useState(agent?.name ?? "");
  const [role, setRole] = useState(agent?.role ?? "");
  const [roleManuallyEdited, setRoleManuallyEdited] = useState(isEditing);
  const [icon, setIcon] = useState(agent?.icon ?? "🤖");
  const [color, setColor] = useState(agent?.color ?? AGENT_COLORS[0]);
  const [description, setDescription] = useState(agent?.description ?? "");
  const [systemPrompt, setSystemPrompt] = useState(agent?.systemPrompt ?? "");
  const [placeholder, setPlaceholder] = useState(agent?.placeholder ?? "");
  const [workspacePath, setWorkspacePath] = useState(agent?.workspacePath ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!company.departments.includes(department)) {
      setDepartment(company.departments[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  function handleNameChange(value: string) {
    setName(value);
    if (!roleManuallyEdited) setRole(slugify(value));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const body = {
      companyId,
      department,
      name: name.trim(),
      role: role.trim(),
      icon: icon.trim(),
      color,
      description: description.trim(),
      systemPrompt: systemPrompt.trim(),
      placeholder: placeholder.trim(),
      workspacePath: workspacePath.trim() || null,
    };

    try {
      const res = await fetch(isEditing ? `/api/agents/${agent!.id}` : "/api/agents", {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to save agent");
      }
      const saved: AgentDefinition = await res.json();
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save agent");
    } finally {
      setLoading(false);
    }
  }

  const valid = name.trim() && role.trim() && icon.trim() && description.trim() && systemPrompt.trim() && placeholder.trim();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-gray-900 border border-gray-800 rounded-xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-white">{isEditing ? "Edit Agent" : "Add Agent"}</h2>
          <button onClick={onCancel} className="p-1.5 rounded-lg text-gray-500 hover:text-gray-200 hover:bg-gray-800">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Company</label>
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value as CompanyId)}
              className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-gray-500"
            >
              {COMPANIES.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Department</label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value as DepartmentId)}
              className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-gray-500"
            >
              {company.departments.map((d) => (
                <option key={d} value={d}>{DEPARTMENTS[d].name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1.5">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Designer"
                className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-gray-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1.5">Icon</label>
              <input
                type="text"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="w-16 bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-white text-center text-lg focus:outline-none focus:border-gray-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">
              Role slug {isEditing && <span className="text-gray-600">(locked — used by existing jobs)</span>}
            </label>
            <input
              type="text"
              value={role}
              onChange={(e) => {
                setRoleManuallyEdited(true);
                setRole(e.target.value);
              }}
              disabled={isEditing}
              className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-gray-500 disabled:opacity-50 disabled:cursor-not-allowed font-mono text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Color</label>
            <div className="flex gap-2">
              {AGENT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${color === c ? "border-white scale-110" : "border-transparent opacity-70"}`}
                  style={{ background: SWATCH_HEX[c] }}
                  title={c}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="One line shown on the agent card"
              className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-gray-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">
              Workspace path <span className="text-gray-600">(optional — overrides company&apos;s repo path)</span>
            </label>
            <input
              type="text"
              value={workspacePath}
              onChange={(e) => setWorkspacePath(e.target.value)}
              placeholder="/Users/you/Workspace/some-repo"
              className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-gray-500 font-mono text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">System Prompt</label>
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              rows={6}
              className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-gray-500 resize-none font-mono text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Job prompt placeholder</label>
            <textarea
              value={placeholder}
              onChange={(e) => setPlaceholder(e.target.value)}
              rows={2}
              className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-gray-500 resize-none text-sm"
              required
            />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-2.5 rounded-lg border border-gray-700 text-gray-300 hover:bg-gray-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !valid}
              className="flex-1 bg-white text-gray-900 font-semibold py-2.5 rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? "Saving..." : isEditing ? "Save changes" : "Create agent"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
