export type WorkspaceProfile = {
  name: string;
  path: string;
  roles?: string[];
};

export type CompanySetting = {
  companyId: string;
  workspacePath: string | null;
  workspaces: WorkspaceProfile[];
  createdAt: string;
  updatedAt: string;
};

export const COMMON_ROLES = [
  "po",
  "ux",
  "design",
  "eng",
  "backend",
  "frontend",
  "qa",
  "marketing",
  "research",
];
