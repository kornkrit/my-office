import { NextResponse, NextRequest } from "next/server";
import { getJob, getAgentByCompanyRole } from "@/lib/db";
import { analyzeAgentThinking } from "@/lib/agentThinking";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const job = getJob(id);

  if (!job) {
    return NextResponse.json(
      { error: "Job not found" },
      { status: 404 }
    );
  }

  // Get agent details to include system prompt
  const agent = getAgentByCompanyRole(job.companyId, job.agentRole);

  const analysis = analyzeAgentThinking({
    id: job.id,
    agentRole: job.agentRole,
    companyId: job.companyId,
    prompt: job.prompt,
    output: job.output,
    systemPrompt: agent?.systemPrompt,
  });

  return NextResponse.json(analysis);
}
