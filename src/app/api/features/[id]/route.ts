import { NextRequest, NextResponse } from "next/server";
import { deleteFeature, getFeature, getJob } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const feature = getFeature(id);
  if (!feature) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Stage status is already live (see db.ts:rowToFeature); attach each
  // stage's job output too so the UI doesn't need a round trip per stage.
  const stages = feature.stages.map((stage) => {
    const job = stage.jobId ? getJob(stage.jobId) : undefined;
    return { ...stage, jobOutput: job?.output };
  });

  return NextResponse.json({ ...feature, stages });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const feature = getFeature(id);
  if (!feature) return NextResponse.json({ error: "Not found" }, { status: 404 });
  deleteFeature(id);
  return new NextResponse(null, { status: 204 });
}
