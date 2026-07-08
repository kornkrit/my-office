/**
 * Extracts and analyzes agent reasoning from job outputs.
 * Helps identify patterns and suggest prompt improvements.
 */

export interface ThinkingStep {
  phase: string;
  summary: string;
  details: string;
}

export interface AgentThinkingAnalysis {
  jobId: string;
  agentRole: string;
  companyId: string;
  prompt: string;
  output: string;
  steps: ThinkingStep[];
  keyInsights: string[];
  promptStrengths: string[];
  promptGaps: string[];
  suggestedImprovements: string[];
}

/**
 * Extracts thinking steps from agent output by analyzing structure and patterns
 */
function extractThinkingSteps(output: string): ThinkingStep[] {
  const steps: ThinkingStep[] = [];

  // Split by common section markers
  const sections = output.split(/\n(?=#{1,3}\s|###\s|Analyzing|Considering|First|Then|Next|Finally|Step\s\d|Phase\s\d|1\.|2\.|3\.|•)/i);

  let stepCount = 0;
  for (const section of sections) {
    if (!section.trim()) continue;

    stepCount++;
    const lines = section.trim().split('\n');
    const firstLine = lines[0];
    const rest = lines.slice(1).join('\n').trim();

    // Extract phase/summary from first line
    const phase = firstLine
      .replace(/^#+\s/, '')
      .replace(/^\d+\.\s/, '')
      .replace(/^•\s/, '')
      .trim()
      .substring(0, 50);

    steps.push({
      phase: phase || `Step ${stepCount}`,
      summary: rest.split('\n')[0]?.substring(0, 100) || firstLine.substring(0, 100),
      details: rest,
    });
  }

  return steps.length > 0 ? steps : [{
    phase: "Analysis",
    summary: output.split('\n')[0]?.substring(0, 100) || "No structured thinking detected",
    details: output,
  }];
}

/**
 * Analyzes the output to identify agent reasoning quality
 */
function extractKeyInsights(output: string): string[] {
  const insights: string[] = [];

  // Look for explicit conclusions/findings
  const conclusionMatch = output.match(/(?:Conclusion|Summary|Final answer|Key takeaway|Recommendation)[\s:]*([^\n]+)/i);
  if (conclusionMatch) {
    insights.push(`Main conclusion: ${conclusionMatch[1].trim().substring(0, 100)}`);
  }

  // Look for decision points
  const decisionMatches = output.matchAll(/(?:decided|chose|determined|concluded|will)[\s:]*([^\n.]+)/gi);
  for (const match of decisionMatches) {
    if (match[1] && insights.length < 5) {
      insights.push(`Decision: ${match[1].trim().substring(0, 80)}`);
    }
  }

  // Look for reasoning chains
  if (output.includes('because') || output.includes('since') || output.includes('therefore')) {
    insights.push("Evidence of causal reasoning detected");
  }

  if (output.includes('trade-off') || output.includes('tradeoff') || output.includes('vs')) {
    insights.push("Trade-off analysis present");
  }

  return insights;
}

/**
 * Evaluates how well the agent followed the system prompt instructions
 */
function analyzePromptAlignment(systemPrompt: string, output: string): {
  strengths: string[];
  gaps: string[];
} {
  const strengths: string[] = [];
  const gaps: string[] = [];

  // Extract key directives from system prompt
  const requirementsMatches = systemPrompt.match(/(?:must|should|always|never|ensure)[\s:]*([^\n.]+)/gi) || [];

  for (const req of requirementsMatches.slice(0, 5)) {
    const requirement = req.toLowerCase();

    // Check if output reflects the requirement
    if (requirement.includes('specific')) {
      if (output.match(/\b\d+\b|specific|concrete|example/i)) {
        strengths.push("✓ Agent provided specific details");
      } else {
        gaps.push("Agent output lacks specific examples");
      }
    }

    if (requirement.includes('structure')) {
      if (output.match(/^#{1,3}\s|^-\s|^•\s|^1\.\s/m)) {
        strengths.push("✓ Agent used structured formatting");
      } else {
        gaps.push("Output could use better structure/formatting");
      }
    }

    if (requirement.includes('brief|concise')) {
      if (output.length < 500) {
        strengths.push("✓ Agent kept response concise");
      } else {
        gaps.push("Agent output is verbose (could be more concise)");
      }
    }

    if (requirement.includes('evidence|cite')) {
      if (output.match(/because|since|evidence|found|research|data/i)) {
        strengths.push("✓ Agent cited evidence/reasoning");
      } else {
        gaps.push("Agent could cite more evidence for claims");
      }
    }
  }

  return { strengths: [...new Set(strengths)], gaps: [...new Set(gaps)] };
}

/**
 * Suggests improvements based on observed patterns
 */
function suggestPromptImprovements(
  systemPrompt: string,
  output: string,
  gaps: string[]
): string[] {
  const suggestions: string[] = [];

  // Analyze current prompt and output patterns
  if (output.split('\n').length < 5) {
    suggestions.push("Prompt may need to encourage more detailed thinking. Try: 'Break your analysis into clear steps:'");
  }

  if (!output.match(/because|therefore|since/i)) {
    suggestions.push("Agent could show more reasoning. Add: 'Explain your reasoning for each decision'");
  }

  if (gaps.includes("Output could use better structure/formatting")) {
    suggestions.push("Add formatting guidance: 'Use headers (##), bullet points, and numbered lists to structure your response'");
  }

  if (gaps.includes("Agent could cite more evidence for claims")) {
    suggestions.push("Strengthen evidence gathering: 'Always cite specific data points or evidence for your claims'");
  }

  if (output.length > 2000) {
    suggestions.push("Consider adding length guidance: 'Keep your response under 1000 words'");
  }

  // Look for missing role-specific context
  if (systemPrompt.includes('Product Owner') && !output.includes('acceptance criteria')) {
    suggestions.push("Add AC guidance: 'Always include clear acceptance criteria'");
  }

  if (systemPrompt.includes('QA') && !output.match(/pass|fail|test/i)) {
    suggestions.push("Prompt could emphasize verification: 'Mark each criterion as pass/fail with evidence'");
  }

  if (systemPrompt.includes('Backend|Frontend|Coder') && !output.includes('code')) {
    suggestions.push("For coding roles, ask for implementation: 'Provide working, production-ready code'");
  }

  return [...new Set(suggestions)];
}

/**
 * Main entry point: analyzes a job's output and returns thinking analysis
 */
export function analyzeAgentThinking(job: {
  id: string;
  agentRole: string;
  companyId: string;
  prompt: string;
  output: string;
  systemPrompt?: string;
}): AgentThinkingAnalysis {
  const steps = extractThinkingSteps(job.output);
  const keyInsights = extractKeyInsights(job.output);

  const systemPrompt = job.systemPrompt || "";
  const { strengths: promptStrengths, gaps: promptGaps } = analyzePromptAlignment(systemPrompt, job.output);
  const suggestedImprovements_list = suggestPromptImprovements(systemPrompt, job.output, promptGaps);

  return {
    jobId: job.id,
    agentRole: job.agentRole,
    companyId: job.companyId,
    prompt: job.prompt,
    output: job.output,
    steps,
    keyInsights,
    promptStrengths,
    promptGaps,
    suggestedImprovements: suggestedImprovements_list,
  };
}

/**
 * Summarizes thinking analysis for quick review
 */
export function createThinkingSummary(analysis: AgentThinkingAnalysis): string {
  const lines: string[] = [];

  lines.push(`## ${analysis.agentRole} Thinking Analysis`);
  lines.push("");

  lines.push("### Reasoning Steps");
  analysis.steps.forEach((step, i) => {
    lines.push(`${i + 1}. **${step.phase}**: ${step.summary}`);
  });
  lines.push("");

  if (analysis.keyInsights.length > 0) {
    lines.push("### Key Insights");
    analysis.keyInsights.forEach(insight => {
      lines.push(`- ${insight}`);
    });
    lines.push("");
  }

  if (analysis.promptStrengths.length > 0) {
    lines.push("### ✓ Prompt Strengths");
    analysis.promptStrengths.forEach(strength => {
      lines.push(`- ${strength}`);
    });
    lines.push("");
  }

  if (analysis.promptGaps.length > 0) {
    lines.push("### ⚠️ Prompt Gaps");
    analysis.promptGaps.forEach(gap => {
      lines.push(`- ${gap}`);
    });
    lines.push("");
  }

  if (analysis.suggestedImprovements.length > 0) {
    lines.push("### 💡 Suggested Improvements");
    analysis.suggestedImprovements.forEach(suggestion => {
      lines.push(`- ${suggestion}`);
    });
    lines.push("");
  }

  return lines.join('\n');
}
