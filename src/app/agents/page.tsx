"use client";

import { useState } from "react";
import { AgentDefinition, CompanyId } from "@/types";
import { COMPANIES } from "@/lib/agents";
import { useAgentsContext } from "@/components/AgentsProvider";
import AgentCard from "@/components/AgentCard";
import AgentForm from "@/components/AgentForm";
import { Header } from "@/components/Header";
import { CompanyFilterPills } from "@/components/CompanyFilterPills";
import { DeleteAgentDialog } from "@/components/DeleteAgentDialog";
import { BotIcon, Plus } from "lucide-react";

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
      <Header breadcrumb="Agents" />

      <main className="max-w-7xl mx-auto w-full px-6 py-8 flex-1">
        <div className="flex items-center justify-between mb-6">
          <CompanyFilterPills active={activeCompany} onSelect={(id) => setActiveCompany(id as CompanyId)} />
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
        <DeleteAgentDialog
          agent={deletingAgent}
          deleting={deleting}
          onCancel={() => setDeletingAgent(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}
