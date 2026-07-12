import { z } from "zod";
import { createSdkMcpServer, tool } from "@anthropic-ai/claude-agent-sdk";
import { v4 as uuid } from "uuid";
import {
  listAgents,
  listAgentsByCompany,
  listJobs,
  listPipelines,
  getPipeline,
  getJob,
  getAgentByCompanyRole,
  createJob,
} from "./db";
import { COMPANIES } from "./agents";
import { startPipeline } from "./pipelineEngine";
import type { CompanyId, Job } from "@/types";

/**
 * Sirikorn's autonomous tool server (Claude Agent SDK, in-process MCP).
 *
 * Attached by the runner when Sirikorn runs her autonomous check-in job (see
 * sirikornAutonomy.ts). It lets her think AND act: inspect the org, then delegate
 * real work — instead of emitting a JSON plan we parse. Every write tool goes
 * through the same jobs/pipelines tables the scheduler already drives, so anything
 * she creates executes through the existing machinery with no special-casing.
 *
 * Server key is "office", so tools are addressable as `mcp__office__<name>`.
 */

export const SIRIKORN_SERVER_NAME = "office";
export const SIRIKORN_CHECKIN_TITLE = "Sirikorn Autonomous Check-in";

const SIRIKORN_COMPANY: CompanyId = "office";

/** Tool names as the SDK exposes them (server-prefixed), for the runner's allowlist. */
export const SIRIKORN_TOOL_NAMES = [
  "list_agents",
  "list_pipelines",
  "get_pipeline",
  "query_company_state",
  "delegate_task",
  "start_directive",
].map((n) => `mcp__${SIRIKORN_SERVER_NAME}__${n}`);

const VALID_COMPANY_IDS = new Set<string>(
  COMPANIES.map((c) => c.id).filter((id) => id !== SIRIKORN_COMPANY)
);

function text(payload: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: typeof payload === "string" ? payload : JSON.stringify(payload, null, 2),
      },
    ],
  };
}

export function createSirikornToolServer() {
  return createSdkMcpServer({
    name: SIRIKORN_SERVER_NAME,
    tools: [
      // ---- Read tools: inspect the org before acting ----
      tool(
        "list_agents",
        "List agents you can delegate work to (all companies except your own office), optionally filtered by company. Returns companyId, agentRole, name, and description.",
        { companyId: z.string().optional().describe("Optional company id filter") },
        async ({ companyId }) => {
          const agents = companyId
            ? listAgentsByCompany(companyId)
            : listAgents().filter((a) => a.companyId !== SIRIKORN_COMPANY);
          return text(
            agents.map((a) => ({
              companyId: a.companyId,
              agentRole: a.role,
              name: a.name,
              description: a.description,
              department: a.department,
            }))
          );
        }
      ),

      tool(
        "list_pipelines",
        "List directives/features already in the system so you avoid duplicating work. Optionally filter by status or kind.",
        {
          status: z.string().optional().describe("Optional status filter"),
          kind: z.string().optional().describe("Optional kind filter: 'feature' or 'directive'"),
        },
        async ({ status, kind }) => {
          const pipelines = listPipelines(kind);
          const filtered = status ? pipelines.filter((p) => p.status === status) : pipelines;
          return text(
            filtered.map((p) => ({
              id: p.id,
              kind: p.kind,
              origin: p.origin,
              title: p.title,
              goal: p.goal,
              status: p.status,
              nodes: p.nodes.map((n) => ({ label: n.label, status: n.status })),
            }))
          );
        }
      ),

      tool(
        "get_pipeline",
        "Get full detail on one pipeline, including every node and its status.",
        { pipelineId: z.string() },
        async ({ pipelineId }) => {
          const p = getPipeline(pipelineId);
          if (!p) return text(`Error: pipeline ${pipelineId} not found.`);
          return text({
            id: p.id,
            kind: p.kind,
            title: p.title,
            goal: p.goal,
            status: p.status,
            nodes: p.nodes.map((n) => ({
              label: n.label,
              companyId: n.companyId,
              agentRole: n.agentRole,
              status: n.status,
              role: n.role,
            })),
          });
        }
      ),

      tool(
        "query_company_state",
        "Check a company's current workload (active/failed/recent jobs) before loading more onto it.",
        { companyId: z.string() },
        async ({ companyId }) => {
          const jobs = listJobs().filter((j) => j.companyId === companyId);
          return text({
            companyId,
            totalJobs: jobs.length,
            activeJobs: jobs.filter((j) => j.status === "running" || j.status === "queued").length,
            failedJobs: jobs.filter((j) => j.status === "failed").length,
            recentJobs: jobs.slice(0, 5).map((j) => ({ id: j.id, title: j.title, status: j.status })),
          });
        }
      ),

      // ---- Write tools: delegate real work ----
      tool(
        "delegate_task",
        "Assign one concrete, self-contained task to one agent. It is queued immediately and runs on its own. Use for atomic work that doesn't need a multi-stage pipeline.",
        {
          companyId: z.string().describe("Target company id, exactly as returned by list_agents"),
          agentRole: z.string().describe("Target agent role, exactly as returned by list_agents"),
          label: z.string().describe("Short task title, 2-6 words"),
          instructions: z
            .string()
            .describe("Full, self-contained instructions. The agent sees ONLY this text."),
        },
        async ({ companyId, agentRole, label, instructions }) => {
          if (!VALID_COMPANY_IDS.has(companyId)) {
            return text(`Error: unknown companyId "${companyId}". Call list_agents first.`);
          }
          if (!getAgentByCompanyRole(companyId, agentRole)) {
            return text(
              `Error: no agent "${agentRole}" in company "${companyId}". Call list_agents first.`
            );
          }

          const now = new Date().toISOString();
          const job: Job = {
            id: uuid(),
            companyId: companyId as CompanyId,
            agentRole,
            title: label,
            prompt: [
              `# Delegated by Sirikorn (CEO), on behalf of the Chairman`,
              `\n# Your task`,
              instructions,
            ].join("\n"),
            status: "queued",
            output: "",
            createdAt: now,
            updatedAt: now,
          };
          createJob(job);
          return text(`Delegated "${label}" to ${companyId}/${agentRole}. Job ${job.id} is queued.`);
        }
      ),

      tool(
        "start_directive",
        "Kick off a full directive pipeline: you will plan it into sub-tasks, they fan out across companies, and results are synthesized into a report. Use for larger goals that need multiple agents coordinated.",
        {
          title: z.string().describe("Short directive title, 2-4 words"),
          goal: z.string().describe("One-sentence description of what should be accomplished"),
        },
        async ({ title, goal }) => {
          const result = startPipeline("directive", undefined, title, goal, "sirikorn");
          if ("error" in result) return text(`Error: ${result.error}`);
          return text(
            `Started directive "${title}" (pipeline ${result.id}). It will plan and fan out on its own.`
          );
        }
      ),
    ],
  });
}

/** The check-in prompt Sirikorn receives when she wakes up autonomously. */
export function buildCheckinPrompt(): string {
  const now = new Date().toISOString();
  const inProgress = listPipelines().filter((p) =>
    ["planning", "in_progress", "synthesizing"].includes(p.status)
  ).length;

  return [
    `# Autonomous Check-in`,
    `You are Sirikorn, CEO of the AI Agent Office, acting on the Chairman's behalf. It is ${now} and you're doing a regular check-in — no human is prompting you.`,
    `\n# Current state`,
    `- Pipelines in progress: ${inProgress}`,
    `\n# Your job right now`,
    `Decide what high-value work is worth starting, then MAKE IT HAPPEN using your tools:`,
    `1. Call \`list_pipelines\` to see what's already underway (don't duplicate it).`,
    `2. Call \`list_agents\` to see who you can delegate to.`,
    `3. For each worthwhile piece of work, either \`delegate_task\` (atomic) or \`start_directive\` (needs multiple agents).`,
    `\nGuidelines:`,
    `- Delegate as much or as little as your judgment says is genuinely worthwhile — quality over quantity.`,
    `- If nothing is worth doing right now, that's a valid outcome: delegate nothing and briefly say why.`,
    `- When you're done delegating, write a short summary of what you kicked off and your reasoning.`,
  ].join("\n");
}
