"use client";

import { useState } from "react";
import { CompanyId, Feature } from "@/types";
import { COMPANIES } from "@/lib/agents";
import { Workflow } from "lucide-react";

interface Props {
  onFeatureCreated: (feature: Feature) => void;
}

export default function NewFeatureForm({ onFeatureCreated }: Props) {
  const [selectedCompany, setSelectedCompany] = useState<CompanyId>("proterate");
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !goal.trim()) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/features", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId: selectedCompany,
          title: title.trim(),
          goal: goal.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to start feature");

      onFeatureCreated(data as Feature);
      setTitle("");
      setGoal("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start feature. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const company = COMPANIES.find((c) => c.id === selectedCompany)!;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-2">Company</label>
        <div className="flex gap-2">
          {COMPANIES.filter((c) => c.id !== "office").map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCompany(c.id)}
              className="flex-1 py-2 px-3 rounded-lg text-sm font-medium border transition-all"
              style={
                selectedCompany === c.id
                  ? { borderColor: c.color, background: c.color + "20", color: "#fff" }
                  : { borderColor: "#374151", background: "transparent", color: "#9ca3af" }
              }
            >
              {c.name}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-gray-600">{company.tagline}</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1.5">Feature Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Omise payment gateway"
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500 transition-colors"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1.5">Goal</label>
        <textarea
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Describe the feature you want built. PO, UX, dev, and QA agents will work through it in sequence..."
          rows={5}
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500 transition-colors resize-none font-mono text-sm"
          required
        />
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={loading || !title.trim() || !goal.trim()}
        className="w-full flex items-center justify-center gap-2 bg-white text-gray-900 font-semibold py-2.5 rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        <Workflow size={16} />
        {loading ? "Starting..." : "Start Feature Pipeline"}
      </button>
    </form>
  );
}
