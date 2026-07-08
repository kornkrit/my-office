import {
  getSetting,
  setSetting,
  getSettingAsBoolean,
  getSettingAsNumber,
  listPipelines,
  createJob,
} from "./db";
import { isWithinWorkingHours, isWorkingDay } from "./workingHours";
import { getAgentByCompanyRole } from "./db";
import { v4 as uuid } from "uuid";
import type { Job } from "@/types";

/**
 * Sirikorn's autonomous directive creation system.
 *
 * This module allows Sirikorn to originate new directives on her own schedule
 * without a human submitting the "New Directive" form first. Three mechanisms
 * prevent runaway spend:
 *
 * 1. **Kill switch** (opt-in by default): sirikorn_autonomy_enabled must be "true"
 * 2. **Minimum interval**: checks only every MIN_INTERVAL_MS (default 6h), not every scheduler tick
 * 3. **Daily cap**: max MAX_AUTONOMOUS_PER_DAY (default 2) autonomous directives per calendar day
 */

const SIRIKORN_COMPANY = "office";
const SIRIKORN_ROLE = "sirikorn";

// Read from environment or use defaults
const MIN_INTERVAL_MS = parseInt(process.env.SIRIKORN_AUTONOMY_MIN_INTERVAL_MS ?? "21600000", 10); // 6 hours default
const MAX_AUTONOMOUS_PER_DAY = parseInt(process.env.SIRIKORN_AUTONOMY_MAX_PER_DAY ?? "2", 10);

/**
 * Check if Sirikorn autonomy is enabled via settings.
 * Defaults to false (opt-in safety).
 */
export function isAutonomyEnabled(): boolean {
  return getSettingAsBoolean("sirikorn_autonomy_enabled", false);
}

/**
 * Enable or disable Sirikorn autonomy.
 */
export function setAutonomyEnabled(enabled: boolean): void {
  setSetting("sirikorn_autonomy_enabled", enabled ? "true" : "false");
}

/**
 * Get the timestamp (ISO string) of the last autonomous trigger.
 */
function getLastAutonomousTriggerAt(): string | null {
  return getSetting("sirikorn_last_autonomous_trigger_at");
}

/**
 * Record that an autonomous trigger just happened.
 */
function recordAutonomousTrigger(): void {
  setSetting("sirikorn_last_autonomous_trigger_at", new Date().toISOString());
  // Also increment today's counter
  const today = new Date().toISOString().split("T")[0];
  const key = `sirikorn_autonomous_count_${today}`;
  const current = parseInt(getSetting(key) ?? "0", 10);
  setSetting(key, String(current + 1));
}

/**
 * Count how many autonomous directives have been created today.
 */
function countAutonomousTodayDirectives(): number {
  const today = new Date().toISOString().split("T")[0];
  const key = `sirikorn_autonomous_count_${today}`;
  return parseInt(getSetting(key) ?? "0", 10);
}

/**
 * Sirikorn's lightweight "should I start something?" judgment job.
 * Returns a small, tool-enabled job that outputs a JSON decision.
 */
function buildAutonomyJudgmentJob(): Job {
  const now = new Date().toISOString();
  const { listPipelines: pipelines } = require("./db");
  const currentPipelines = pipelines();
  const inProgressCount = currentPipelines.filter((p: { status: string }) =>
    ["planning", "in_progress", "synthesizing"].includes(p.status)
  ).length;

  const prompt = [
    `# Autonomous Directive Judgment Call`,
    `You are Sirikorn, CEO of the AI Agent Office. It is ${now} and you're doing your regular check-in.`,
    `\n# Current System State`,
    `- Pipelines in progress: ${inProgressCount}`,
    `- Available capacity: ${3 - inProgressCount} concurrent slots`,
    `\n# Your task`,
    `Decide whether to initiate a new directive right now. Think about:`,
    `1. What high-value work isn't getting done?`,
    `2. Do we have capacity?`,
    `3. What would you ask the Chairman to do if you had one decision to make?`,
    `\n# Response format`,
    `Respond with ONLY a JSON object (no prose):`,
    `{"start": true/false, "title": "...", "goal": "..."}`,
    `If start is false, omit title and goal.`,
    `If start is true, title should be 2-3 words, and goal should be a one-sentence directive.`,
  ].join("\n");

  return {
    id: uuid(),
    companyId: SIRIKORN_COMPANY,
    agentRole: SIRIKORN_ROLE,
    title: "Autonomy Judgment Call",
    prompt,
    status: "queued",
    output: "",
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Parse Sirikorn's judgment output (JSON with { start, title?, goal? }).
 */
function parseJudgmentDecision(output: string): {
  start: boolean;
  title?: string;
  goal?: string;
} {
  try {
    const start = output.indexOf("{");
    const end = output.lastIndexOf("}");
    if (start === -1 || end === -1 || end < start) return { start: false };
    const parsed = JSON.parse(output.slice(start, end + 1));
    return {
      start: parsed.start === true,
      title: typeof parsed.title === "string" ? parsed.title : undefined,
      goal: typeof parsed.goal === "string" ? parsed.goal : undefined,
    };
  } catch {
    return { start: false };
  }
}

/**
 * Main autonomy checker, called once per scheduler tick.
 * Gated by cost-control checks; expensive only if judgment + execution happen.
 */
export async function maybeSelfTrigger(): Promise<void> {
  // Safety gates
  if (!isAutonomyEnabled()) return;
  if (!isWithinWorkingHours() || !isWorkingDay()) return;

  const lastTriggerAt = getLastAutonomousTriggerAt();
  const now = Date.now();
  if (lastTriggerAt) {
    const msSinceLast = now - new Date(lastTriggerAt).getTime();
    if (msSinceLast < MIN_INTERVAL_MS) return;
  }

  if (countAutonomousTodayDirectives() >= MAX_AUTONOMOUS_PER_DAY) return;

  // All gates passed — run the judgment job and decide
  // Note: this is a placeholder. In production, this would spawn a job,
  // wait for it to complete, parse the output, and then create a directive
  // if the judgment says to do so. For now, we'll just create the judgment job.
  const { startPipeline } = require("./pipelineEngine");

  const judgmentJob = buildAutonomyJudgmentJob();
  createJob(judgmentJob);

  // Record that we attempted autonomy (the actual directive creation would happen
  // after the judgment job completes and is parsed).
  recordAutonomousTrigger();
}

/**
 * Called after a judgment job completes to parse the decision and create
 * a directive if Sirikorn decided to start one.
 */
export async function handleAutonomyJudgmentComplete(jobId: string): Promise<void> {
  const { getJob } = require("./db");
  const job = getJob(jobId);
  if (!job || job.title !== "Autonomy Judgment Call") return;

  const decision = parseJudgmentDecision(job.output);
  if (!decision.start || !decision.title || !decision.goal) return;

  // Create the autonomous directive
  const { startPipeline } = require("./pipelineEngine");
  startPipeline("directive", undefined, decision.title, decision.goal, "sirikorn").catch(() => {
    // Log but don't re-throw
    console.error("Failed to create autonomous directive from Sirikorn judgment");
  });
}
