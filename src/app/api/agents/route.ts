import { NextRequest, NextResponse } from "next/server";
import { createAgent, listAgents, listAgentsByCompany, NewAgent } from "@/lib/db";

export async function GET(req: NextRequest) {
  const companyId = req.nextUrl.searchParams.get("companyId");
  const agents = companyId ? listAgentsByCompany(companyId) : listAgents();
  return NextResponse.json(agents);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { role, companyId, department, name, description, icon, color, systemPrompt, placeholder, workspacePath } = body as Partial<NewAgent>;

  if (!role || !companyId || !department || !name || !description || !icon || !color || !systemPrompt || !placeholder) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  try {
    const agent = createAgent({ role, companyId, department, name, description, icon, color, systemPrompt, placeholder, workspacePath });
    return NextResponse.json(agent, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message.includes("UNIQUE")) {
      return NextResponse.json({ error: "An agent with this role already exists for this company" }, { status: 409 });
    }
    throw err;
  }
}
