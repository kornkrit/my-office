"use client";

import { useState } from "react";
import { AgentRole, CompanyId, Job } from "@/types";
import { COMPANIES } from "@/lib/agents";
import { useAgentsContext } from "./AgentsProvider";
import AgentCard from "./AgentCard";
import { Send } from "lucide-react";

interface Props {
  onJobCreated: (job: Job) => void;
}

export default function NewJobForm({ onJobCreated }: Props) {
  const { agentsByCompany, getAgent } = useAgentsContext();
  const [selectedCompany, setSelectedCompany] = useState<CompanyId>("proterate");
  const [selectedRole, setSelectedRole] = useState<AgentRole>("coder");
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleCompanyChange(companyId: CompanyId) {
    setSelectedCompany(companyId);
    const firstRole = agentsByCompany(companyId)[0]?.role;
    if (firstRole) setSelectedRole(firstRole);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !prompt.trim()) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId: selectedCompany,
          agentRole: selectedRole,
          title: title.trim(),
          prompt: prompt.trim(),
        }),
      });

      if (!res.ok) throw new Error("Failed to create job");
      const job: Job = await res.json();
      onJobCreated(job);
      setTitle("");
      setPrompt("");
    } catch {
      setError("Failed to create job. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const companyAgents = agentsByCompany(selectedCompany);
  const selectedAgent = getAgent(selectedCompany, selectedRole);
  const company = COMPANIES.find((c) => c.id === selectedCompany)!;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Company selector */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-2">Company</label>
        <div className="flex gap-2">
          {COMPANIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => handleCompanyChange(c.id)}
              className="flex-1 py-2 px-3 rounded-lg text-sm font-medium border transition-all"
              style={
                selectedCompany === c.id
                  ? {
                      borderColor: c.color,
                      background: c.color + "20",
                      color: "#fff",
                    }
                  : {
                      borderColor: "#374151",
                      background: "transparent",
                      color: "#9ca3af",
                    }
              }
            >
              {c.name}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-gray-600">{company.tagline}</p>
      </div>

      {/* Agent role selector */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-3">Select Agent</label>
        {companyAgents.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {companyAgents.map((a) => (
              <AgentCard
                key={a.id}
                agent={a}
                selected={selectedRole === a.role}
                onClick={() => setSelectedRole(a.role)}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-600">
            {company.name} has no agents yet. Add one from the Agents page.
          </p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1.5">Job Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Parse CSV files utility"
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500 transition-colors"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1.5">Task Prompt</label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={selectedAgent?.placeholder ?? "Describe the task..."}
          rows={5}
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500 transition-colors resize-none font-mono text-sm"
          required
        />
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={loading || !title.trim() || !prompt.trim() || !selectedAgent}
        className="w-full flex items-center justify-center gap-2 bg-white text-gray-900 font-semibold py-2.5 rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        <Send size={16} />
        {loading ? "Creating..." : "Create Job"}
      </button>
    </form>
  );
}
