import { NextRequest, NextResponse } from "next/server";
import { deleteAgent, getAgentById, NewAgent, updateAgent } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const agent = getAgentById(id);
  if (!agent) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(agent);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getAgentById(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const fields = body as Partial<NewAgent>;

  try {
    const agent = updateAgent(id, fields);
    return NextResponse.json(agent);
  } catch (err) {
    if (err instanceof Error && err.message.includes("UNIQUE")) {
      return NextResponse.json({ error: "An agent with this role already exists for this company" }, { status: 409 });
    }
    throw err;
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getAgentById(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  deleteAgent(id);
  return new NextResponse(null, { status: 204 });
}
