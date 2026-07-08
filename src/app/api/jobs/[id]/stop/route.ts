import { NextRequest, NextResponse } from "next/server";
import { getJob } from "@/lib/db";
import { cancelJob } from "@/lib/runner";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = getJob(id);
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const cancelled = cancelJob(id);
  if (!cancelled) {
    return NextResponse.json(
      { error: "Job has no running process to stop (it may already be finished, or orphaned from a previous server run)" },
      { status: 409 }
    );
  }

  return NextResponse.json({ ok: true });
}
