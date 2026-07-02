import { listJobs, updateJob } from "./db";
import { runJob } from "./runner";
import { advanceFeature } from "./featurePipeline";
import { advanceDirective } from "./directivePipeline";
import { isWithinWorkingHours, isWorkingDay } from "./workingHours";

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
      if (job.featureId) advanceFeature(job.id).catch(() => {});
      if (job.directiveId) advanceDirective(job.id).catch(() => {});
    }
  }

  const runningJobs = new Set<string>();

  // This poll loop is the only place jobs transition queued → running.
  // Directly-submitted jobs (plain or feature-pipeline, no directiveId) run
  // as soon as they're picked up. Jobs delegated by Sirikorn (directiveId
  // set) only start within office hours on a working day.
  setInterval(async () => {
    const withinOfficeHours = isWithinWorkingHours() && isWorkingDay();

    const jobs = listJobs();
    const queued = jobs.filter(
      (j) =>
        j.status === "queued" &&
        !runningJobs.has(j.id) &&
        (!j.directiveId || withinOfficeHours)
    );

    for (const job of queued) {
      runningJobs.add(job.id);
      runJob(job.id).finally(() => runningJobs.delete(job.id));
    }
  }, 5000);
}
