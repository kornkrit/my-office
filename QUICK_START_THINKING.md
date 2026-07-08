# Agent Thinking Review - Quick Start

## What You Can Do Now

| Feature | Location | Purpose |
|---------|----------|---------|
| **View Agent Thinking** | Job card → "Agent Thinking" tab | See how an agent reasoned through a task |
| **See Reasoning Steps** | Job thinking tab → Reasoning Steps table | Understand agent's analysis phases |
| **Review Prompt Alignment** | Job thinking tab → Prompt Alignment | Check if agent followed instructions |
| **Get Improvement Ideas** | Job thinking tab → Suggested Improvements | Actionable prompt enhancements |
| **Analyze Multiple Jobs** | Navigate to `/thinking` | See patterns across all agents |
| **Filter Analyses** | `/thinking` page filters | Focus on specific companies/agents/gaps |
| **Edit Prompts** | `/agents` page | Update agent system prompts |

## 3-Minute Walkthrough

### 1. Run a Job
```
1. Go to homepage (/)
2. Click "Manual" in top nav (testing only)
3. Create a job for any agent with a realistic task
4. Wait for job to complete
```

### 2. Review Agent Thinking
```
1. Find the completed job in the list
2. Click the job card to expand it
3. Click "Agent Thinking" tab (next to "Output")
4. You'll see:
   - Reasoning steps the agent took
   - Key insights/conclusions
   - Prompt strengths/gaps
   - Suggested improvements
```

### 3. Improve the Prompt (Optional)
```
1. Copy one of the suggested improvements
2. Go to /agents
3. Find the agent's card
4. Click "Edit" 
5. Paste the improvement into the system prompt
6. Save and test with a new job
```

## The Analysis, Explained

### Reasoning Steps Table
Shows each phase of the agent's thinking:
- **Phase**: Auto-labeled reasoning stage (e.g., "Analysis", "Decision")
- **Summary**: Brief overview of that step
- **View**: Click to expand and read full details

### Prompt Alignment
Two-column view of what went well and what could improve:
- **✓ Strengths**: Agent correctly followed your instructions
- **⚠️ Gaps**: Things the agent missed or did poorly

### Suggested Improvements
Concrete additions you can make to the system prompt:
```
❌ Old: "You are a QA Engineer. Verify features."
✅ New: "You are a QA Engineer. Verify features against requirements.
For every task:
- Walk through each acceptance criterion and mark it pass/fail with evidence
- End with a clear verdict: ready to ship, or not, and why"
```

## Key Insights by Role

### Product Owner
Prompts should encourage:
- ✓ Specific acceptance criteria
- ✓ Clear user stories
- ✓ Decisive go/no-go decisions

### QA Engineer
Prompts should ensure:
- ✓ Pass/fail marks with evidence
- ✓ Bug descriptions with steps to reproduce
- ✓ Clear verdict

### Coder
Prompts should ask for:
- ✓ Production-ready code (no TODOs)
- ✓ Edge case handling
- ✓ Brief explanation before code

### Researcher
Prompts should require:
- ✓ Executive summary first
- ✓ Key findings highlighted
- ✓ Uncertainty flagged

### Analyst
Prompts should stress:
- ✓ Core analytical question stated
- ✓ Data presented in tables/lists
- ✓ Recommendations with confidence levels

## Common Patterns to Look For

| Pattern | Meaning | Fix |
|---------|---------|-----|
| No structured steps detected | Output is rambling, not organized | Add: "Use headers and bullet points" |
| No evidence of causal reasoning | Agent not explaining "why" | Add: "Explain your reasoning for each decision" |
| Very long output (2000+ words) | Agent is verbose | Add: "Keep your response under 500 words" |
| Missing acceptance criteria (if PO) | Didn't follow role-specific guidance | Add: "Always include acceptance criteria" |
| Missing pass/fail marks (if QA) | Not being rigorous enough | Add: "Mark each criterion as pass/fail" |

## The Dashboard (`/thinking`)

High-level view of all job analyses:

**Statistics Section**
- Total jobs analyzed
- Agents with gaps (need improvement)
- Average suggestions per job

**Analysis Cards** (one per job)
Each card shows:
- Job title and agent
- Reasoning steps (quick summary)
- Strengths & gaps side-by-side
- Suggested improvements (clickable)
- Link to full job details

**Filters**
- By Company (Proterate, ProterateX, Trader, etc.)
- By Agent Role (PO, QA, Coder, etc.)
- Only show agents with gaps (for prioritization)

## Tips for Success

### ✓ DO
- Start with realistic tasks that stress your agents
- Look for patterns, not one-off oddities
- Implement improvements one at a time
- Test the updated prompt with a similar task
- Compare before/after thinking analyses

### ✗ DON'T
- Copy-paste suggestions blindly without understanding them
- Try to optimize for every suggestion at once
- Ignore what's working (build on strengths, not just fix gaps)
- Overthink—3 clear instructions beat 10 vague ones

## API for Developers

```bash
# Get thinking analysis for a job
curl -X GET http://localhost:6006/api/jobs/{jobId}/thinking

# Example response
{
  "jobId": "abc123",
  "agentRole": "qa",
  "companyId": "proterate",
  "steps": [
    {
      "phase": "Understanding Requirements",
      "summary": "Reviewed the feature spec and acceptance criteria",
      "details": "..."
    }
  ],
  "keyInsights": ["Found 3 bugs", "Feature ready to ship"],
  "promptStrengths": ["✓ Agent provided specific evidence"],
  "promptGaps": ["Agent could provide more details"],
  "suggestedImprovements": [
    "Add: 'Always cite specific test results'"
  ]
}
```

## Next Steps

1. **Try it out**: Create a test job and view the thinking analysis
2. **Explore patterns**: Visit `/thinking` to see multiple analyses
3. **Pick one improvement**: Choose an actionable suggestion
4. **Update and test**: Edit the prompt and run a similar job
5. **Iterate**: Repeat until you're happy with agent output

See `THINKING_GUIDE.md` for detailed best practices and role-specific guidance.
