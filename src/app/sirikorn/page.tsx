"use client";

import { useCallback, useEffect, useState } from "react";
import { Directive, DirectiveTask } from "@/types";
import NewDirectiveForm from "@/components/NewDirectiveForm";
import DirectiveCard from "@/components/DirectiveCard";
import { Header } from "@/components/Header";
import { RefreshCw, Crown } from "lucide-react";

type EnrichedTask = DirectiveTask & { jobOutput?: string };
type EnrichedDirective = Omit<Directive, "tasks"> & {
  tasks: EnrichedTask[];
  planOutput?: string;
  summaryOutput?: string;
};

export default function SirikornOfficePage() {
  const [directives, setDirectives] = useState<EnrichedDirective[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDirectives = useCallback(async () => {
    const res = await fetch("/api/directives");
    if (res.ok) setDirectives(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchDirectives();
  }, [fetchDirectives]);

  useEffect(() => {
    const hasActive = directives.some((d) => d.status !== "completed" && d.status !== "failed");
    if (!hasActive) return;
    const interval = setInterval(fetchDirectives, 3000);
    return () => clearInterval(interval);
  }, [directives, fetchDirectives]);

  function handleDirectiveCreated(directive: Directive) {
    setDirectives((prev) => [{ ...directive, tasks: directive.tasks }, ...prev]);
  }

  async function handleDelete(id: string) {
    await fetch(`/api/directives/${id}`, { method: "DELETE" });
    setDirectives((prev) => prev.filter((d) => d.id !== id));
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        breadcrumb="Sirikorn's Office"
        actions={
          <button
            onClick={fetchDirectives}
            className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-800 transition-colors"
            title="Refresh"
          >
            <RefreshCw size={15} />
          </button>
        }
      />

      <div className="max-w-7xl mx-auto w-full px-6 py-8 flex-1 flex gap-8">
        <aside className="w-96 shrink-0">
          <div className="sticky top-24">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">New Directive</h2>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <NewDirectiveForm onDirectiveCreated={handleDirectiveCreated} />
            </div>
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
              Directives ({directives.length})
            </h2>
          </div>

          {loading ? (
            <div className="text-center py-20 text-gray-600">Loading...</div>
          ) : directives.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="space-y-3">
              {directives.map((directive) => (
                <DirectiveCard key={directive.id} directive={directive} onDelete={handleDelete} />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-24 text-gray-600">
      <Crown size={40} className="mx-auto mb-4 opacity-30" />
      <p className="text-lg font-medium text-gray-500">No directives yet</p>
      <p className="text-sm mt-1">
        Describe what you want done using the panel on the left — Sirikorn will plan it, delegate sub-tasks across
        companies, and report back
      </p>
    </div>
  );
}
