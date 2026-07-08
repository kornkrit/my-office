# Agent Thinking Review Guide

This guide explains how to use the Agent Thinking Review system to understand and improve your agents' prompts.

## Overview

The Agent Thinking Review system captures and analyzes how agents reason through problems, helping you identify patterns, gaps, and opportunities to improve their system prompts.

## Features

### 1. **Per-Job Thinking Analysis**

When you view a completed or failed job, you can now see a "Agent Thinking" tab that breaks down:

- **Reasoning Steps**: Structured phases of the agent's analysis
- **Key Insights**: Main conclusions and decisions made
- **Prompt Alignment**: How well the agent followed your system prompt
- **Suggested Improvements**: Actionable enhancements to the prompt

**How to access:**
1. Run a job and let it complete
2. Click the job card to expand output
3. Click the "Agent Thinking" tab
4. Review the analysis and suggestions

### 2. **Thinking Review Dashboard**

Navigate to `/thinking` to see all agent analyses at once.

**Features:**
- See reasoning patterns across all agents
- Filter by company or agent role
- Identify agents with prompt gaps
- Get aggregate statistics (avg suggestions per agent, etc.)

**Quick Actions:**
- Filter to "Only show agents with gaps" to prioritize improvements
- Click "View Job" to see full job details

## Understanding the Analysis

### Reasoning Steps

The system automatically extracts thinking steps from agent outputs:
- Detects headers, numbered lists, and natural section breaks
- Summarizes each phase for quick scanning
- Click "View" to see full details of each step

### Prompt Alignment

Shows two categories:

**✓ Strengths** — What the agent did well:
- Provided specific details/examples
- Used structured formatting
- Kept response concise
- Cited evidence for claims

**⚠️ Gaps** — What was missing or could improve:
- Lack of structure
- Insufficient evidence
- Too verbose
- Missing specific criteria

### Suggested Improvements

Data-driven suggestions to enhance your prompts, such as:
- "Add formatting guidance: 'Use headers (##), bullet points, and numbered lists to structure your response'"
- "Prompt could emphasize verification: 'Mark each criterion as pass/fail with evidence'"
- "Agent could show more reasoning. Add: 'Explain your reasoning for each decision'"

## Workflow: Iterating on Agent Prompts

### Step 1: Run a Job and Analyze

1. Create a job for an agent with a complex task
2. Wait for completion
3. Review the "Agent Thinking" tab
4. Look for gaps or unexpected patterns

### Step 2: Review Suggested Improvements

The system suggests prompt enhancements based on:
- How structured the output was
- How much reasoning was shown
- How well instructions were followed
- Whether evidence was cited

### Step 3: Update the System Prompt

Go to `/agents` and edit the agent's system prompt. Incorporate the suggested improvements:

**Before:**
```
You are a QA Engineer at Proterate. Verify features against requirements.
```

**After:**
```
You are a QA Engineer at Proterate. Verify a shipped feature against its requirements and acceptance criteria.
For every task:
- Walk through each acceptance criterion and mark it pass/fail with evidence (what you checked, what you found)
- Call out bugs, edge cases, or gaps not covered by the implementation
- End with a clear overall verdict: ready to ship, or not, and why
Be rigorous and specific — vague "looks good" reports are not useful.
```

### Step 4: Run Another Job and Compare

Create a new job with similar instructions. Compare the "Agent Thinking" analyses between the old and new prompts to see if improvements were effective.

## Pattern Recognition: Multi-Agent Analysis

Use the `/thinking` dashboard to spot patterns:

**Example 1: Verbose Responses**
- Multiple agents produce 2000+ word outputs
- Suggestion: Add "Keep your response under 1000 words" to shared roles

**Example 2: Missing Structure**
- Product Owners don't include acceptance criteria
- Suggestion: Add template: "End with: **Acceptance Criteria:** 1. ... 2. ... 3. ..."

**Example 3: Weak Reasoning**
- QA Engineers report "looks good" without evidence
- Suggestion: Add "Always cite specific test results or screenshots"

## API Endpoints

If you want to build custom analysis tools:

```bash
# Get thinking analysis for a completed job
GET /api/jobs/{jobId}/thinking

# Response includes:
{
  "steps": [...],           # Reasoning steps
  "keyInsights": [...],     # Main conclusions
  "promptStrengths": [...], # What went well
  "promptGaps": [...],      # What could improve
  "suggestedImprovements": [...]  # Actionable suggestions
}
```

## Best Practices

### ✓ DO

- **Be specific in initial tasks**: Give agents a real scenario with context
- **Review patterns, not outliers**: One odd output might be an edge case
- **Implement incrementally**: Change one or two things at a time
- **Keep a changelog**: Note which prompt changes worked

### ✗ DON'T

- **Over-engineer prompts**: Clear > Comprehensive. 3 well-chosen instructions beat 10 vague ones
- **Copy suggestions blindly**: Adapt suggestions to your specific agent's role
- **Ignore successful outputs**: If an agent nailed it, understand why and reinforce it

## Common Improvements by Role

### Product Owner
- Add: "Include clear acceptance criteria"
- Add: "Be specific and decisive. No vague requirements"

### QA Engineer
- Add: "Mark each criterion as pass/fail with evidence"
- Add: "Be rigorous and specific — vague 'looks good' reports are not useful"

### Coder
- Add: "Provide complete, working code with no placeholders"
- Add: "Include relevant edge cases and error handling"

### Researcher
- Add: "Start with an executive summary (2-3 sentences)"
- Add: "Highlight important insights and patterns"

## Troubleshooting

**"No thinking analysis available"**
- Agent output must be from a completed or failed job
- Running jobs don't have analysis yet

**"Agent kept response concise" but output was still verbose**
- The heuristic checks if output < 500 words
- Consider adding explicit length guidance: "Respond in under 300 words"

**Suggestions don't seem relevant**
- The analyzer looks for specific keywords (e.g., "because", "since" for reasoning)
- Custom agent roles may need manual review

## Next Steps

1. Navigate to `/thinking` to see current analyses
2. Pick an agent with gaps
3. Review the suggested improvements
4. Update the system prompt in `/agents`
5. Test with a new job to validate changes
