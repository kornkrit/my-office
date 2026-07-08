import { v4 as uuid } from "uuid";
import { createFeature, createJob, getAgentByCompanyRole, getFeature, getJob, updateFeature } from "./db";
import { CompanyId, Feature, FeatureStage, Job } from "@/types";

// Stage → agent role mapping. "backend"/"frontend" are used when a company
// has a dedicated coder-backend role; otherwise everything collapses into
// a single "build" stage handled by the company's one coder role.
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

export function buildStages(companyId: CompanyId): FeatureStage[] | { error: string } {
  const stages: FeatureStage[] = [];
  for (const name of resolveStageNames(companyId)) {
    const role = STAGE_ROLE[name];
    if (!getAgentByCompanyRole(companyId, role)) {
      return { error: `No "${role}" agent found for this company. Add one from the Agents page first.` };
    }
    stages.push({ name, label: STAGE_LABEL[name], agentRole: role, status: "pending" });
  }
  return stages;
}

function buildStagePrompt(feature: Feature, stage: FeatureStage, priorStages: FeatureStage[]): string {
  const context = priorStages
    .map((s) => {
      const job = s.jobId ? getJob(s.jobId) : undefined;
      if (!job?.output) return null;
      return `## ${s.label} (by ${s.agentRole})\n${job.output}`;
    })
    .filter((s): s is string => s !== null)
    .join("\n\n");

  const instructions = STAGE_INSTRUCTIONS[stage.name] ?? "Continue this feature based on the context above.";

  return [
    `# Feature: ${feature.title}`,
    `Original goal: ${feature.goal}`,
    context ? `\n# Context from prior stages\n${context}` : "",
    `\n# Your task\n${instructions}`,
  ]
    .filter(Boolean)
    .join("\n");
}

function makeStageJob(feature: Feature, stage: FeatureStage, priorStages: FeatureStage[]): Job {
  const now = new Date().toISOString();
  return {
    id: uuid(),
    companyId: feature.companyId,
    agentRole: stage.agentRole,
    title: `${feature.title} — ${stage.label}`,
    prompt: buildStagePrompt(feature, stage, priorStages),
    status: "queued",
    output: "",
    createdAt: now,
    updatedAt: now,
    featureId: feature.id,
    stageName: stage.name,
  };
}

export function startFeature(companyId: CompanyId, title: string, goal: string): Feature | { error: string } {
  const stages = buildStages(companyId);
  if ("error" in stages) return stages;

  const now = new Date().toISOString();
  const feature: Feature = {
    id: uuid(),
    companyId,
    title,
    goal,
    stages,
    currentStageIndex: 0,
    status: "in_progress",
    createdAt: now,
    updatedAt: now,
  };

  const firstStage = stages[0];
  const job = makeStageJob(feature, firstStage, []);
  createJob(job);
  firstStage.jobId = job.id;
  firstStage.status = "queued";

  createFeature(feature);

  return feature;
}

// Called by the runner right after a job finishes. No-op for jobs that
// aren't part of a feature pipeline.
export async function advanceFeature(jobId: string): Promise<void> {
  const job = getJob(jobId);
  if (!job?.featureId || !job.stageName) return;

  const feature = getFeature(job.featureId);
  if (!feature) return;

  const stageIndex = feature.stages.findIndex((s) => s.name === job.stageName);
  if (stageIndex === -1) return;

  feature.stages[stageIndex].status = job.status === "completed" ? "completed" : "failed";

  if (job.status !== "completed") {
    updateFeature(feature.id, { stages: feature.stages, status: "failed" });
    return;
  }

  const nextIndex = stageIndex + 1;
  if (nextIndex >= feature.stages.length) {
    updateFeature(feature.id, { stages: feature.stages, status: "completed", currentStageIndex: nextIndex });
    return;
  }

  const nextStage = feature.stages[nextIndex];
  const priorStages = feature.stages.slice(0, nextIndex);
  const nextJob = makeStageJob(feature, nextStage, priorStages);
  createJob(nextJob);
  nextStage.jobId = nextJob.id;
  nextStage.status = "queued";

  updateFeature(feature.id, { stages: feature.stages, currentStageIndex: nextIndex, status: "in_progress" });
}
