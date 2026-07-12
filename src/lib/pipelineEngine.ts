import { v4 as uuid } from "uuid";
import {
  createPipeline,
  createJob,
  getAgentByCompanyRole,
  getPipeline,
  getJob,
  listAgents,
  updatePipeline,
} from "./db";
import { COMPANIES } from "./agents";
import { AgentDefinition, CompanyId, Pipeline, PipelineNode, Job } from "@/types";

// ============================================================================
// Feature Pipeline Configuration
// ============================================================================

const STAGE_ROLE: Record<string, string> = {
  requirements: "po",
  design: "ux",
  backend: "coder-backend",
  frontend: "coder",
  build: "coder",
  qa: "qa",
  signoff: "po",
};

const STAGE_LABEL: Record<string, string> = {
  requirements: "Requirements",
  design: "Design",
  backend: "Backend",
  frontend: "Frontend",
  build: "Build",
  qa: "QA",
  signoff: "Sign-off",
};

const STAGE_INSTRUCTIONS: Record<string, string> = {
  requirements:
    "Gather and write clear functional and non-functional requirements for this feature. Be specific about scope, user stories, and acceptance criteria. End with a concise handoff brief for the UX designer.",
  design:
    "Based on the requirements above, produce a UX design spec (flows, key screens/states, components) for the engineers to implement.",
  backend:
    "Design and implement backend support for this feature, based on the requirements and design above. Define the API contract (endpoints, payloads) clearly — a frontend engineer will build against it next.",
  frontend: "Implement the frontend for this feature, using the UX design and the backend API contract above.",
  build:
    "Implement this feature end-to-end (backend and frontend as applicable), based on the requirements and design above. Define and use a clear API contract internally.",
  qa: "Verify this feature against the requirements above. Produce a test report covering each acceptance criterion (pass/fail with evidence), and call out any bugs or gaps.",
  signoff:
    'Review the QA report above against the original requirements. Give a sign-off decision — "Approved" or "Changes Requested" — with specific reasoning.',
};

function resolveStageNames(companyId: CompanyId): string[] {
  const hasSplitDev = !!getAgentByCompanyRole(companyId, "coder-backend");
  return hasSplitDev
    ? ["requirements", "design", "backend", "frontend", "qa", "signoff"]
    : ["requirements", "design", "build", "qa", "signoff"];
}

function buildFeatureNodes(companyId: CompanyId): PipelineNode[] | { error: string } {
  const nodes: PipelineNode[] = [];
  const stageNames = resolveStageNames(companyId);
  let previousNodeId: string | null = null;

  for (const stageName of stageNames) {
    const role = STAGE_ROLE[stageName];
    if (!getAgentByCompanyRole(companyId, role)) {
      return { error: `No "${role}" agent found for this company. Add one from the Agents page first.` };
    }

    const nodeId = `stage:${stageName}`;
    const node: PipelineNode = {
      id: nodeId,
      label: STAGE_LABEL[stageName],
      agentRole: role,
      companyId,
      dependsOn: previousNodeId ? [previousNodeId] : [],
      role: "stage",
      promptTemplateKey: stageName,
      status: "pending",
    };
    nodes.push(node);
    previousNodeId = nodeId;
  }
  return nodes;
}

// ============================================================================
// Directive Pipeline Configuration
// ============================================================================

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

function buildDirectivePlanPrompt(title: string, goal: string): string {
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

function parseDirectivePlan(output: string): Array<{ companyId: CompanyId; agentRole: string; label: string; instructions: string }> {
  const parsed = extractJsonArray(output);
  if (!Array.isArray(parsed)) return [];

  const validCompanyIds = new Set(COMPANIES.map((c) => c.id).filter((id) => id !== SIRIKORN_COMPANY));
  const tasks: Array<{ companyId: CompanyId; agentRole: string; label: string; instructions: string }> = [];
  for (const item of parsed) {
    if (!item || typeof item !== "object") continue;
    const { companyId, agentRole, label, instructions } = item as Record<string, unknown>;
    if (typeof companyId !== "string" || !validCompanyIds.has(companyId as CompanyId)) continue;
    if (typeof agentRole !== "string" || !getAgentByCompanyRole(companyId, agentRole)) continue;
    if (typeof label !== "string" || typeof instructions !== "string") continue;
    tasks.push({ companyId: companyId as CompanyId, agentRole, label, instructions });
  }
  return tasks.slice(0, MAX_TASKS);
}

function buildDirectivePlanNode(pipelineId: string): PipelineNode {
  return {
    id: `plan:${pipelineId}`,
    label: "Plan",
    agentRole: SIRIKORN_ROLE,
    companyId: SIRIKORN_COMPANY,
    dependsOn: [],
    role: "plan",
    status: "pending",
  };
}

function buildDirectiveTaskNode(pipelineId: string, taskIndex: number, planNodeId: string, task: {
  companyId: CompanyId;
  agentRole: string;
  label: string;
  instructions: string;
}): PipelineNode {
  return {
    id: `task:${pipelineId}:${taskIndex}`,
    label: task.label,
    agentRole: task.agentRole,
    companyId: task.companyId,
    dependsOn: [planNodeId],
    role: "task",
    instructions: task.instructions,
    status: "pending",
  };
}

function buildDirectiveSummaryNode(pipelineId: string, planNodeId: string, taskNodeIds: string[]): PipelineNode {
  return {
    id: `summary:${pipelineId}`,
    label: "Synthesis",
    agentRole: SIRIKORN_ROLE,
    companyId: SIRIKORN_COMPANY,
    dependsOn: [...taskNodeIds],
    role: "summary",
    status: "pending",
  };
}

// ============================================================================
// Generic Pipeline Engine
// ============================================================================

function buildNodePrompt(pipeline: Pipeline, node: PipelineNode): string {
  if (pipeline.kind === "feature") {
    return buildFeatureNodePrompt(pipeline, node);
  } else if (pipeline.kind === "directive") {
    return buildDirectiveNodePrompt(pipeline, node);
  }
  return "";
}

function buildFeatureNodePrompt(pipeline: Pipeline, node: PipelineNode): string {
  const instructions = STAGE_INSTRUCTIONS[node.promptTemplateKey ?? ""] ?? "Continue this feature based on the context above.";
  const context = node.dependsOn
    .map((depId) => {
      const depNode = pipeline.nodes.find((n) => n.id === depId);
      if (!depNode?.jobId) return null;
      const job = getJob(depNode.jobId);
      if (!job?.output) return null;
      return `## ${depNode.label}\n${job.output}`;
    })
    .filter((s): s is string => s !== null)
    .join("\n\n");

  return [
    `# Feature: ${pipeline.title}`,
    `Original goal: ${pipeline.goal}`,
    context ? `\n# Context from prior stages\n${context}` : "",
    `\n# Your task\n${instructions}`,
  ]
    .filter(Boolean)
    .join("\n");
}

function buildDirectiveNodePrompt(pipeline: Pipeline, node: PipelineNode): string {
  if (node.role === "plan") {
    return buildDirectivePlanPrompt(pipeline.title, pipeline.goal);
  }

  if (node.role === "task") {
    return [
      `# Delegated by Sirikorn (CEO), on behalf of the Chairman`,
      `Directive: ${pipeline.title}`,
      `Original Chairman request: ${pipeline.goal}`,
      `\n# Your task`,
      node.instructions || "",
    ].join("\n");
  }

  if (node.role === "summary") {
    const results = pipeline.nodes
      .filter((n) => n.role === "task")
      .map((taskNode) => {
        const job = taskNode.jobId ? getJob(taskNode.jobId) : undefined;
        const header = `## ${taskNode.label} (${taskNode.companyId}/${taskNode.agentRole}) — ${taskNode.status}`;
        return `${header}\n${job?.output || "[no output]"}`;
      })
      .join("\n\n");

    return [
      `# Directive: ${pipeline.title}`,
      `Original Chairman request: ${pipeline.goal}`,
      `\n# Results from delegated teams`,
      results,
      `\n# Your task`,
      `Synthesize the results above into a concise status report for the Chairman: what was accomplished, key decisions or outputs, and any conflicts, dependencies, or risks across companies. Be decisive and concise — flag failures plainly.`,
    ].join("\n");
  }

  return "";
}

function makeNodeJob(pipeline: Pipeline, node: PipelineNode): Job {
  const now = new Date().toISOString();
  return {
    id: uuid(),
    companyId: node.companyId,
    agentRole: node.agentRole,
    title: `${pipeline.title} — ${node.label}`,
    prompt: buildNodePrompt(pipeline, node),
    status: "queued",
    output: "",
    createdAt: now,
    updatedAt: now,
    pipelineId: pipeline.id,
    pipelineNodeId: node.id,
  };
}

export function startPipeline(
  kind: "feature" | "directive",
  companyId: CompanyId | undefined,
  title: string,
  goal: string,
  origin: "human" | "sirikorn" = "human"
): Pipeline | { error: string } {
  if (kind === "feature" && !companyId) {
    return { error: "companyId is required for feature pipelines" };
  }

  let nodes: PipelineNode[] | { error: string };

  if (kind === "feature") {
    nodes = buildFeatureNodes(companyId!);
  } else {
    if (!getAgentByCompanyRole(SIRIKORN_COMPANY, SIRIKORN_ROLE)) {
      return { error: 'No "sirikorn" agent found. Add one from the Agents page first.' };
    }
    nodes = [buildDirectivePlanNode(uuid())];
  }

  if ("error" in nodes) return nodes;

  const now = new Date().toISOString();
  const pipelineId = uuid();
  const pipeline: Pipeline = {
    id: pipelineId,
    kind,
    origin,
    companyId: kind === "feature" ? companyId : undefined,
    title,
    goal,
    nodes,
    status: kind === "directive" ? "planning" : "in_progress",
    createdAt: now,
    updatedAt: now,
  };

  // Create the first job
  const firstNode = nodes[0];
  const firstJob = makeNodeJob(pipeline, firstNode);
  createJob(firstJob);
  firstNode.jobId = firstJob.id;
  firstNode.status = "queued";

  createPipeline(pipeline);

  return pipeline;
}

// Called by the runner right after a job finishes.
export async function advancePipeline(jobId: string): Promise<void> {
  const job = getJob(jobId);
  if (!job?.pipelineId || !job.pipelineNodeId) return;

  const pipeline = getPipeline(job.pipelineId);
  if (!pipeline) return;

  // Mark the job's node with the final status
  const node = pipeline.nodes.find((n) => n.id === job.pipelineNodeId);
  if (!node) return;
  node.status = job.status === "completed" ? "completed" : "failed";

  // If this job failed, mark the entire pipeline as failed
  if (job.status !== "completed") {
    updatePipeline(pipeline.id, { nodes: pipeline.nodes, status: "failed" });
    return;
  }

  // For directive pipelines: after the plan node completes, parse the plan and create task nodes
  if (pipeline.kind === "directive" && node.role === "plan") {
    const tasks = parseDirectivePlan(job.output);
    if (tasks.length === 0) {
      updatePipeline(pipeline.id, { nodes: pipeline.nodes, status: "failed" });
      return;
    }

    const planNodeId = node.id;

    // Add task nodes (fan-out)
    const taskNodeIds: string[] = [];
    for (let i = 0; i < tasks.length; i++) {
      const taskNode = buildDirectiveTaskNode(pipeline.id, i, planNodeId, tasks[i]);
      pipeline.nodes.push(taskNode);
      taskNodeIds.push(taskNode.id);
    }

    // Add the synthesis node that fans the task results back in. It depends on
    // every task node, so the generic dependency loop below materializes it only
    // once all tasks reach a terminal state.
    if (!pipeline.nodes.some((n) => n.role === "summary")) {
      pipeline.nodes.push(buildDirectiveSummaryNode(pipeline.id, planNodeId, taskNodeIds));
    }

    // Create jobs for all task nodes
    for (const taskNode of pipeline.nodes.filter((n) => n.role === "task" && !n.jobId)) {
      const taskJob = makeNodeJob(pipeline, taskNode);
      createJob(taskJob);
      taskNode.jobId = taskJob.id;
      taskNode.status = "queued";
    }

    updatePipeline(pipeline.id, { nodes: pipeline.nodes, status: "in_progress" });
    return;
  }

  // Check if all dependencies of any node are satisfied to materialize it
  let materializedSummary = false;
  for (const readyNode of pipeline.nodes) {
    if (readyNode.jobId) continue; // Already has a job
    if (!readyNode.dependsOn.every((depId) => {
      const depNode = pipeline.nodes.find((n) => n.id === depId);
      return depNode && (depNode.status === "completed" || depNode.status === "failed");
    })) continue; // Dependencies not satisfied

    // This node is ready — create its job
    const readyJob = makeNodeJob(pipeline, readyNode);
    createJob(readyJob);
    readyNode.jobId = readyJob.id;
    readyNode.status = "queued";
    if (readyNode.role === "summary") materializedSummary = true;
  }

  // Check if the entire pipeline is done
  const allTerminal = pipeline.nodes.every((n) => n.status === "completed" || n.status === "failed");
  if (allTerminal) {
    const pipelineStatus = pipeline.nodes.every((n) => n.status === "completed") ? "completed" : "failed";
    updatePipeline(pipeline.id, { nodes: pipeline.nodes, status: pipelineStatus });
  } else if (materializedSummary) {
    // Tasks are all terminal and the synthesis job just went out — reflect that.
    updatePipeline(pipeline.id, { nodes: pipeline.nodes, status: "synthesizing" });
  } else {
    updatePipeline(pipeline.id, { nodes: pipeline.nodes });
  }
}
