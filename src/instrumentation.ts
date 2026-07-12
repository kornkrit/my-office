/**
 * Next.js instrumentation: runs once per server instance, before the server
 * handles any request. We use it to boot the job scheduler so the office runs
 * autonomously the moment the server is up — no longer waiting for someone to
 * first hit an API route (which was the old, fragile trigger and meant a fresh
 * server could sit idle, never picking up queued delegations).
 *
 * Guarded to the Node.js runtime: the scheduler pulls in better-sqlite3, which
 * can't load in the Edge runtime.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./lib/scheduler");
  }
}
