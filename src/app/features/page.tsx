"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Feature, FeatureStage, CompanyId } from "@/types";
import { COMPANIES } from "@/lib/agents";
import NewFeatureForm from "@/components/NewFeatureForm";
import FeatureCard from "@/components/FeatureCard";
import { BotIcon, RefreshCw, LayoutDashboard, Workflow, Crown } from "lucide-react";

type EnrichedFeature = Omit<Feature, "stages"> & { stages: (FeatureStage & { jobOutput?: string })[] };

export default function FeaturesPage() {
  const [features, setFeatures] = useState<EnrichedFeature[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCompany, setActiveCompany] = useState<CompanyId | "__all__">("__all__");

  const fetchFeatures = useCallback(async () => {
    const res = await fetch("/api/features");
    if (res.ok) setFeatures(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchFeatures();
  }, [fetchFeatures]);

  useEffect(() => {
    const hasActive = features.some((f) => f.status === "in_progress");
    if (!hasActive) return;
    const interval = setInterval(fetchFeatures, 3000);
    return () => clearInterval(interval);
  }, [features, fetchFeatures]);

  function handleFeatureCreated(feature: Feature) {
    setFeatures((prev) => [{ ...feature, stages: feature.stages }, ...prev]);
  }

  async function handleDelete(id: string) {
    await fetch(`/api/features/${id}`, { method: "DELETE" });
    setFeatures((prev) => prev.filter((f) => f.id !== id));
  }

  const visibleFeatures =
    activeCompany === "__all__" ? features : features.filter((f) => f.companyId === activeCompany);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
              <BotIcon size={18} className="text-white" />
            </div>
            <span className="font-semibold text-white text-lg">AI Agent Office</span>
            <span className="text-gray-600 text-sm ml-1">/ Features</span>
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
              href="/sirikorn"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors"
            >
              <Crown size={14} />
              Sirikorn
            </Link>
            <button
              onClick={fetchFeatures}
              className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-800 transition-colors"
              title="Refresh"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto w-full px-6 py-8 flex-1 flex gap-8">
        <aside className="w-96 shrink-0">
          <div className="sticky top-24">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">New Feature</h2>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <NewFeatureForm onFeatureCreated={handleFeatureCreated} />
            </div>
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
              Feature Pipelines ({visibleFeatures.length})
            </h2>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            <button
              onClick={() => setActiveCompany("__all__")}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                activeCompany === "__all__" ? "bg-white text-gray-900" : "bg-gray-800 text-gray-400 hover:text-gray-200"
              }`}
            >
              All companies
            </button>
            {COMPANIES.filter((c) => c.id !== "office").map((c) => {
              const isActive = activeCompany === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveCompany(c.id)}
                  className="px-3 py-1 rounded-full text-xs font-medium transition-all border"
                  style={
                    isActive
                      ? { background: c.color + "30", color: c.color, borderColor: c.color + "60" }
                      : { background: c.color + "10", color: c.color + "bb", borderColor: c.color + "25" }
                  }
                >
                  {c.name}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="text-center py-20 text-gray-600">Loading...</div>
          ) : visibleFeatures.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="space-y-3">
              {visibleFeatures.map((feature) => (
                <FeatureCard key={feature.id} feature={feature} onDelete={handleDelete} />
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
      <Workflow size={40} className="mx-auto mb-4 opacity-30" />
      <p className="text-lg font-medium text-gray-500">No feature pipelines yet</p>
      <p className="text-sm mt-1">Describe a feature goal using the panel on the left — PO, UX, dev, and QA agents will work it end to end</p>
    </div>
  );
}
