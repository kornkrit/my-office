import { NextRequest, NextResponse } from "next/server";
import { getCompanySetting, updateCompanySetting, WorkspaceProfile } from "@/lib/db";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ companyId: string }> }
) {
  const { companyId } = await params;
  const setting = getCompanySetting(companyId);

  if (!setting) {
    return NextResponse.json({ error: "Company not found" }, { status: 404 });
  }

  return NextResponse.json(setting);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ companyId: string }> }
) {
  const { companyId } = await params;
  console.log("PUT /api/company-settings/[companyId]", { companyId });

  const body = await request.json();
  console.log("Request body:", body);
  const { workspacePath, workspaces } = body;

  if (workspacePath !== undefined && typeof workspacePath !== "string" && workspacePath !== null) {
    return NextResponse.json(
      { error: "workspacePath must be a string or null" },
      { status: 400 }
    );
  }

  if (workspaces !== undefined && !Array.isArray(workspaces)) {
    return NextResponse.json(
      { error: "workspaces must be an array" },
      { status: 400 }
    );
  }

  console.log("Calling updateCompanySetting with:", {
    companyId,
    workspacePath: workspacePath ?? undefined,
    workspaces: workspaces ?? undefined,
  });

  const updated = updateCompanySetting(companyId, {
    workspacePath: workspacePath ?? undefined,
    workspaces: workspaces ?? undefined,
  });

  console.log("updateCompanySetting returned:", updated);

  if (!updated) {
    return NextResponse.json({ error: "Company not found" }, { status: 404 });
  }

  return NextResponse.json(updated);
}
