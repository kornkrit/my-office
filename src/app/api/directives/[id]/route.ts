import { NextRequest, NextResponse } from "next/server";
import { deleteDirective, getDirective, getJob } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const directive = getDirective(id);
  if (!directive) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const enriched = {
    ...directive,
    planOutput: getJob(directive.planJobId)?.output,
    summaryOutput: directive.summaryJobId ? getJob(directive.summaryJobId)?.output : undefined,
    tasks: directive.tasks.map((task) => ({
      ...task,
      jobOutput: task.jobId ? getJob(task.jobId)?.output : undefined,
    })),
  };

  return NextResponse.json(enriched);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const directive = getDirective(id);
  if (!directive) return NextResponse.json({ error: "Not found" }, { status: 404 });
  deleteDirective(id);
  return new NextResponse(null, { status: 204 });
}
