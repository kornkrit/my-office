# Agent Thinking Review System - Implementation Summary

## What Was Built

A complete system for capturing, analyzing, and reviewing agent reasoning to improve prompts. The system automatically extracts thinking patterns from agent outputs and suggests prompt improvements.

## Components Created

### 1. **Core Analysis Engine** (`src/lib/agentThinking.ts`)
- `analyzeAgentThinking()` - Main function that analyzes job output
- `extractThinkingSteps()` - Breaks down output into logical reasoning phases
- `extractKeyInsights()` - Identifies main conclusions and decisions
- `analyzePromptAlignment()` - Checks how well agent followed system prompt
- `suggestPromptImprovements()` - Generates actionable prompt enhancements
- `createThinkingSummary()` - Formats analysis as readable markdown

**Key Features:**
- Automatic detection of reasoning steps from natural text structure
- Pattern matching for causal reasoning, trade-offs, and evidence
- Role-specific improvement suggestions based on agent type
- Identifies gaps in prompt compliance

### 2. **API Endpoint** (`src/app/api/jobs/[id]/thinking/route.ts`)
```
GET /api/jobs/{jobId}/thinking
```
Returns detailed thinking analysis including:
- Reasoning steps with phase labels
- Key insights extracted from output
- Prompt strengths and gaps
- Suggested improvements with rationale

### 3. **UI Components**

#### AgentThinkingViewer (`src/components/AgentThinkingViewer.tsx`)
- Displays analysis in a comprehensive card layout
- Shows reasoning steps in expandable table format
- Highlights prompt strengths and gaps
- Lists suggested improvements with visual hierarchy
- Color-coded sections (green for strengths, yellow for gaps, purple for improvements)

#### Enhanced JobCard (`src/components/JobCard.tsx`)
- Added "Agent Thinking" tab alongside raw output
- Tab appears only for completed/failed jobs
- One-click access to full thinking analysis
- Seamless navigation between output and thinking views

### 4. **Dashboard Page** (`src/app/thinking/page.tsx`)
Full-page dashboard at `/thinking` featuring:
- **Statistics**: Total jobs analyzed, agents with gaps, avg suggestions
- **Filtering**: By company, agent role, or "gaps only"
- **Analysis Grid**: Card layout for each job showing:
  - Reasoning steps summary
  - Strengths and gaps side-by-side
  - Suggested improvements (clickable)
  - Link to full job details

### 5. **Navigation Integration**
- Added "Thinking" link to main header navigation
- Brain icon for visual identification
- Accessible from all pages via top navigation

## How It Works: The Analysis Pipeline

### 1. Output Parsing
When a job completes, the system:
- Splits output by common section markers (headers, lists, breaks)
- Labels each section as a reasoning step
- Extracts the first line as a phase name

### 2. Pattern Recognition
Scans for:
- Explicit conclusions/findings keywords
- Decision indicators ("decided", "chose", "determined")
- Causal reasoning ("because", "since", "therefore")
- Trade-off analysis ("vs", "trade-off")
- Evidence patterns (numbers, "specific", "example")

### 3. Prompt Alignment Scoring
Compares agent output against system prompt by:
- Extracting directives from system prompt
- Checking if output reflects those directives
- Assigning strength/gap labels with evidence

### 4. Improvement Generation
Suggests enhancements based on:
- Output structure (missing headers/formatting)
- Reasoning quality (lack of "because" statements)
- Compliance gaps (missing acceptance criteria, evidence)
- Role-specific patterns (QA needs "pass/fail", coders need code examples)

## Integration Points

### Database
No schema changes required. Analysis is computed on-demand from existing `Job.output` and `Job.systemPrompt`.

### Scheduler
No changes. Jobs run normally; analysis happens after completion.

### Frontend
Minimal changes:
- Added `AgentThinkingViewer` component (new)
- Modified `JobCard` to show tabs (backward compatible)
- Added `/thinking` page (new route)
- Added navigation link

## Example Analysis Output

```
Agent Thinking Analysis - Product Owner

Reasoning Steps:
1. Step 1: Requirement Analysis
2. Step 2: User Story Definition  
3. Step 3: Acceptance Criteria

Key Insights:
💡 Main conclusion: Feature should support bulk export
💡 Decision: Defer real-time sync to Phase 2

Prompt Alignment:
✓ Agent provided specific details
✓ Agent used structured formatting
✓ Agent kept response concise

Gaps:
⚠️ Output could use better structure

Suggested Improvements:
💡 Prompt could emphasize verification: 'Mark each criterion as pass/fail with evidence'
💡 Add AC guidance: 'Always include clear acceptance criteria'
```

## Usage Workflow

### For Prompt Iteration:
1. Run a job with an agent
2. After completion, click "Agent Thinking" tab
3. Review suggested improvements
4. Go to `/agents` and edit system prompt
5. Test with a new job to verify improvement

### For Pattern Analysis:
1. Navigate to `/thinking` dashboard
2. Filter by company or agent role
3. Check "Only show agents with gaps"
4. Identify common patterns
5. Create targeted prompt improvements

### For Documentation:
1. See `THINKING_GUIDE.md` for detailed usage instructions
2. Best practices and common improvements by role
3. API endpoint documentation
4. Troubleshooting guide

## Key Design Decisions

### ✓ On-Demand Analysis
- Computed when requested, not stored
- No database bloat
- Analysis logic can be updated without backfill
- Lightweight API responses

### ✓ Pattern-Based, Not ML
- Uses keyword/regex patterns for reliability
- No external dependencies
- Works with any agent output
- Easy to understand and debug

### ✓ Contextual Suggestions
- Suggestions vary by role (QA vs Engineer vs Researcher)
- Based on observed output characteristics
- Actionable and specific ("Add: 'Include...'")

### ✓ Backward Compatible
- No breaking changes to existing APIs
- Analysis is optional (new tab, separate page)
- Jobs work exactly as before

## Testing

The system should be tested with:
1. **Different agent types**: Test analysis on PO, QA, Coder, Researcher outputs
2. **Edge cases**: Very short outputs, very long outputs, unstructured outputs
3. **Prompt iterations**: Run same job with improved prompt, verify suggestions change
4. **Dashboard filters**: Test all filter combinations
5. **Mobile**: Ensure thinking viewer and dashboard are responsive

## Future Enhancements

Possible additions (not implemented):
- **A/B Testing**: Compare metrics between prompt versions
- **Feedback Loop**: Tag suggestions as "helpful" or "not helpful"
- **Prompt Library**: Save proven prompt patterns
- **Team Sharing**: Export/import prompt improvements
- **Metrics Tracking**: Graph improvements over time
- **Webhook Notifications**: Alert when agents have gaps
- **Custom Analyzers**: Allow role-specific analysis rules

## Files Changed/Added

### New Files
- `src/lib/agentThinking.ts` - Analysis engine
- `src/components/AgentThinkingViewer.tsx` - Thinking display component
- `src/app/api/jobs/[id]/thinking/route.ts` - API endpoint
- `src/app/thinking/page.tsx` - Dashboard page
- `THINKING_GUIDE.md` - User guide
- `AGENT_THINKING_IMPLEMENTATION.md` - This file

### Modified Files
- `src/components/JobCard.tsx` - Added thinking tab
- `src/app/page.tsx` - Added navigation link

### No Changes
- Database schema
- Job execution logic
- Scheduler
- API routes (other than new thinking endpoint)

## Getting Started

1. **View Analysis for a Job**
   - Run a job and let it complete
   - Expand the job card
   - Click "Agent Thinking" tab

2. **Browse All Analyses**
   - Click "Thinking" in top navigation
   - Filter by company/agent/gaps
   - Review patterns and suggestions

3. **Improve a Prompt**
   - Find a suggested improvement that resonates
   - Go to `/agents` and edit the system prompt
   - Copy the suggestion text into the prompt
   - Test with a new job to see if it works

4. **Read the Guide**
   - See `THINKING_GUIDE.md` for best practices
   - Examples of before/after prompts
   - Common improvements by role
