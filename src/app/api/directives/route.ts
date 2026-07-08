import { NextRequest, NextResponse } from "next/server";
import { getJob, listDirectives } from "@/lib/db";
import { startDirective } from "@/lib/directivePipeline";

// Initialize the background scheduler when the server starts
import "@/lib/scheduler";

export async function GET() {
  const directives = listDirectives();
  // Attach the plan/summary job output and each task's job output so the UI
  // can render an expanded directive without a per-directive round trip.
  const enriched = directives.map((directive) => ({
    ...directive,
    planOutput: getJob(directive.planJobId)?.output,
    summaryOutput: directive.summaryJobId ? getJob(directive.summaryJobId)?.output : undefined,
    tasks: directive.tasks.map((task) => ({
      ...task,
      jobOutput: task.jobId ? getJob(task.jobId)?.output : undefined,
    })),
  }));
  return NextResponse.json(enriched);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { title, goal } = body as { title: string; goal: string };

  if (!title || !goal) {
    return NextResponse.json({ error: "title and goal are required" }, { status: 400 });
  }

  const result = startDirective(title, goal);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json(result, { status: 201 });
}
