import { v4 as uuid } from "uuid";
import {
  createDirective,
  createJob,
  getAgentByCompanyRole,
  getDirective,
  getJob,
  listAgents,
  updateDirective,
} from "./db";
import { COMPANIES } from "./agents";
import { AgentDefinition, CompanyId, Directive, DirectiveTask, Job } from "@/types";

const SIRIKORN_COMPANY: CompanyId = "office";
const SIRIKORN_ROLE = "sirikorn";
const MAX_TASKS = 6;

function buildRoster(): string {
  const agents = listAgents().filter((a) => a.companyId !== SIRIKORN_COMPANY);
  const byCompany = new Map<CompanyId, AgentDefinition[]>();
  for (const a of agents) {
    if (!byCompany.has(a.companyId)) byCompany.set(a.companyId, []);
    byCompany.get(a.companyId)!.push(a);
  }

  return COMPANIES.filter((c) => c.id !== SIRIKORN_COMPANY)
    .map((c) => {
      const list = byCompany.get(c.id) ?? [];
      const lines = list.map(
        (a) => `  - companyId: "${c.id}", agentRole: "${a.role}" — ${a.name}: ${a.description}`
      );
      return `${c.name} (${c.tagline}):\n${lines.join("\n") || "  (no agents)"}`;
    })
    .join("\n\n");
}

function buildPlanPrompt(title: string, goal: string): string {
  return [
    `# Directive: ${title}`,
    `Chairman's request: ${goal}`,
    `\n# Available teams and agents`,
    buildRoster(),
    `\n# Your task`,
    `Break this request down into concrete sub-tasks and delegate each one to the single best-fit agent listed above.`,
    `Respond with ONLY a JSON array (no prose, no markdown code fences) where each element has this exact shape:`,
    `{"companyId": "...", "agentRole": "...", "label": "short title", "instructions": "full, self-contained task instructions for the agent"}`,
    `\nRules:`,
    `- Use only companyId/agentRole pairs exactly as listed above.`,
    `- Produce between 1 and ${MAX_TASKS} sub-tasks — as many as the request genuinely needs.`,
    `- Each "instructions" value must be fully self-contained: the delegated agent will see only that text, not this message.`,
  ].join("\n");
}

function buildTaskPrompt(directive: Directive, task: DirectiveTask): string {
  return [
    `# Delegated by Sirikorn (CEO), on behalf of the Chairman`,
    `Directive: ${directive.title}`,
    `Original Chairman request: ${directive.goal}`,
    `\n# Your task`,
    task.instructions,
  ].join("\n");
}

function buildSummaryPrompt(directive: Directive): string {
  const results = directive.tasks
    .map((t) => {
      const job = t.jobId ? getJob(t.jobId) : undefined;
      const header = `## ${t.label} (${t.companyId}/${t.agentRole}) — ${t.status}`;
      return `${header}\n${job?.output || "[no output]"}`;
    })
    .join("\n\n");

  return [
    `# Directive: ${directive.title}`,
    `Original Chairman request: ${directive.goal}`,
    `\n# Results from delegated teams`,
    results,
    `\n# Your task`,
    `Synthesize the results above into a concise status report for the Chairman: what was accomplished, key decisions or outputs, and any conflicts, dependencies, or risks across companies. Be decisive and concise — flag failures plainly.`,
  ].join("\n");
}

function extractJsonArray(text: string): unknown {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end === -1 || end < start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

// Parses Sirikorn's plan output into validated tasks, dropping any entry
// that references a company/agent pair not actually on the roster. Returns the
// valid tasks plus a human-readable reason when the result is empty, so the
// caller can surface *why* delegation didn't happen instead of failing silently.
function parsePlan(output: string): { tasks: DirectiveTask[]; reason?: string } {
  const parsed = extractJsonArray(output);
  if (!Array.isArray(parsed)) {
    return {
      tasks: [],
      reason:
        "Sirikorn's plan wasn't valid JSON — no task array could be parsed from her output. See the Plan tab for what she actually returned.",
    };
  }
  if (parsed.length === 0) {
    return { tasks: [], reason: "Sirikorn returned an empty plan — no sub-tasks to delegate." };
  }

  const validCompanyIds = new Set(COMPANIES.map((c) => c.id).filter((id) => id !== SIRIKORN_COMPANY));
  const tasks: DirectiveTask[] = [];
  const dropped: string[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== "object") {
      dropped.push("a non-object entry");
      continue;
    }
    const { companyId, agentRole, label, instructions } = item as Record<string, unknown>;
    if (typeof companyId !== "string" || !validCompanyIds.has(companyId as CompanyId)) {
      dropped.push(`unknown company "${String(companyId)}"`);
      continue;
    }
    if (typeof agentRole !== "string" || !getAgentByCompanyRole(companyId, agentRole)) {
      dropped.push(`no agent "${String(agentRole)}" in company "${companyId}"`);
      continue;
    }
    if (typeof label !== "string" || typeof instructions !== "string") {
      dropped.push(`entry for ${companyId}/${agentRole} missing a label or instructions`);
      continue;
    }
    tasks.push({ id: uuid(), companyId: companyId as CompanyId, agentRole, label, instructions, status: "pending" });
  }

  if (tasks.length === 0) {
    return {
      tasks,
      reason: `Sirikorn's plan referenced only invalid assignments, so every task was dropped: ${dropped.join(
        "; "
      )}. Check that the companyId/agentRole pairs match agents on the Agents page.`,
    };
  }
  return { tasks: tasks.slice(0, MAX_TASKS) };
}

export function startDirective(title: string, goal: string): Directive | { error: string } {
  if (!getAgentByCompanyRole(SIRIKORN_COMPANY, SIRIKORN_ROLE)) {
    return { error: 'No "sirikorn" agent found. Add one from the Agents page first.' };
  }

  const now = new Date().toISOString();
  const directiveId = uuid();
  const planJob: Job = {
    id: uuid(),
    companyId: SIRIKORN_COMPANY,
    agentRole: SIRIKORN_ROLE,
    title: `${title} — Plan`,
    prompt: buildPlanPrompt(title, goal),
    status: "queued",
    output: "",
    createdAt: now,
    updatedAt: now,
    directiveId,
    directiveRole: "plan",
  };
  createJob(planJob);

  const directive: Directive = {
    id: directiveId,
    title,
    goal,
    planJobId: planJob.id,
    tasks: [],
    status: "planning",
    createdAt: now,
    updatedAt: now,
  };
  createDirective(directive);

  return directive;
}

// Called by the runner right after a job finishes. No-op for jobs that
// aren't part of a directive.
export async function advanceDirective(jobId: string): Promise<void> {
  const job = getJob(jobId);
  if (!job?.directiveId) return;

  const directive = getDirective(job.directiveId);
  if (!directive) return;

  if (job.directiveRole === "plan") {
    if (job.status !== "completed") {
      updateDirective(directive.id, {
        status: "failed",
        failureReason: "Sirikorn's planning job failed before producing a plan. See the Plan tab for details.",
      });
      return;
    }

    const { tasks, reason } = parsePlan(job.output);
    if (tasks.length === 0) {
      updateDirective(directive.id, { status: "failed", failureReason: reason });
      return;
    }

    const now = new Date().toISOString();
    for (const task of tasks) {
      const taskJob: Job = {
        id: uuid(),
        companyId: task.companyId,
        agentRole: task.agentRole,
        title: `${directive.title} — ${task.label}`,
        prompt: buildTaskPrompt(directive, task),
        status: "queued",
        output: "",
        createdAt: now,
        updatedAt: now,
        directiveId: directive.id,
        directiveRole: "task",
        directiveTaskId: task.id,
      };
      createJob(taskJob);
      task.jobId = taskJob.id;
      task.status = "queued";
    }

    updateDirective(directive.id, { tasks, status: "in_progress" });
    return;
  }

  if (job.directiveRole === "task") {
    // Task status is read live off each linked job (see db.ts:rowToDirective),
    // so re-fetch to see whether every fanned-out task has now gone terminal.
    const refreshed = getDirective(directive.id)!;
    if (refreshed.summaryJobId) return;
    const allTerminal = refreshed.tasks.every((t) => t.status === "completed" || t.status === "failed");
    if (!allTerminal) return;

    const now = new Date().toISOString();
    const summaryJob: Job = {
      id: uuid(),
      companyId: SIRIKORN_COMPANY,
      agentRole: SIRIKORN_ROLE,
      title: `${refreshed.title} — Summary`,
      prompt: buildSummaryPrompt(refreshed),
      status: "queued",
      output: "",
      createdAt: now,
      updatedAt: now,
      directiveId: refreshed.id,
      directiveRole: "summary",
    };
    createJob(summaryJob);
    updateDirective(refreshed.id, { summaryJobId: summaryJob.id, status: "synthesizing" });
    return;
  }

  if (job.directiveRole === "summary") {
    updateDirective(directive.id, { status: job.status === "completed" ? "completed" : "failed" });
  }
}
