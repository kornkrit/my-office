import { NextRequest, NextResponse } from "next/server";
import { listCompanySettings, getCompanySetting, updateCompanySetting } from "@/lib/db";
import { COMPANIES } from "@/lib/agents";

export async function GET() {
  const settings = listCompanySettings();

  // Ensure all companies have settings, creating defaults if needed
  const allSettings = COMPANIES.map((company) => {
    const existing = settings.find((s) => s.companyId === company.id);
    if (existing) return existing;

    // Create default setting for this company if it doesn't exist
    const defaultSetting = {
      companyId: company.id,
      workspacePath: company.workspacePath || null,
      workspaces: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Persist it
    updateCompanySetting(company.id, {
      workspacePath: defaultSetting.workspacePath,
      workspaces: defaultSetting.workspaces,
    });

    return defaultSetting;
  });

  return NextResponse.json(allSettings);
}
