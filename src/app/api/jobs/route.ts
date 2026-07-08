import { NextRequest, NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import { createJob, listJobs } from "@/lib/db";
import { AgentRole, CompanyId, Job } from "@/types";

// Initialize the background scheduler when the server starts
import "@/lib/scheduler";

export async function GET() {
  const jobs = listJobs();
  return NextResponse.json(jobs);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { companyId, agentRole, title, prompt } = body as {
    companyId: CompanyId;
    agentRole: AgentRole;
    title: string;
    prompt: string;
  };

  if (!companyId || !agentRole || !title || !prompt) {
    return NextResponse.json(
      { error: "companyId, agentRole, title, and prompt are required" },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const job: Job = {
    id: uuid(),
    companyId,
    agentRole,
    title,
    prompt,
    status: "queued",
    output: "",
    createdAt: now,
    updatedAt: now,
  };

  createJob(job);

  // The scheduler (see @/lib/scheduler) picks this up once it's within
  // working hours — it's the sole place jobs transition to "running".
  return NextResponse.json(job, { status: 201 });
}
