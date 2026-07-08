import { existsSync } from "fs";
import { query } from "@anthropic-ai/claude-agent-sdk";
import { getAgentByCompanyRole, getJob, updateJob, getWorkspaceForAgent } from "./db";
import { advanceFeature } from "./featurePipeline";
import { advanceDirective } from "./directivePipeline";
import { advancePipeline } from "./pipelineEngine";

if (!process.env.ANTHROPIC_API_KEY) {
  console.warn(
    "⚠️  ANTHROPIC_API_KEY is not set. Job execution will fail.\n" +
    "Set the environment variable or add it to .env.local to enable the Agent SDK."
  );
}

// Tracks the abort controller backing each in-flight job so it can be cancelled.
// Only covers jobs started by this process — jobs left "running" from a
// previous process instance are reconciled separately on startup (scheduler.ts).
const runningControllers = new Map<string, AbortController>();

export function cancelJob(jobId: string): boolean {
  const controller = runningControllers.get(jobId);
  if (!controller) return false;
  controller.abort();
  return true;
}

export async function runJob(jobId: string): Promise<void> {
  const job = getJob(jobId);
  if (!job || job.status === "running") return;

  const agent = getAgentByCompanyRole(job.companyId, job.agentRole);
  if (!agent) {
    updateJob(jobId, {
      status: "failed",
      output: `Agent "${job.agentRole}" no longer exists for this company. It may have been renamed or deleted.`,
    });
    if (job.featureId) advanceFeature(jobId).catch(() => {});
    if (job.directiveId) advanceDirective(jobId).catch(() => {});
    return;
  }

  const companyWorkspace = getWorkspaceForAgent(job.companyId, job.agentRole);
  const cwd = agent.workspacePath && existsSync(agent.workspacePath)
    ? agent.workspacePath
    : companyWorkspace && existsSync(companyWorkspace)
    ? companyWorkspace
    : process.cwd();

  updateJob(jobId, { status: "running", output: "" });

  const abortController = new AbortController();
  let output = "";
  let isError = false;
  let cancelled = false;

  try {
    runningControllers.set(jobId, abortController);

    for await (const event of query({
      prompt: job.prompt,
      options: {
        systemPrompt: agent.systemPrompt,
        cwd,
        abortController,
        permissionMode: "bypassPermissions",
      },
    })) {
      if (abortController.signal.aborted) {
        cancelled = true;
        break;
      }

      // Handle streaming text updates
      if (event.type === "assistant") {
        const msg = event.message as { content?: Array<{ type: string; text?: string }> } | undefined;
        const blocks = msg?.content ?? [];
        for (const block of blocks) {
          if (block.type === "text" && block.text) {
            output = block.text;
            updateJob(jobId, { output });
          }
        }
      }

      // Handle final result — determine if the query succeeded or failed
      if (event.type === "result") {
        const resultEvent = event as Record<string, unknown>;
        isError = resultEvent.is_error === true;
      }
    }
  } catch (err) {
    if (abortController.signal.aborted) {
      cancelled = true;
    } else {
      isError = true;
      const errorMsg = err instanceof Error ? err.message : String(err);
      output = (output ? output + "\n\n" : "") + `Agent SDK error: ${errorMsg}`;
    }
  } finally {
    runningControllers.delete(jobId);

    if (cancelled) {
      output = (output ? output + "\n\n" : "") + "[stopped by user]";
    }

    updateJob(jobId, {
      status: cancelled || isError ? "failed" : "completed",
      output,
    });

    // Advance the appropriate pipeline type (new unified pipeline takes precedence)
    if (job.pipelineId) advancePipeline(jobId).catch(() => {});
    else if (job.featureId) advanceFeature(jobId).catch(() => {});
    else if (job.directiveId) advanceDirective(jobId).catch(() => {});
  }
}
