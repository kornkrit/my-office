"use client";

import { useEffect, useState } from "react";
import { Crown, Loader2 } from "lucide-react";

const KEY = "sirikorn_autonomy_enabled";

/**
 * Toggles Sirikorn's autonomous check-in mode via the generic /api/settings
 * key/value store. When on, the scheduler lets her wake up during Bangkok office
 * hours (gated by interval + daily cap in sirikornAutonomy.ts) and delegate work
 * on her own — no human prompt required.
 */
export function AutonomyCard() {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/settings?key=${KEY}`)
      .then((r) => r.json())
      .then((d) => setEnabled(d.value === "true"))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function toggle() {
    const next = !enabled;
    setEnabled(next);
    setSaving(true);
    try {
      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: KEY, value: next ? "true" : "false" }),
      });
    } catch {
      setEnabled(!next); // revert on failure
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.03] p-6 mb-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-500/15 flex items-center justify-center shrink-0">
            <Crown size={18} className="text-amber-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold flex items-center gap-2">
              Sirikorn Autonomous Mode
              {loading && <Loader2 size={14} className="animate-spin text-gray-500" />}
            </h3>
            <p className="text-sm text-gray-400 mt-1 max-w-xl">
              When on, Sirikorn wakes up on her own during office hours (8am–6pm, Mon–Fri,
              Bangkok), decides what&apos;s worth doing, and delegates tasks to your agents with
              no human prompt. Bounded by a minimum interval and a daily check-in cap; within a
              check-in she may delegate as much as she judges worthwhile.
            </p>
            <p className="text-xs mt-2 font-medium" style={{ color: enabled ? "#fbbf24" : "#6b7280" }}>
              {enabled ? "● Active — she can start work on her own" : "○ Off — she only acts on your directives"}
            </p>
          </div>
        </div>

        <button
          onClick={toggle}
          disabled={loading || saving}
          role="switch"
          aria-checked={enabled}
          className={`relative shrink-0 w-12 h-7 rounded-full transition-colors disabled:opacity-50 ${
            enabled ? "bg-amber-500" : "bg-gray-700"
          }`}
        >
          <span
            className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${
              enabled ? "translate-x-5" : ""
            }`}
          />
        </button>
      </div>
    </div>
  );
}
