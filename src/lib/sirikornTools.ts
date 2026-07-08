import { listAgents, listAgentsByCompany, listJobs, getPipeline, listPipelines } from "./db";
import { CompanyId } from "@/types";

/**
 * Tool definitions for Sirikorn (CEO agent) to use during planning and synthesis.
 * These tools give Sirikorn programmatic access to query system state instead of
 * embedding everything statically in prompts.
 */

export const SIRIKORN_TOOLS = [
  {
    name: "list_agents",
    description:
      "List all available agents across all companies, optionally filtered by company. Use this to discover who is available to delegate work to.",
    inputSchema: {
      type: "object",
      properties: {
        companyId: {
          type: "string",
          description: "Optional: filter agents by company ID (e.g., 'proterate', 'proterateX', 'trader')",
        },
      },
      required: [],
    },
    handler: async (input: { companyId?: string }) => {
      const agents = input.companyId
        ? listAgentsByCompany(input.companyId)
        : listAgents().filter((a) => a.companyId !== "office");

      return agents.map((a) => ({
        companyId: a.companyId,
        agentRole: a.role,
        name: a.name,
        description: a.description,
        department: a.department,
      }));
    },
  },

  {
    name: "get_job_output",
    description:
      "Retrieve the output from a completed job. Use this during synthesis to pull specific task results you want to review or incorporate.",
    inputSchema: {
      type: "object",
      properties: {
        jobId: {
          type: "string",
          description: "The job ID to retrieve output from",
        },
      },
      required: ["jobId"],
    },
    handler: async (input: { jobId: string }) => {
      const { getJob } = await import("./db");
      const job = getJob(input.jobId);
      if (!job) {
        return { error: "Job not found", jobId: input.jobId };
      }
      return {
        status: job.status,
        output: job.output,
        title: job.title,
      };
    },
  },

  {
    name: "query_company_state",
    description:
      "Query recent activity and metrics for a specific company. Useful for understanding current workload and capacity before delegating new tasks.",
    inputSchema: {
      type: "object",
      properties: {
        companyId: {
          type: "string",
          description: "The company ID to query (e.g., 'proterate', 'proterateX', 'trader')",
        },
      },
      required: ["companyId"],
    },
    handler: async (input: { companyId: string }) => {
      const jobs = listJobs().filter((j) => j.companyId === input.companyId);
      const recentJobs = jobs.slice(0, 5);
      const activeJobs = jobs.filter((j) => j.status === "running");
      const failedJobs = jobs.filter((j) => j.status === "failed");

      return {
        companyId: input.companyId,
        totalJobs: jobs.length,
        activeJobs: activeJobs.length,
        failedJobs: failedJobs.length,
        recentJobs: recentJobs.map((j) => ({
          id: j.id,
          title: j.title,
          status: j.status,
        })),
      };
    },
  },

  {
    name: "list_pipelines",
    description:
      "List in-flight pipelines (features or directives) across the system. Use this to avoid duplicate work or check what is already being processed.",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          description: "Optional: filter by status (e.g., 'planning', 'in_progress', 'synthesizing', 'completed', 'failed')",
        },
        kind: {
          type: "string",
          description: "Optional: filter by pipeline kind ('feature' or 'directive')",
        },
      },
      required: [],
    },
    handler: async (input: { status?: string; kind?: string }) => {
      const pipelines = listPipelines(input.kind);
      const filtered = input.status
        ? pipelines.filter((p) => p.status === input.status)
        : pipelines;

      return filtered.map((p) => ({
        id: p.id,
        kind: p.kind,
        origin: p.origin,
        title: p.title,
        goal: p.goal,
        status: p.status,
        createdAt: p.createdAt,
      }));
    },
  },

  {
    name: "get_pipeline",
    description: "Retrieve detailed information about a specific pipeline, including all nodes and their status.",
    inputSchema: {
      type: "object",
      properties: {
        pipelineId: {
          type: "string",
          description: "The pipeline ID to retrieve",
        },
      },
      required: ["pipelineId"],
    },
    handler: async (input: { pipelineId: string }) => {
      const pipeline = getPipeline(input.pipelineId);
      if (!pipeline) {
        return { error: "Pipeline not found", pipelineId: input.pipelineId };
      }
      return {
        id: pipeline.id,
        kind: pipeline.kind,
        origin: pipeline.origin,
        title: pipeline.title,
        goal: pipeline.goal,
        status: pipeline.status,
        nodeCount: pipeline.nodes.length,
        nodes: pipeline.nodes.map((n) => ({
          id: n.id,
          label: n.label,
          agentRole: n.agentRole,
          companyId: n.companyId,
          status: n.status,
          role: n.role,
        })),
      };
    },
  },
];

/**
 * Convert tools array to the format expected by the Agent SDK.
 * Placeholder - the actual integration depends on the SDK's tool API.
 */
export function buildSirikornToolsConfig() {
  // The actual tool format depends on the SDK's API.
  // This placeholder assumes the SDK accepts an array of tool definitions
  // with { name, description, inputSchema, handler } shape.
  return SIRIKORN_TOOLS;
}
