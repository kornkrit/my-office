# AI Agent Office - Project Documentation

A Next.js-based web application for managing and monitoring AI agents working across multiple companies/teams. The system orchestrates autonomous agents powered by Anthropic Claude API to execute tasks across different roles and departments.

---

## Quick Start

```bash
npm install          # Install dependencies
npm run dev          # Start dev server on port 6006
npm run build        # Production build
npm run lint         # Run ESLint
```

**Tech Stack:**
- Next.js 16.2.9 (App Router)
- React 19.2.4 with TypeScript
- Tailwind CSS 4
- SQLite (better-sqlite3)
- Anthropic Claude SDK v0.106.0

---

## Project Structure

```
src/
├── app/                      # Next.js App Router pages & API routes
│   ├── page.tsx             # Job management dashboard
│   ├── agents/              # Agent administration UI
│   ├── features/            # Feature pipeline UI
│   ├── office/              # Virtual office visualization
│   ├── sirikorn/            # CEO directive management UI
│   ├── api/                 # Backend API routes
│   │   ├── agents/          # Agent CRUD operations
│   │   ├── features/        # Feature pipeline management
│   │   ├── jobs/            # Job execution & streaming
│   │   └── directives/      # Sirikorn directive management
│   └── layout.tsx
├── components/              # React UI components
├── lib/
│   ├── db.ts               # SQLite database layer
│   ├── agents.ts           # Agent definitions & seed data
│   ├── runner.ts           # Job execution via Claude CLI
│   ├── featurePipeline.ts  # Multi-stage feature workflow
│   ├── directivePipeline.ts # Cross-company task delegation
│   ├── scheduler.ts        # Job queue & scheduling logic
│   ├── workingHours.ts     # Office hours enforcement
│   └── types.ts            # Shared type definitions
├── types/                  # TypeScript type definitions
└── data/                   # SQLite database file
```

---

## Features

### 1. Job Management Dashboard (`/`)

**Purpose:** Central hub for creating, monitoring, and managing AI agent jobs.

**Capabilities:**
- Create new jobs for different agents
- Real-time SSE streaming of job output in the browser
- Filter and view jobs by company
- Monitor job status (queued, running, completed, failed)
- Stop or delete running/completed jobs
- Real-time status counts displayed in the header

**Key Components:**
- Job creation form with agent and company selection
- Live job list with output streaming
- Status indicators and color-coded job states
- Job output terminal-style viewer

**Implementation:**
- Jobs are queued in SQLite
- Scheduler polls every 5 seconds for queued jobs
- Runner spawns CLI process to execute Claude with agent's system prompt
- Output streams via Server-Sent Events (SSE) to frontend
- Database updated with final output upon completion

---

### 2. Agent Administration (`/agents`)

**Purpose:** Create, edit, and manage AI agent definitions and configurations.

**Capabilities:**
- Create agents with custom system prompts and role definitions
- Organize agents by company and department
- Edit existing agent system prompts and metadata
- Delete agents (with safety checks)
- View agent details including role, company, and department assignments
- Seed data includes predefined agents for each department

**Agent Structure:**
- **Name:** Agent identifier
- **System Prompt:** Instructions that guide the agent's behavior
- **Role:** Job title/position (e.g., Product Manager, Engineer, Designer)
- **Company:** Organization affiliation
- **Department:** Functional area (Executive, Dev, Marketing, Research, Financial, Data Science)
- **Working Directory:** Optional git repo path for isolated workspaces

**Key Components:**
- Agent form with syntax validation for system prompts
- Agent card display with edit/delete controls
- Company and department filters
- Placeholder support for dynamic prompts (e.g., {{company}}, {{role}})

---

### 3. Feature Pipeline (`/features`)

**Purpose:** Orchestrate multi-stage feature development workflow through coordinated agent jobs.

**Workflow Stages:**
- **Requirements** → UX Design → Backend → Frontend → QA → Sign-off
- Or simplified flow for companies without full dev teams
- Final PO sign-off completes the feature

**How It Works:**
1. User submits a feature goal (title and description)
2. System automatically creates sequential jobs for each pipeline stage
3. Each stage runs with context from all previous stages
4. Can support parallel execution across multiple companies
5. Final sign-off marks feature as complete
6. Visual progress tracking shows stage completion

**Key Features:**
- Auto-progression through stages
- Context carryover between stages
- Company-specific variations in pipeline
- Parallel multi-company feature development
- Status tracking (planned, in-progress, completed)

**Key Components:**
- Feature creation form with goal input
- Feature card showing stage progress
- Stage output display with full context
- Next/previous stage navigation

---

### 4. Virtual Office (`/office`)

**Purpose:** Pixel-art visualization of agent activity and organizational structure.

**Display Elements:**
- Animated pixel-art characters representing each agent
- Agents organized by company and department
- Live activity status indicators (working/idle/resting)
- Break room area where idle agents congregate
- Real-time updates every 3 seconds
- Visual feedback for agent state changes

**Features:**
- Shows current job assignments for active agents
- Displays agent department and company affiliation
- Provides visual interest and engagement for monitoring
- Animated transitions between states

**Implementation:**
- React component with CSS animations
- Polls job status every 3 seconds
- Maps agent data to pixel-art sprites
- Responsive grid layout for office space

---

### 5. Sirikorn's Office (`/sirikorn`)

**Purpose:** CEO-level cross-company task coordination and delegation system.

**What is Sirikorn?**
Sirikorn is the "CEO Agent" - a top-level coordinator that breaks down high-level directives into delegated tasks across multiple companies.

**Workflow:**
1. Chairman submits a directive (high-level request)
2. Sirikorn analyzes the request and creates an execution plan
3. Plan is automatically decomposed into 1-6 delegated sub-tasks
4. Each sub-task is assigned to a specific company
5. All sub-tasks run in parallel across companies
6. Final synthesis combines results into a report for the Chairman

**Three Phases:**
1. **Plan Phase:** Sirikorn creates execution strategy
2. **Delegation Phase:** Sub-tasks run in parallel on assigned companies
3. **Synthesis Phase:** Results aggregated into final report

**Features:**
- Cross-company task coordination
- Automatic task decomposition
- Parallel execution across teams
- Result synthesis and reporting
- Office hours enforcement (working days only)
- Audit trail of plans → delegations → synthesis

**Key Components:**
- Directive creation form
- Directive card showing phase progress
- Sub-task display with company assignments
- Final synthesis result viewer
- Office hours validation

---

## Database Schema

**Tables:**

### `jobs`
```
- id: string (primary key)
- agentId: string
- prompt: string
- output: string (nullable)
- status: 'queued' | 'running' | 'completed' | 'failed'
- createdAt: number (timestamp)
- updatedAt: number (timestamp)
```

### `agents`
```
- id: string (primary key)
- name: string
- systemPrompt: string
- role: string
- company: string
- department: string
- workingDirectory: string (nullable)
- createdAt: number (timestamp)
```

### `features`
```
- id: string (primary key)
- title: string
- description: string
- status: 'planned' | 'in-progress' | 'completed'
- stages: JSON (array of stage definitions)
- currentStageIndex: number
- jobIds: JSON (array of job IDs per stage)
- createdAt: number (timestamp)
```

### `directives`
```
- id: string (primary key)
- request: string
- plan: string (Sirikorn's analysis)
- delegatedTasks: JSON (array of task definitions)
- results: JSON (compiled results from all companies)
- status: 'planning' | 'delegating' | 'synthesizing' | 'complete'
- createdAt: number (timestamp)
```

---

## API Routes

### Jobs
- `GET /api/jobs` - List all jobs
- `POST /api/jobs` - Create new job
- `GET /api/jobs/[id]` - Get specific job
- `DELETE /api/jobs/[id]` - Delete job
- `POST /api/jobs/[id]/stop` - Stop running job
- `POST /api/jobs/[id]/stream` - Stream job execution (SSE)

### Agents
- `GET /api/agents` - List all agents
- `POST /api/agents` - Create new agent
- `GET /api/agents/[id]` - Get specific agent
- `PUT /api/agents/[id]` - Update agent
- `DELETE /api/agents/[id]` - Delete agent

### Features
- `GET /api/features` - List all features
- `POST /api/features` - Create new feature
- `GET /api/features/[id]` - Get specific feature
- `DELETE /api/features/[id]` - Delete feature

### Directives
- `GET /api/directives` - List all directives
- `POST /api/directives` - Create new directive
- `GET /api/directives/[id]` - Get specific directive
- `DELETE /api/directives/[id]` - Delete directive

---

## Organizations

### Companies (4 predefined)
1. **Sirikorn's Office** - Executive floor (CEO coordination)
2. **Proterate** - Product intelligence (Dev, Research, Marketing)
3. **ProterateX** - Experimental research (Dev, Data Science, Marketing)
4. **Trader** - Trade analytics (Dev, Financial)

### Departments (6 types)
- Executive
- Dev
- Marketing
- Research
- Financial
- Data Science

---

## Key Implementation Patterns

### Real-time Streaming
- Server-Sent Events (SSE) for live job output
- Immediate UI updates as job executes
- Full output history available after completion

### Automatic Stage Progression
- Features automatically advance through pipeline stages
- Each stage has full context of previous stages
- No manual intervention required for progression

### Parallel Delegation
- Directives split work across companies concurrently
- Sirikorn coordinates complex cross-team tasks
- Results synthesized into single report

### Workspace Isolation
- Each agent/company can run in separate git repos
- Working directory configuration per agent
- Prevents cross-contamination of workspaces

### Context Propagation
- Each job includes previous job outputs
- Pipeline stages build on prior results
- Context window preserved across stages

### Office Hours Enforcement
- Sirikorn directives respect business hours
- Working days only (Monday-Friday)
- Prevents off-hours task delegation

---

## Development Notes

### Breaking Changes from Standard Next.js
- See `AGENTS.md` for API and convention differences
- Always review relevant guides in `node_modules/next/dist/docs/`
- Pay attention to deprecation notices

### Important Conventions
- Use App Router (not Pages Router)
- TypeScript required for type safety
- Tailwind CSS for styling
- SQLite for local data persistence

### Running Jobs
- Jobs execute via Claude CLI (child process)
- Agent system prompt embedded in XML tags
- Output captured and streamed to frontend
- Failures logged with error messages

---

@AGENTS.md
