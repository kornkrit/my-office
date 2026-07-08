import { NextRequest, NextResponse } from "next/server";
import { listPipelines, getPipeline } from "@/lib/db";
import { startPipeline } from "@/lib/pipelineEngine";
import { CompanyId, Pipeline } from "@/types";

export async function GET(req: NextRequest) {
  const kind = req.nextUrl.searchParams.get("kind");
  const pipelines = listPipelines(kind ?? undefined);
  return NextResponse.json(pipelines);
}

export async function POST(req: NextRequest) {
  const body = await req.json() as {
    kind?: "feature" | "directive";
    companyId?: CompanyId;
    title: string;
    goal: string;
    origin?: "human" | "sirikorn";
  };

  const { kind = "directive", companyId, title, goal, origin = "human" } = body;

  const result = startPipeline(kind, companyId, title, goal, origin);

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json(result, { status: 201 });
}
