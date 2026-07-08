"use client";

import { useCallback, useEffect, useState } from "react";
import { Feature, FeatureStage, CompanyId } from "@/types";
import NewFeatureForm from "@/components/NewFeatureForm";
import FeatureCard from "@/components/FeatureCard";
import { Header } from "@/components/Header";
import { CompanyFilterPills, ALL_COMPANIES } from "@/components/CompanyFilterPills";
import { RefreshCw, Workflow } from "lucide-react";

type EnrichedFeature = Omit<Feature, "stages"> & { stages: (FeatureStage & { jobOutput?: string })[] };

export default function FeaturesPage() {
  const [features, setFeatures] = useState<EnrichedFeature[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCompany, setActiveCompany] = useState<CompanyId | typeof ALL_COMPANIES>(ALL_COMPANIES);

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
    activeCompany === ALL_COMPANIES ? features : features.filter((f) => f.companyId === activeCompany);

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        breadcrumb="Features"
        actions={
          <button
            onClick={fetchFeatures}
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

          <div className="mb-4">
            <CompanyFilterPills
              active={activeCompany}
              onSelect={(id) => setActiveCompany(id as CompanyId | typeof ALL_COMPANIES)}
              includeAll
              excludeOffice
            />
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
