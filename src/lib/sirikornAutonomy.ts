import {
  getSetting,
  setSetting,
  getSettingAsBoolean,
  createJob,
} from "./db";
import { isWithinWorkingHours, isWorkingDay } from "./workingHours";
import { buildCheckinPrompt, SIRIKORN_CHECKIN_TITLE } from "./sirikornTools";
import { v4 as uuid } from "uuid";
import type { Job } from "@/types";

/**
 * Sirikorn's autonomous check-in system.
 *
 * Lets Sirikorn originate work on her own schedule with no human prompt. When the
 * gates below pass, she runs a single tool-armed check-in job (see sirikornTools.ts):
 * she inspects the org and delegates whatever she judges worthwhile, directly via
 * her tools — no JSON to parse, no second "then create it" step. That single-step
 * design also removes the old re-fire hazard where a completed judgment job could be
 * re-processed every scheduler tick.
 *
 * Cost controls:
 * 1. **Kill switch** (opt-in): sirikorn_autonomy_enabled must be "true" (default false)
 * 2. **Working hours**: 24/7 by default (see workingHours.ts) — pacing is left to
 *    the interval + daily cap below, which are aligned to Claude's usage window
 * 3. **Minimum interval**: at most one check-in per MIN_INTERVAL_MS (default 5h,
 *    ~one session per Claude rolling usage window)
 * 4. **Daily cap**: at most MAX_CHECKINS_PER_DAY check-ins per calendar day (default 5)
 *
 * Per check-in, Sirikorn may delegate as much as she judges worthwhile (unbounded);
 * the daily cap + working hours are the spend ceiling.
 */

const SIRIKORN_COMPANY = "office";
const SIRIKORN_ROLE = "sirikorn";

// Paced to Claude's ~5-hour rolling usage window: one autonomous session per
// window, ~5 sessions across a 24h day. Overridable via env for tuning.
const MIN_INTERVAL_MS = parseInt(process.env.SIRIKORN_AUTONOMY_MIN_INTERVAL_MS ?? "18000000", 10); // 5h
const MAX_CHECKINS_PER_DAY = parseInt(process.env.SIRIKORN_AUTONOMY_MAX_PER_DAY ?? "5", 10);

/** Whether autonomy is enabled (opt-in, defaults false). */
export function isAutonomyEnabled(): boolean {
  return getSettingAsBoolean("sirikorn_autonomy_enabled", false);
}

export function setAutonomyEnabled(enabled: boolean): void {
  setSetting("sirikorn_autonomy_enabled", enabled ? "true" : "false");
}

function getLastCheckinAt(): string | null {
  return getSetting("sirikorn_last_autonomous_trigger_at");
}

function recordCheckin(): void {
  setSetting("sirikorn_last_autonomous_trigger_at", new Date().toISOString());
  const today = new Date().toISOString().split("T")[0];
  const key = `sirikorn_autonomous_count_${today}`;
  const current = parseInt(getSetting(key) ?? "0", 10);
  setSetting(key, String(current + 1));
}

function countCheckinsToday(): number {
  const today = new Date().toISOString().split("T")[0];
  const key = `sirikorn_autonomous_count_${today}`;
  return parseInt(getSetting(key) ?? "0", 10);
}

/** Build the tool-armed check-in job. The runner recognizes its title and
 *  attaches Sirikorn's delegation tool server (see runner.ts + sirikornTools.ts). */
function buildCheckinJob(): Job {
  const now = new Date().toISOString();
  return {
    id: uuid(),
    companyId: SIRIKORN_COMPANY,
    agentRole: SIRIKORN_ROLE,
    title: SIRIKORN_CHECKIN_TITLE,
    prompt: buildCheckinPrompt(),
    status: "queued",
    output: "",
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Called once per scheduler tick. Cheap unless all gates pass, in which case it
 * queues exactly one check-in job for Sirikorn to run autonomously.
 */
export async function maybeSelfTrigger(): Promise<void> {
  if (!isAutonomyEnabled()) return;
  if (!isWithinWorkingHours() || !isWorkingDay()) return;

  const lastCheckinAt = getLastCheckinAt();
  if (lastCheckinAt) {
    const msSinceLast = Date.now() - new Date(lastCheckinAt).getTime();
    if (msSinceLast < MIN_INTERVAL_MS) return;
  }

  if (countCheckinsToday() >= MAX_CHECKINS_PER_DAY) return;

  // All gates passed — queue the tool-armed check-in and record it. Sirikorn
  // does the thinking and delegating herself when the runner executes this job.
  createJob(buildCheckinJob());
  recordCheckin();
}
