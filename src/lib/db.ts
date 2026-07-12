import Database from "better-sqlite3";
import path from "path";
import { randomUUID } from "crypto";
import { Job, AgentDefinition, Feature, Directive, Pipeline } from "@/types";
import { SEED_AGENTS, COMPANIES } from "./agents";

const DB_PATH = path.join(process.cwd(), "data", "jobs.db");

let db: Database.Database | null = null;

function migrateIfNeeded(database: Database.Database): void {
  const columns = database
    .prepare("PRAGMA table_info(jobs)")
    .all() as Array<{ name: string }>;
  const columnNames = new Set(columns.map((c) => c.name));

  if (columnNames.has("agentType")) {
    // Migrate v1 schema (agentType/project) → v2 (agentRole/companyId)
    database.exec(`
      CREATE TABLE jobs_v2 (
        id TEXT PRIMARY KEY,
        agentRole TEXT NOT NULL,
        companyId TEXT NOT NULL DEFAULT 'proterate',
        title TEXT NOT NULL,
        prompt TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'queued',
        output TEXT NOT NULL DEFAULT '',
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );
      INSERT INTO jobs_v2 (id, agentRole, companyId, title, prompt, status, output, createdAt, updatedAt)
        SELECT id, agentType, 'proterate', title, prompt, status, output, createdAt, updatedAt FROM jobs;
      DROP TABLE jobs;
      ALTER TABLE jobs_v2 RENAME TO jobs;
    `);
  }
}

function migrateAgentsIfNeeded(database: Database.Database): void {
  const columns = database
    .prepare("PRAGMA table_info(agents)")
    .all() as Array<{ name: string }>;
  if (!columns.some((c) => c.name === "workspacePath")) {
    database.exec(`ALTER TABLE agents ADD COLUMN workspacePath TEXT`);
  }
}

function migrateCompanySettingsIfNeeded(database: Database.Database): void {
  const columns = database
    .prepare("PRAGMA table_info(company_settings)")
    .all() as Array<{ name: string }>;
  const columnNames = new Set(columns.map((c) => c.name));
  if (!columnNames.has("workspacesJson")) {
    database.exec(`ALTER TABLE company_settings ADD COLUMN workspacesJson TEXT DEFAULT '[]'`);
  }
}

function migrateJobsFeatureColumnsIfNeeded(database: Database.Database): void {
  const columns = database
    .prepare("PRAGMA table_info(jobs)")
    .all() as Array<{ name: string }>;
  const columnNames = new Set(columns.map((c) => c.name));
  if (!columnNames.has("featureId")) {
    database.exec(`ALTER TABLE jobs ADD COLUMN featureId TEXT`);
  }
  if (!columnNames.has("stageName")) {
    database.exec(`ALTER TABLE jobs ADD COLUMN stageName TEXT`);
  }
}

function migrateJobsDirectiveColumnsIfNeeded(database: Database.Database): void {
  const columns = database
    .prepare("PRAGMA table_info(jobs)")
    .all() as Array<{ name: string }>;
  const columnNames = new Set(columns.map((c) => c.name));
  if (!columnNames.has("directiveId")) {
    database.exec(`ALTER TABLE jobs ADD COLUMN directiveId TEXT`);
  }
  if (!columnNames.has("directiveRole")) {
    database.exec(`ALTER TABLE jobs ADD COLUMN directiveRole TEXT`);
  }
  if (!columnNames.has("directiveTaskId")) {
    database.exec(`ALTER TABLE jobs ADD COLUMN directiveTaskId TEXT`);
  }
}

function migrateDirectivesFailureReasonIfNeeded(database: Database.Database): void {
  const columns = database
    .prepare("PRAGMA table_info(directives)")
    .all() as Array<{ name: string }>;
  if (!columns.some((c) => c.name === "failureReason")) {
    database.exec(`ALTER TABLE directives ADD COLUMN failureReason TEXT`);
  }
}

function migrateJobsPipelineColumnsIfNeeded(database: Database.Database): void {
  const columns = database
    .prepare("PRAGMA table_info(jobs)")
    .all() as Array<{ name: string }>;
  const columnNames = new Set(columns.map((c) => c.name));
  if (!columnNames.has("pipelineId")) {
    database.exec(`ALTER TABLE jobs ADD COLUMN pipelineId TEXT`);
  }
  if (!columnNames.has("pipelineNodeId")) {
    database.exec(`ALTER TABLE jobs ADD COLUMN pipelineNodeId TEXT`);
  }
}

function seedAgentsIfEmpty(database: Database.Database): void {
  const { count } = database.prepare("SELECT COUNT(*) as count FROM agents").get() as { count: number };
  if (count > 0) return;

  const now = new Date().toISOString();
  const insert = database.prepare(
    `INSERT INTO agents (id, role, companyId, department, name, description, icon, color, systemPrompt, placeholder, workspacePath, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertAll = database.transaction(() => {
    for (const seed of SEED_AGENTS) {
      insert.run(
        randomUUID(),
        seed.role,
        seed.companyId,
        seed.department,
        seed.name,
        seed.description,
        seed.icon,
        seed.color,
        seed.systemPrompt,
        seed.placeholder,
        seed.workspacePath ?? null,
        now,
        now
      );
    }
  });
  insertAll();
}

// Backfills SEED_AGENTS entries added after first run (e.g. po/ux/qa) into
// existing installs, without touching agents the user has already customized.
function seedMissingAgents(database: Database.Database): void {
  const existing = new Set(
    (database.prepare("SELECT companyId, role FROM agents").all() as Array<{ companyId: string; role: string }>).map(
      (a) => `${a.companyId}:${a.role}`
    )
  );
  const missing = SEED_AGENTS.filter((seed) => !existing.has(`${seed.companyId}:${seed.role}`));
  if (missing.length === 0) return;

  const now = new Date().toISOString();
  const insert = database.prepare(
    `INSERT INTO agents (id, role, companyId, department, name, description, icon, color, systemPrompt, placeholder, workspacePath, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertAll = database.transaction(() => {
    for (const seed of missing) {
      insert.run(
        randomUUID(),
        seed.role,
        seed.companyId,
        seed.department,
        seed.name,
        seed.description,
        seed.icon,
        seed.color,
        seed.systemPrompt,
        seed.placeholder,
        seed.workspacePath ?? null,
        now,
        now
      );
    }
  });
  insertAll();
}

function seedCompanySettings(database: Database.Database): void {
  const { count } = database.prepare("SELECT COUNT(*) as count FROM company_settings").get() as { count: number };
  if (count > 0) return;

  const now = new Date().toISOString();
  const insert = database.prepare(
    `INSERT INTO company_settings (companyId, workspacePath, createdAt, updatedAt)
     VALUES (?, ?, ?, ?)`
  );
  const insertAll = database.transaction(() => {
    for (const company of COMPANIES) {
      insert.run(company.id, company.workspacePath ?? null, now, now);
    }
  });
  insertAll();
}

function getDb(): Database.Database {
  if (!db) {
    const { mkdirSync } = require("fs");
    mkdirSync(path.dirname(DB_PATH), { recursive: true });
    db = new Database(DB_PATH);
    db.exec(`
      CREATE TABLE IF NOT EXISTS jobs (
        id TEXT PRIMARY KEY,
        agentRole TEXT NOT NULL,
        companyId TEXT NOT NULL DEFAULT 'proterate',
        title TEXT NOT NULL,
        prompt TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'queued',
        output TEXT NOT NULL DEFAULT '',
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      )
    `);
    migrateIfNeeded(db);
    migrateJobsFeatureColumnsIfNeeded(db);
    migrateJobsDirectiveColumnsIfNeeded(db);
    migrateJobsPipelineColumnsIfNeeded(db);

    db.exec(`
      CREATE TABLE IF NOT EXISTS pipelines (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        origin TEXT NOT NULL DEFAULT 'human',
        companyId TEXT,
        title TEXT NOT NULL,
        goal TEXT NOT NULL,
        nodesJson TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'planning',
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      )
    `);

    db.exec(`
      CREATE TABLE IF NOT EXISTS features (
        id TEXT PRIMARY KEY,
        companyId TEXT NOT NULL,
        title TEXT NOT NULL,
        goal TEXT NOT NULL,
        stagesJson TEXT NOT NULL,
        currentStageIndex INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'in_progress',
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      )
    `);

    db.exec(`
      CREATE TABLE IF NOT EXISTS directives (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        goal TEXT NOT NULL,
        planJobId TEXT NOT NULL,
        tasksJson TEXT NOT NULL DEFAULT '[]',
        summaryJobId TEXT,
        status TEXT NOT NULL DEFAULT 'planning',
        failureReason TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      )
    `);
    migrateDirectivesFailureReasonIfNeeded(db);

    db.exec(`
      CREATE TABLE IF NOT EXISTS agents (
        id TEXT PRIMARY KEY,
        role TEXT NOT NULL,
        companyId TEXT NOT NULL,
        department TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        icon TEXT NOT NULL,
        color TEXT NOT NULL,
        systemPrompt TEXT NOT NULL,
        placeholder TEXT NOT NULL,
        workspacePath TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL,
        UNIQUE(companyId, role)
      )
    `);

    db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )
    `);

    db.exec(`
      CREATE TABLE IF NOT EXISTS company_settings (
        companyId TEXT PRIMARY KEY,
        workspacePath TEXT,
        workspacesJson TEXT DEFAULT '[]',
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      )
    `);
    migrateAgentsIfNeeded(db);
    migrateCompanySettingsIfNeeded(db);
    seedAgentsIfEmpty(db);
    seedMissingAgents(db);
    seedCompanySettings(db);
  }
  return db;
}

export function createJob(job: Job): Job {
  const db = getDb();
  db.prepare(
    `INSERT INTO jobs (id, agentRole, companyId, title, prompt, status, output, createdAt, updatedAt, featureId, stageName, directiveId, directiveRole, directiveTaskId, pipelineId, pipelineNodeId)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    job.id,
    job.agentRole,
    job.companyId,
    job.title,
    job.prompt,
    job.status,
    job.output,
    job.createdAt,
    job.updatedAt,
    job.featureId ?? null,
    job.stageName ?? null,
    job.directiveId ?? null,
    job.directiveRole ?? null,
    job.directiveTaskId ?? null,
    job.pipelineId ?? null,
    job.pipelineNodeId ?? null
  );
  return job;
}

export function getJob(id: string): Job | undefined {
  const db = getDb();
  return db.prepare("SELECT * FROM jobs WHERE id = ?").get(id) as Job | undefined;
}

export function listJobs(): Job[] {
  const db = getDb();
  return db.prepare("SELECT * FROM jobs ORDER BY createdAt DESC").all() as Job[];
}

export function updateJob(id: string, fields: Partial<Job>): void {
  const db = getDb();
  const updates = Object.entries(fields)
    .map(([k]) => `${k} = ?`)
    .join(", ");
  const values = [...Object.values(fields), new Date().toISOString(), id];
  db.prepare(`UPDATE jobs SET ${updates}, updatedAt = ? WHERE id = ?`).run(...values);
}

export function deleteJob(id: string): void {
  const db = getDb();
  db.prepare("DELETE FROM jobs WHERE id = ?").run(id);
}

export function listAgents(): AgentDefinition[] {
  const db = getDb();
  return db.prepare("SELECT * FROM agents ORDER BY companyId, createdAt").all() as AgentDefinition[];
}

export function listAgentsByCompany(companyId: string): AgentDefinition[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM agents WHERE companyId = ? ORDER BY createdAt")
    .all(companyId) as AgentDefinition[];
}

export function getAgentById(id: string): AgentDefinition | undefined {
  const db = getDb();
  return db.prepare("SELECT * FROM agents WHERE id = ?").get(id) as AgentDefinition | undefined;
}

export function getAgentByCompanyRole(companyId: string, role: string): AgentDefinition | undefined {
  const db = getDb();
  return db
    .prepare("SELECT * FROM agents WHERE companyId = ? AND role = ?")
    .get(companyId, role) as AgentDefinition | undefined;
}

export type NewAgent = Omit<AgentDefinition, "id" | "createdAt" | "updatedAt">;

export function createAgent(data: NewAgent): AgentDefinition {
  const db = getDb();
  const id = randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO agents (id, role, companyId, department, name, description, icon, color, systemPrompt, placeholder, workspacePath, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    data.role,
    data.companyId,
    data.department,
    data.name,
    data.description,
    data.icon,
    data.color,
    data.systemPrompt,
    data.placeholder,
    data.workspacePath ?? null,
    now,
    now
  );
  return { ...data, id, createdAt: now, updatedAt: now };
}

export function updateAgent(id: string, fields: Partial<NewAgent>): AgentDefinition | undefined {
  const db = getDb();
  const updates = Object.keys(fields);
  if (updates.length === 0) return getAgentById(id);
  const setClause = updates.map((k) => `${k} = ?`).join(", ");
  const values = updates.map((k) => fields[k as keyof NewAgent]);
  db.prepare(`UPDATE agents SET ${setClause}, updatedAt = ? WHERE id = ?`).run(
    ...values,
    new Date().toISOString(),
    id
  );
  return getAgentById(id);
}

export function deleteAgent(id: string): void {
  const db = getDb();
  db.prepare("DELETE FROM agents WHERE id = ?").run(id);
}

type FeatureRow = Omit<Feature, "stages"> & { stagesJson: string };

// Stage status is read live off the linked job's current status (so
// queued → running transitions show up without an extra write on every
// poll); only the terminal completed/failed state is persisted by
// advanceFeature, as a fallback if the job row is ever removed.
function rowToFeature(row: FeatureRow): Feature {
  const { stagesJson, ...rest } = row;
  const stages = (JSON.parse(stagesJson) as Feature["stages"]).map((stage) => {
    if (!stage.jobId) return stage;
    const job = getJob(stage.jobId);
    return job ? { ...stage, status: job.status } : stage;
  });
  return { ...rest, stages };
}

export function createFeature(feature: Feature): Feature {
  const db = getDb();
  db.prepare(
    `INSERT INTO features (id, companyId, title, goal, stagesJson, currentStageIndex, status, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    feature.id,
    feature.companyId,
    feature.title,
    feature.goal,
    JSON.stringify(feature.stages),
    feature.currentStageIndex,
    feature.status,
    feature.createdAt,
    feature.updatedAt
  );
  return feature;
}

export function getFeature(id: string): Feature | undefined {
  const db = getDb();
  const row = db.prepare("SELECT * FROM features WHERE id = ?").get(id) as FeatureRow | undefined;
  return row ? rowToFeature(row) : undefined;
}

export function listFeatures(): Feature[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM features ORDER BY createdAt DESC").all() as FeatureRow[];
  return rows.map(rowToFeature);
}

export function updateFeature(id: string, fields: Partial<Feature>): void {
  const db = getDb();
  const { stages, ...rest } = fields;
  const columns: Record<string, unknown> = { ...rest };
  if (stages !== undefined) columns.stagesJson = JSON.stringify(stages);
  const keys = Object.keys(columns);
  if (keys.length === 0) return;
  const setClause = keys.map((k) => `${k} = ?`).join(", ");
  const values = keys.map((k) => columns[k]);
  db.prepare(`UPDATE features SET ${setClause}, updatedAt = ? WHERE id = ?`).run(
    ...values,
    new Date().toISOString(),
    id
  );
}

export function deleteFeature(id: string): void {
  const db = getDb();
  db.prepare("DELETE FROM features WHERE id = ?").run(id);
}

type DirectiveRow = Omit<Directive, "tasks"> & { tasksJson: string };

// Task status is read live off the linked job's current status, mirroring
// rowToFeature above — only the terminal completed/failed state is persisted
// by advanceDirective, as a fallback if the job row is ever removed.
function rowToDirective(row: DirectiveRow): Directive {
  const { tasksJson, summaryJobId, failureReason, ...rest } = row;
  const tasks = (JSON.parse(tasksJson) as Directive["tasks"]).map((task) => {
    if (!task.jobId) return task;
    const job = getJob(task.jobId);
    return job ? { ...task, status: job.status } : task;
  });
  return {
    ...rest,
    summaryJobId: summaryJobId ?? undefined,
    failureReason: failureReason ?? undefined,
    tasks,
  };
}

export function createDirective(directive: Directive): Directive {
  const db = getDb();
  db.prepare(
    `INSERT INTO directives (id, title, goal, planJobId, tasksJson, summaryJobId, status, failureReason, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    directive.id,
    directive.title,
    directive.goal,
    directive.planJobId,
    JSON.stringify(directive.tasks),
    directive.summaryJobId ?? null,
    directive.status,
    directive.failureReason ?? null,
    directive.createdAt,
    directive.updatedAt
  );
  return directive;
}

export function getDirective(id: string): Directive | undefined {
  const db = getDb();
  const row = db.prepare("SELECT * FROM directives WHERE id = ?").get(id) as DirectiveRow | undefined;
  return row ? rowToDirective(row) : undefined;
}

export function listDirectives(): Directive[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM directives ORDER BY createdAt DESC").all() as DirectiveRow[];
  return rows.map(rowToDirective);
}

export function updateDirective(id: string, fields: Partial<Directive>): void {
  const db = getDb();
  const { tasks, ...rest } = fields;
  const columns: Record<string, unknown> = { ...rest };
  if (tasks !== undefined) columns.tasksJson = JSON.stringify(tasks);
  const keys = Object.keys(columns);
  if (keys.length === 0) return;
  const setClause = keys.map((k) => `${k} = ?`).join(", ");
  const values = keys.map((k) => columns[k]);
  db.prepare(`UPDATE directives SET ${setClause}, updatedAt = ? WHERE id = ?`).run(
    ...values,
    new Date().toISOString(),
    id
  );
}

export function deleteDirective(id: string): void {
  const db = getDb();
  db.prepare("DELETE FROM directives WHERE id = ?").run(id);
}

// ============================================================================
// Phase B: Pipeline CRUD operations
// ============================================================================

type PipelineRow = Omit<Pipeline, "nodes"> & { nodesJson: string };

function rowToPipeline(row: PipelineRow): Pipeline {
  const { nodesJson, ...rest } = row;
  const nodes = JSON.parse(nodesJson) as Pipeline["nodes"];
  // Live-patch each node's status from its linked job (if it exists)
  const patchedNodes = nodes.map((node) => {
    if (!node.jobId) return node;
    const job = getJob(node.jobId);
    return job ? { ...node, status: job.status } : node;
  });
  return { ...rest, nodes: patchedNodes };
}

export function createPipeline(pipeline: Pipeline): Pipeline {
  const db = getDb();
  db.prepare(
    `INSERT INTO pipelines (id, kind, origin, companyId, title, goal, nodesJson, status, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    pipeline.id,
    pipeline.kind,
    pipeline.origin,
    pipeline.companyId ?? null,
    pipeline.title,
    pipeline.goal,
    JSON.stringify(pipeline.nodes),
    pipeline.status,
    pipeline.createdAt,
    pipeline.updatedAt
  );
  return pipeline;
}

export function getPipeline(id: string): Pipeline | undefined {
  const db = getDb();
  const row = db.prepare("SELECT * FROM pipelines WHERE id = ?").get(id) as PipelineRow | undefined;
  return row ? rowToPipeline(row) : undefined;
}

export function listPipelines(kind?: string): Pipeline[] {
  const db = getDb();
  if (kind) {
    const rows = db
      .prepare("SELECT * FROM pipelines WHERE kind = ? ORDER BY createdAt DESC")
      .all(kind) as PipelineRow[];
    return rows.map(rowToPipeline);
  }
  const rows = db.prepare("SELECT * FROM pipelines ORDER BY createdAt DESC").all() as PipelineRow[];
  return rows.map(rowToPipeline);
}

export function updatePipeline(id: string, fields: Partial<Pipeline>): void {
  const db = getDb();
  const { nodes, ...rest } = fields;
  const columns: Record<string, unknown> = { ...rest };
  if (nodes !== undefined) columns.nodesJson = JSON.stringify(nodes);
  const keys = Object.keys(columns);
  if (keys.length === 0) return;
  const setClause = keys.map((k) => `${k} = ?`).join(", ");
  const values = keys.map((k) => columns[k]);
  db.prepare(`UPDATE pipelines SET ${setClause}, updatedAt = ? WHERE id = ?`).run(
    ...values,
    new Date().toISOString(),
    id
  );
}

export function deletePipeline(id: string): void {
  const db = getDb();
  db.prepare("DELETE FROM pipelines WHERE id = ?").run(id);
}

// ============================================================================
// Phase D: Settings (autonomy configuration)
// ============================================================================

export function getSetting(key: string): string | null {
  const db = getDb();
  const row = db.prepare("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | undefined;
  return row?.value ?? null;
}

export function setSetting(key: string, value: string): void {
  const db = getDb();
  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(key, value);
}

export function getSettingAsNumber(key: string, defaultValue: number): number {
  const val = getSetting(key);
  if (!val) return defaultValue;
  const num = parseInt(val, 10);
  return isNaN(num) ? defaultValue : num;
}

export function getSettingAsBoolean(key: string, defaultValue: boolean): boolean {
  const val = getSetting(key);
  if (!val) return defaultValue;
  return val === "true" || val === "1" || val === "yes";
}

// ============================================================================
// Company Settings
// ============================================================================

export type WorkspaceProfile = {
  name: string;
  path: string;
  roles?: string[]; // Agent roles that use this workspace (e.g., ["fe", "ux"], ["backend", "eng"])
};

export type CompanySetting = {
  companyId: string;
  workspacePath: string | null; // Default/fallback workspace
  workspaces: WorkspaceProfile[]; // Named workspace profiles
  createdAt: string;
  updatedAt: string;
};

type CompanySettingRow = Omit<CompanySetting, "workspaces"> & { workspacesJson: string };

function rowToCompanySetting(row: CompanySettingRow): CompanySetting {
  return {
    ...row,
    workspaces: row.workspacesJson ? JSON.parse(row.workspacesJson) : [],
  };
}

export function listCompanySettings(): CompanySetting[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM company_settings ORDER BY companyId").all() as CompanySettingRow[];
  return rows.map(rowToCompanySetting);
}

export function getCompanySetting(companyId: string): CompanySetting | undefined {
  const db = getDb();
  const row = db.prepare("SELECT * FROM company_settings WHERE companyId = ?").get(companyId) as CompanySettingRow | undefined;
  return row ? rowToCompanySetting(row) : undefined;
}

export function updateCompanySetting(
  companyId: string,
  data: { workspacePath?: string | null; workspaces?: WorkspaceProfile[] }
): CompanySetting | undefined {
  const db = getDb();

  // Get current values to preserve what wasn't updated
  const current = getCompanySetting(companyId);
  const workspacePath = data.workspacePath !== undefined ? data.workspacePath : current?.workspacePath ?? null;
  const workspaces = data.workspaces !== undefined ? data.workspaces : current?.workspaces ?? [];
  const now = new Date().toISOString();
  const createdAt = current?.createdAt ?? now;

  try {
    // Use INSERT OR REPLACE to handle both create and update
    const stmt = db.prepare(
      "INSERT OR REPLACE INTO company_settings (companyId, workspacePath, workspacesJson, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)"
    );

    stmt.run(companyId, workspacePath, JSON.stringify(workspaces), createdAt, now);
    console.log("Updated company setting in DB:", { companyId, workspacePath, workspaces });
  } catch (err) {
    console.error("Failed to update company setting:", err);
    throw err;
  }

  // Read back the saved value
  const stmt2 = db.prepare("SELECT * FROM company_settings WHERE companyId = ?");
  const row = stmt2.get(companyId) as CompanySettingRow | undefined;

  if (!row) {
    console.error("Could not read back company setting after update:", { companyId });
    return undefined;
  }

  const result = rowToCompanySetting(row);
  console.log("Read back company setting:", { companyId, result });
  return result;
}

export function getWorkspaceForAgent(companyId: string, agentRole: string): string | null {
  const setting = getCompanySetting(companyId);
  if (!setting) return null;

  // Check if there's a workspace profile for this agent's role
  const workspace = setting.workspaces.find((w) =>
    w.roles && w.roles.some((r) => r.toLowerCase() === agentRole.toLowerCase())
  );

  if (workspace) return workspace.path;
  return setting.workspacePath; // Fall back to default
}
