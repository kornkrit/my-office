import { NextRequest, NextResponse } from "next/server";
import { getJob, listFeatures } from "@/lib/db";
import { startFeature } from "@/lib/featurePipeline";
import { CompanyId } from "@/types";

// Initialize the background scheduler when the server starts
import "@/lib/scheduler";

export async function GET() {
  const features = listFeatures();
  // Attach each stage's job output so the UI can render an expanded stage
  // without a per-feature round trip.
  const enriched = features.map((feature) => ({
    ...feature,
    stages: feature.stages.map((stage) => ({
      ...stage,
      jobOutput: stage.jobId ? getJob(stage.jobId)?.output : undefined,
    })),
  }));
  return NextResponse.json(enriched);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { companyId, title, goal } = body as {
    companyId: CompanyId;
    title: string;
    goal: string;
  };

  if (!companyId || !title || !goal) {
    return NextResponse.json({ error: "companyId, title, and goal are required" }, { status: 400 });
  }

  const result = startFeature(companyId, title, goal);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json(result, { status: 201 });
}
