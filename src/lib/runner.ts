import path from "path";
import { existsSync } from "fs";
import { ChildProcess, spawn } from "child_process";
import { getAgentByCompanyRole, getJob, updateJob } from "./db";
import { COMPANIES } from "./agents";
import { advanceFeature } from "./featurePipeline";
import { advanceDirective } from "./directivePipeline";

function getClaudePath(): string {
  // Claude is installed in the same nvm bin directory as the current node executable
  const candidate = path.join(path.dirname(process.execPath), "claude");
  return existsSync(candidate) ? candidate : "claude";
}

// Tracks the child process backing each in-flight job so it can be cancelled.
// Only covers jobs started by this process — jobs left "running" from a
// previous process instance are reconciled separately on startup (scheduler.ts).
const runningChildren = new Map<string, ChildProcess>();

export function cancelJob(jobId: string): boolean {
  const child = runningChildren.get(jobId);
  if (!child) return false;
  child.kill("SIGTERM");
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
  const company = COMPANIES.find((c) => c.id === job.companyId);
  const cwd = agent.workspacePath && existsSync(agent.workspacePath)
    ? agent.workspacePath
    : company?.workspacePath && existsSync(company.workspacePath)
    ? company.workspacePath
    : process.cwd();
  updateJob(jobId, { status: "running", output: "" });

  // Embed system prompt via XML tags that Claude understands
  const fullPrompt = `<system>\n${agent.systemPrompt}\n</system>\n\n${job.prompt}`;

  return new Promise<void>((resolve) => {
    let output = "";
    let buffer = "";
    let finished = false;
    let isError = false;
    const claudePath = getClaudePath();

    const child = spawn(
      claudePath,
      [
        "--output-format", "stream-json",
        "--verbose",
        "--print", fullPrompt,
        "--dangerously-skip-permissions",
      ],
      { env: { ...process.env }, cwd, stdio: ["ignore", "pipe", "pipe"] }
    );
    runningChildren.set(jobId, child);

    const processLine = (line: string) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      try {
        const event = JSON.parse(trimmed) as Record<string, unknown>;

        // Intermediate update from assistant turn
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

        // Final result — authoritative complete text
        if (event.type === "result" && !event.is_error) {
          const result = event.result as string | undefined;
          if (result) {
            output = result;
            updateJob(jobId, { output });
          }
        }

        // Error result
        if (event.type === "result" && event.is_error) {
          const result = event.result as string | undefined;
          if (result) output = result;
          isError = true;
        }
      } catch {
        // Non-JSON output line — ignore
      }
    };

    child.stdout.on("data", (data: Buffer) => {
      buffer += data.toString();
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      lines.forEach(processLine);
    });

    child.stdout.on("end", () => {
      if (buffer.trim()) processLine(buffer);
    });

    child.stderr.on("data", (data: Buffer) => {
      // Capture stderr for error reporting
      const msg = data.toString().trim();
      if (msg) output = (output ? output + "\n\n" : "") + `[stderr] ${msg}`;
    });

    child.on("close", (code, signal) => {
      if (finished) return;
      finished = true;
      runningChildren.delete(jobId);
      const cancelled = signal === "SIGTERM" || signal === "SIGKILL";
      const succeeded = !cancelled && code === 0 && !isError;
      updateJob(jobId, {
        status: succeeded ? "completed" : "failed",
        output: cancelled ? (output ? output + "\n\n" : "") + "[stopped by user]" : output,
      });
      if (job.featureId) advanceFeature(jobId).catch(() => {});
      if (job.directiveId) advanceDirective(jobId).catch(() => {});
      resolve();
    });

    child.on("error", (err) => {
      if (finished) return;
      finished = true;
      runningChildren.delete(jobId);
      updateJob(jobId, {
        status: "failed",
        output: `Failed to start agent process: ${err.message}\n\nMake sure 'claude' is installed and executable:\n  npm install -g @anthropic-ai/claude-code`,
      });
      if (job.featureId) advanceFeature(jobId).catch(() => {});
      if (job.directiveId) advanceDirective(jobId).catch(() => {});
      resolve();
    });
  });
}
