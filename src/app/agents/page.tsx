"use client";

import { useState } from "react";
import Link from "next/link";
import { AgentDefinition, CompanyId } from "@/types";
import { COMPANIES } from "@/lib/agents";
import { useAgentsContext } from "@/components/AgentsProvider";
import AgentCard from "@/components/AgentCard";
import AgentForm from "@/components/AgentForm";
import { BotIcon, Building2, LayoutDashboard, Plus, Workflow, Crown } from "lucide-react";

export default function AgentsPage() {
  const { agentsByCompany, loading, refresh } = useAgentsContext();
  const [activeCompany, setActiveCompany] = useState<CompanyId>(COMPANIES[0].id);
  const [formOpen, setFormOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentDefinition | null>(null);
  const [deletingAgent, setDeletingAgent] = useState<AgentDefinition | null>(null);
  const [deleting, setDeleting] = useState(false);

  const agents = agentsByCompany(activeCompany);

  function openCreate() {
    setEditingAgent(null);
    setFormOpen(true);
  }

  function openEdit(agent: AgentDefinition) {
    setEditingAgent(agent);
    setFormOpen(true);
  }

  async function handleSaved() {
    setFormOpen(false);
    setEditingAgent(null);
    await refresh();
  }

  async function confirmDelete() {
    if (!deletingAgent) return;
    setDeleting(true);
    await fetch(`/api/agents/${deletingAgent.id}`, { method: "DELETE" });
    setDeleting(false);
    setDeletingAgent(null);
    await refresh();
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
              <BotIcon size={18} className="text-white" />
            </div>
            <span className="font-semibold text-white text-lg">AI Agent Office</span>
            <span className="text-gray-600 text-sm ml-1">/ Agents</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <Link
              href="/"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors"
            >
              <LayoutDashboard size={14} />
              Dashboard
            </Link>
            <Link
              href="/office"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors"
            >
              <Building2 size={14} />
              Office
            </Link>
            <Link
              href="/features"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors"
            >
              <Workflow size={14} />
              Features
            </Link>
            <Link
              href="/sirikorn"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors"
            >
              <Crown size={14} />
              Sirikorn
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto w-full px-6 py-8 flex-1">
        <div className="flex items-center justify-between mb-6">
          <div className="flex flex-wrap gap-2">
            {COMPANIES.map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveCompany(c.id)}
                className="px-3 py-1.5 rounded-full text-xs font-medium transition-all border"
                style={
                  activeCompany === c.id
                    ? { background: c.color + "30", color: c.color, borderColor: c.color + "60" }
                    : { background: c.color + "10", color: c.color + "bb", borderColor: c.color + "25" }
                }
              >
                {c.name}
              </button>
            ))}
          </div>
          <button
            onClick={openCreate}
            className="flex items-center gap-2 bg-white text-gray-900 font-semibold px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors text-sm"
          >
            <Plus size={16} />
            Add Agent
          </button>
        </div>

        {loading ? (
          <div className="text-center py-20 text-gray-600">Loading...</div>
        ) : agents.length === 0 ? (
          <div className="text-center py-24 text-gray-600">
            <BotIcon size={40} className="mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium text-gray-500">No agents yet</p>
            <p className="text-sm mt-1">Add the first agent for this company</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {agents.map((agent) => (
              <AgentCard
                key={agent.id}
                agent={agent}
                selected={false}
                onClick={() => openEdit(agent)}
                onEdit={() => openEdit(agent)}
                onDelete={() => setDeletingAgent(agent)}
              />
            ))}
          </div>
        )}
      </main>

      {formOpen && (
        <AgentForm
          agent={editingAgent ?? undefined}
          defaultCompanyId={activeCompany}
          onSaved={handleSaved}
          onCancel={() => {
            setFormOpen(false);
            setEditingAgent(null);
          }}
        />
      )}

      {deletingAgent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-gray-900 border border-gray-800 rounded-xl p-6">
            <h3 className="text-white font-semibold mb-2">Delete {deletingAgent.name}?</h3>
            <p className="text-sm text-gray-400 mb-5">
              This removes the agent from {COMPANIES.find((c) => c.id === deletingAgent.companyId)?.name}. Past jobs
              that used it will keep their history but can&apos;t be re-run with it.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeletingAgent(null)}
                className="flex-1 py-2 rounded-lg border border-gray-700 text-gray-300 hover:bg-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="flex-1 bg-red-500/90 text-white font-medium py-2 rounded-lg hover:bg-red-500 disabled:opacity-50 transition-colors"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
