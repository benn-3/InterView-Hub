/**
 * AI Code Review Service (Reuses Phase 6 Backend AI Provider Configuration)
 *
 * Strictly advisory: feedback helps students inspect algorithm choice, Big-O complexity,
 * edge cases, and readability, and NEVER overrides deterministic test-case verdicts.
 */

import { detectProviderConfig, callProviderApi } from './aiInterviewService.js';

function buildHeuristicFallbackReview({ problem, language, sourceCode, executionResult }) {
  const code = String(sourceCode || '');
  const lines = code.split('\n').filter((l) => l.trim().length > 0);
  const nestedLoops = (code.match(/\b(for|while)\b/g) || []).length >= 2;
  const usesHash = /(Map|Set|HashMap|unordered_map|dict|\{\s*\}|set\()/.test(code);
  const handlesEmpty = /(length\s*===?\s*0|len\(.*\)\s*==\s*0|\.empty\(\)|isEmpty\(\)|!.*length)/.test(code);

  const opportunities = [];
  if (nestedLoops && !usesHash) {
    opportunities.push(
      `Multiple loops detected — verify whether a Hash Map / Two-Pointer / Sorting approach can reach target time (${problem.expectedComplexity?.time || 'optimal'}).`
    );
  }
  if (!handlesEmpty) {
    opportunities.push('Add explicit empty/null/single-element boundary guards at the start of the function.');
  }
  if (lines.length > 45) {
    opportunities.push('Consider extracting helper functions to improve modular readability during live interviews.');
  }
  if (opportunities.length === 0) {
    opportunities.push('Clean structure and variable naming; verify space vs time trade-offs with interviewer.');
  }

  return {
    evaluationSource: 'rule_based_fallback',
    cannotOverrideVerdict: true,
    executionStatusObserved: executionResult?.status || 'Unknown',
    algorithmAssessment: usesHash
      ? 'Uses hash-based lookup / indexed structures aligned with typical interview expectations.'
      : `Implemented in ${language} (${lines.length} non-empty lines). Check expected approach: ${problem.expectedApproach}`,
    estimatedTimeComplexity: nestedLoops && !usesHash ? 'Likely O(n²) — check optimization' : problem.expectedComplexity?.time || 'Depends on input size',
    estimatedSpaceComplexity: usesHash ? problem.expectedComplexity?.space || 'O(n)' : 'Check auxiliary allocations',
    readabilityScore: lines.length >= 4 && lines.length <= 50 ? 8 : 6,
    edgeCases: problem.hints || ['Empty input, single element, duplicate/negative values, integer bounds.'],
    optimizationOpportunities: opportunities,
    alternativeApproaches: [problem.expectedApproach].filter(Boolean),
    summary:
      executionResult?.status === 'Accepted'
        ? 'All tests passed. Rule-based static review checked structure, boundaries, and complexity cues.'
        : 'Rule-based static review complete. AI/static review never overrides sandbox test verdicts.',
  };
}

export async function generateAiCodeReview({
  problem,
  language,
  sourceCode,
  executionResult,
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = 10000,
}) {
  const config = detectProviderConfig(env);
  if (config.provider === 'none' || !config.apiKey) {
    return buildHeuristicFallbackReview({ problem, language, sourceCode, executionResult });
  }

  try {
    const systemPrompt =
      'You are a senior coding interviewer reviewing candidate code. Respond strictly in JSON with keys: algorithmAssessment (string), estimatedTimeComplexity (string), estimatedSpaceComplexity (string), readabilityScore (number 0-10), edgeCases (string[]), optimizationOpportunities (string[]), alternativeApproaches (string[]), summary (string). Note: you cannot override test verdicts.';

    const userPrompt = JSON.stringify({
      problemTitle: problem.title,
      expectedComplexity: problem.expectedComplexity,
      language,
      executionVerdict: executionResult?.status || 'Unknown',
      passedTests: `${executionResult?.totalPassed || 0}/${executionResult?.totalTests || 0}`,
      sourceCode: String(sourceCode || '').slice(0, 6000),
    });

    const raw = await callProviderApi({
      config,
      systemPrompt,
      userPrompt,
      fetchImpl,
      timeoutMs,
    });

    const parsed = JSON.parse(raw.replace(/```(?:json)?|```/gi, '').trim());
    return {
      evaluationSource: 'ai_provider',
      providerName: config.provider,
      cannotOverrideVerdict: true,
      executionStatusObserved: executionResult?.status || 'Unknown',
      algorithmAssessment: String(parsed.algorithmAssessment || ''),
      estimatedTimeComplexity: String(parsed.estimatedTimeComplexity || ''),
      estimatedSpaceComplexity: String(parsed.estimatedSpaceComplexity || ''),
      readabilityScore: Math.max(0, Math.min(10, Number(parsed.readabilityScore) || 7)),
      edgeCases: Array.isArray(parsed.edgeCases) ? parsed.edgeCases.map(String).slice(0, 6) : [],
      optimizationOpportunities: Array.isArray(parsed.optimizationOpportunities)
        ? parsed.optimizationOpportunities.map(String).slice(0, 6)
        : [],
      alternativeApproaches: Array.isArray(parsed.alternativeApproaches)
        ? parsed.alternativeApproaches.map(String).slice(0, 5)
        : [],
      summary: String(parsed.summary || 'AI code review generated.'),
    };
  } catch {
    return buildHeuristicFallbackReview({ problem, language, sourceCode, executionResult });
  }
}
