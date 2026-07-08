"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AgentDefinition, CompanyId } from "@/types";

interface AgentsContextValue {
  agents: AgentDefinition[];
  loading: boolean;
  refresh: () => Promise<void>;
  getAgent: (companyId: CompanyId, role: string) => AgentDefinition | undefined;
  agentsByCompany: (companyId: CompanyId) => AgentDefinition[];
}

const AgentsContext = createContext<AgentsContextValue | null>(null);

export function AgentsProvider({ children }: { children: React.ReactNode }) {
  const [agents, setAgents] = useState<AgentDefinition[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/agents");
    if (res.ok) setAgents(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const getAgent = useCallback(
    (companyId: CompanyId, role: string) => agents.find((a) => a.companyId === companyId && a.role === role),
    [agents]
  );

  const agentsByCompany = useCallback(
    (companyId: CompanyId) => agents.filter((a) => a.companyId === companyId),
    [agents]
  );

  return (
    <AgentsContext.Provider value={{ agents, loading, refresh, getAgent, agentsByCompany }}>
      {children}
    </AgentsContext.Provider>
  );
}

export function useAgentsContext(): AgentsContextValue {
  const ctx = useContext(AgentsContext);
  if (!ctx) throw new Error("useAgentsContext must be used within AgentsProvider");
  return ctx;
}
