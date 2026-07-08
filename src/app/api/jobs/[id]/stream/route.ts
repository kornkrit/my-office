import { NextRequest } from "next/server";
import { getJob } from "@/lib/db";

// Watch a job's output by polling the DB and streaming updates as SSE.
// The actual execution happens server-side via the runner; this is read-only.
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const job = getJob(id);

  if (!job) {
    return new Response("Job not found", { status: 404 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload: Record<string, unknown>) =>
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
        );

      let sentLength = 0;

      // Flush any output that already exists (e.g. job already running)
      if (job.output) {
        send({ text: job.output });
        sentLength = job.output.length;
      }

      if (job.status === "completed") {
        send({ done: true });
        controller.close();
        return;
      }

      if (job.status === "failed") {
        send({ error: job.output || "Job failed" });
        controller.close();
        return;
      }

      // Poll DB every 500ms until the job finishes
      try {
        while (true) {
          await new Promise((r) => setTimeout(r, 500));

          const current = getJob(id);
          if (!current) break;

          // Stream any new output delta
          if (current.output.length > sentLength) {
            const delta = current.output.slice(sentLength);
            sentLength = current.output.length;
            send({ text: delta });
          }

          if (current.status === "completed") {
            send({ done: true });
            break;
          }

          if (current.status === "failed") {
            send({ error: current.output || "Job failed" });
            break;
          }
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
