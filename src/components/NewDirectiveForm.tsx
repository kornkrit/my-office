"use client";

import { useState } from "react";
import { Directive } from "@/types";
import { Crown } from "lucide-react";

interface Props {
  onDirectiveCreated: (directive: Directive) => void;
}

export default function NewDirectiveForm({ onDirectiveCreated }: Props) {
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
      const res = await fetch("/api/directives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), goal: goal.trim() }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to start directive");

      onDirectiveCreated(data as Directive);
      setTitle("");
      setGoal("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start directive. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1.5">Directive Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Q3 cross-company push"
          className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500 transition-colors"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1.5">Chairman&apos;s Request</label>
        <textarea
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Describe what you want done. Sirikorn will break it down and delegate sub-tasks across Proterate, ProterateX, and Trader, then report back..."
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
        <Crown size={16} />
        {loading ? "Briefing Sirikorn..." : "Send to Sirikorn"}
      </button>
    </form>
  );
}
