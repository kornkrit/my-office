import { listJobs, updateJob } from "./db";
import { runJob } from "./runner";
import { advanceFeature } from "./featurePipeline";
import { advanceDirective } from "./directivePipeline";
import { advancePipeline } from "./pipelineEngine";
import { maybeSelfTrigger } from "./sirikornAutonomy";

// Persist the scheduler across Next.js hot reloads in dev
const g = globalThis as { _aiOfficeScheduler?: boolean };

if (!g._aiOfficeScheduler) {
  g._aiOfficeScheduler = true;

  // Jobs left "running" from a previous process instance have no backing
  // child process in this process — they can never receive a completion
  // update and would otherwise stay stuck "running" forever.
  for (const job of listJobs()) {
    if (job.status === "running") {
      updateJob(job.id, {
        status: "failed",
        output: (job.output ? job.output + "\n\n" : "") + "[interrupted: server restarted while running]",
      });
      // Advance appropriate pipeline type
      if (job.pipelineId) advancePipeline(job.id).catch(() => {});
      else if (job.featureId) advanceFeature(job.id).catch(() => {});
      else if (job.directiveId) advanceDirective(job.id).catch(() => {});
    }
  }

  const runningJobs = new Set<string>();

  // One scheduler tick: the only place jobs transition queued → running.
  // Every queued job runs as soon as it's picked up — including human-submitted
  // directives, which must never be held back — and including jobs left queued
  // by a previous process (e.g. delegations created just before a restart), which
  // the very first tick below sweeps up. Working-hours enforcement applies to
  // AUTONOMOUS work only, and is enforced upstream at creation time in
  // maybeSelfTrigger() (sirikornAutonomy.ts), so there's no run-gate here.
  async function tick() {
    // Check if Sirikorn should self-trigger a check-in (gated in maybeSelfTrigger)
    await maybeSelfTrigger().catch(() => {});

    // Queue up new jobs to run
    const queued = listJobs().filter((j) => j.status === "queued" && !runningJobs.has(j.id));
    for (const job of queued) {
      runningJobs.add(job.id);
      runJob(job.id).finally(() => runningJobs.delete(job.id));
    }
  }

  console.log("[scheduler] started — sweeping queued jobs and polling every 5s");

  // Sweep immediately on boot so queued work never waits for the first interval,
  // then poll every 5s thereafter.
  tick().catch(() => {});
  setInterval(() => {
    tick().catch(() => {});
  }, 5000);
}
