/**
 * Shared Interview Evaluation Rubric & Adaptive Selection Engine
 * Independently testable across backend (authoritative session engine & fallback)
 * and frontend (offline local preview).
 */

import { normalizeSubjectSlug } from '../data/curriculumCatalog.js';

export const INTERVIEW_TYPES = [
  { id: 'technical', label: 'Technical Interview', desc: 'Core CS & subject conceptual depth' },
  { id: 'coding', label: 'Coding Interview', desc: 'Algorithms, data structures, edge cases & complexity' },
  { id: 'system_design', label: 'System Design Interview', desc: 'Scalability, caching, storage & trade-offs' },
  { id: 'fullstack', label: 'Full Stack Interview', desc: 'APIs, frontend rendering, databases & web security' },
  { id: 'devops', label: 'DevOps Interview', desc: 'CI/CD, Docker, Kubernetes, Terraform & SRE' },
  { id: 'cloud_support', label: 'Cloud Support Interview', desc: 'AWS VPC/IAM, networking, Linux & troubleshooting' },
  { id: 'hr', label: 'HR Interview', desc: 'Communication, collaboration, culture & career motivation' },
  { id: 'managerial', label: 'Managerial Interview', desc: 'Ownership, trade-offs, mentoring & conflict resolution' },
];

export const DIFFICULTY_LEVELS = {
  beginner: { id: 'beginner', label: 'Beginner', qDifficulty: 'easy', rank: 1 },
  intermediate: { id: 'intermediate', label: 'Intermediate', qDifficulty: 'medium', rank: 2 },
  advanced: { id: 'advanced', label: 'Advanced', qDifficulty: 'hard', rank: 3 },
};

export const EXPERIENCE_LEVELS = [
  { id: 'entry', label: 'Fresher / Entry Level (0-1 yrs)' },
  { id: 'mid', label: 'Mid-Level (1-4 yrs)' },
  { id: 'senior', label: 'Senior (4+ yrs)' },
];

export const RUBRIC_DIMENSIONS = [
  { key: 'technicalCorrectness', label: 'Technical Correctness', weight: 0.25 },
  { key: 'conceptualUnderstanding', label: 'Conceptual Understanding', weight: 0.25 },
  { key: 'completeness', label: 'Completeness', weight: 0.20 },
  { key: 'practicalApplication', label: 'Practical Application', weight: 0.15 },
  { key: 'communicationClarity', label: 'Communication Clarity', weight: 0.15 },
];

export const BEHAVIORAL_PROMPT_TEMPLATES = {
  hr: [
    {
      id: 'hr_q1',
      subject: 'HR & Behavioral',
      category: 'Conflict Resolution',
      difficulty: 'easy',
      interviewTypes: ['hr'],
      interviewerPrompt: 'Tell me about a time you disagreed with a teammate or reviewer on a technical or project approach. How did you handle it?',
      idealAnswer: 'Use the STAR structure: explain the Situation objectively, your Task, the constructive Action you took (listening to their constraints, comparing data/benchmarks, focusing on shared user impact rather than ego), and the measurable Result and takeaway.',
      keyPoints: ['Specific project situation context', 'Active listening without defensiveness', 'Data or criteria-driven resolution', 'Positive team/project outcome & reflection'],
      expectedConcepts: ['STAR method', 'Constructive communication', 'Compromise', 'Outcome'],
      relatedTopicId: null,
    },
    {
      id: 'hr_q2',
      subject: 'HR & Behavioral',
      category: 'Failure & Learning',
      difficulty: 'medium',
      interviewTypes: ['hr'],
      interviewerPrompt: 'Describe a mistake or missed deadline from a past project. How did you own it and prevent it from recurring?',
      idealAnswer: 'Own the mistake candidly without blaming others, describe how you communicated early to stakeholders, mitigated immediate impact, and added concrete safeguards (checklists, automated tests, estimation buffers).',
      keyPoints: ['Candid personal accountability', 'Early stakeholder communication', 'Immediate mitigation steps', 'Systemic prevention takeaway'],
      expectedConcepts: ['Accountability', 'Root cause', 'Mitigation', 'Process improvement'],
      relatedTopicId: null,
    },
    {
      id: 'hr_q3',
      subject: 'HR & Behavioral',
      category: 'Motivation & Growth',
      difficulty: 'easy',
      interviewTypes: ['hr'],
      interviewerPrompt: 'What motivates you to pursue this role, and what area of engineering do you want to deepen next?',
      idealAnswer: 'Connect concrete projects you enjoyed to the role\'s day-to-day problem space, and articulate a structured, realistic growth goal tied to delivering production value.',
      keyPoints: ['Authentic alignment with role responsibilities', 'Concrete past project evidence', 'Clear self-aware learning goal'],
      expectedConcepts: ['Role alignment', 'Self-awareness', 'Growth mindset'],
      relatedTopicId: null,
    },
  ],
  managerial: [
    {
      id: 'mgr_q1',
      subject: 'Engineering Management',
      category: 'Prioritization & Trade-offs',
      difficulty: 'medium',
      interviewTypes: ['managerial'],
      interviewerPrompt: 'Your team faces two urgent bugs and a committed feature deadline with limited capacity. How do you prioritize and communicate trade-offs?',
      idealAnswer: 'Assess severity, blast radius, and SLA impact first; communicate realistic scope/timeline impacts transparently to stakeholders with options (MVP cut vs deadline shift); protect quality and avoid silent technical debt.',
      keyPoints: ['Blast-radius & severity triage', 'Stakeholder expectation management with options', 'Explicit scope vs timeline trade-off', 'Follow-up postmortem or debt tracking'],
      expectedConcepts: ['Triage', 'Trade-offs', 'Stakeholder communication', 'Scope management'],
      relatedTopicId: null,
    },
    {
      id: 'mgr_q2',
      subject: 'Engineering Management',
      category: 'Technical Ownership',
      difficulty: 'hard',
      interviewTypes: ['managerial'],
      interviewerPrompt: 'Describe a complex ambiguous problem where requirements were unclear. How did you drive clarity from discovery to delivery?',
      idealAnswer: 'Detail how you interviewed stakeholders, surfaced hidden constraints, wrote a concise design doc/RFC proposing incremental milestones, de-risked unknowns via prototypes, and validated outcomes post-launch.',
      keyPoints: ['Stakeholder discovery & constraint mapping', 'Written RFC / milestone breakdown', 'Risk mitigation & validation metrics'],
      expectedConcepts: ['Ambiguity resolution', 'RFC/Design Doc', 'Incremental delivery', 'Ownership'],
      relatedTopicId: null,
    },
    {
      id: 'mgr_q3',
      subject: 'Engineering Management',
      category: 'Mentorship & Code Quality',
      difficulty: 'medium',
      interviewTypes: ['managerial'],
      interviewerPrompt: 'How do you balance shipping quickly with maintaining engineering standards across reviews and architecture?',
      idealAnswer: 'Automate style/test checks in CI to avoid review friction, enforce strict correctness/security gates while staying pragmatic on non-blocking polish, and document architectural decisions concisely.',
      keyPoints: ['Automated CI guardrails', 'Blocking vs non-blocking review feedback', 'Pragmatic tech debt budgeting'],
      expectedConcepts: ['CI automation', 'Code review', 'Tech debt', 'Pragmatism'],
      relatedTopicId: null,
    },
  ],
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'are', 'was', 'were', 'when',
  'where', 'what', 'which', 'how', 'why', 'not', 'but', 'can', 'will', 'only', 'than', 'then',
  'have', 'has', 'had', 'use', 'used', 'using', 'they', 'their', 'about', 'more', 'each', 'must',
  'between', 'while', 'such', 'same', 'also', 'over', 'some', 'very', 'both', 'your', 'system',
]);

function normalizeWords(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9_+#.-]+/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^[.-]+|[.-]+$/g, ''))
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function clampScore(v) {
  return Math.max(0, Math.min(10, Math.round(Number(v) * 10) / 10));
}

export function mapDifficultyToQuestionLevel(diff) {
  const clean = String(diff || 'intermediate').toLowerCase();
  if (clean === 'beginner' || clean === 'easy') return 'easy';
  if (clean === 'advanced' || clean === 'hard') return 'hard';
  return 'medium';
}

export function stepQuestionDifficulty(currentQDiff, overallScore) {
  const cur = mapDifficultyToQuestionLevel(currentQDiff);
  if (Number(overallScore) >= 7.5) {
    if (cur === 'easy') return { nextDifficulty: 'medium', adjustment: 'increase', reason: 'Strong answer (>=7.5/10) — stepping difficulty up to Intermediate.' };
    if (cur === 'medium') return { nextDifficulty: 'hard', adjustment: 'increase', reason: 'Strong answer (>=7.5/10) — stepping difficulty up to Advanced.' };
    return { nextDifficulty: 'hard', adjustment: 'maintain', reason: 'Maintained at Advanced level following strong performance.' };
  }
  if (Number(overallScore) < 5.0) {
    if (cur === 'hard') return { nextDifficulty: 'medium', adjustment: 'decrease', reason: 'Gaps identified (<5.0/10) — stepping down to reinforce Intermediate concepts.' };
    if (cur === 'medium') return { nextDifficulty: 'easy', adjustment: 'decrease', reason: 'Gaps identified (<5.0/10) — stepping down to check foundational concepts.' };
    return { nextDifficulty: 'easy', adjustment: 'maintain', reason: 'Continuing with foundational Beginner check.' };
  }
  return { nextDifficulty: cur, adjustment: 'maintain', reason: 'Balanced performance (5.0-7.4/10) — maintaining current difficulty.' };
}

/**
 * Computes weighted overall score from the 5 rubric dimensions (0-10 scale).
 */
export function computeWeightedRubricScore(rubricScores = {}) {
  let sum = 0;
  for (const dim of RUBRIC_DIMENSIONS) {
    const val = Math.max(0, Math.min(10, Number(rubricScores[dim.key]) || 0));
    sum += val * dim.weight;
  }
  return Math.round(sum * 10) / 10;
}

/**
 * Deterministic rubric-based answer evaluator (used when AI provider is unconfigured,
 * rate-limited, timed out, or returns invalid output, and available for unit testing).
 * Evaluates concepts, approach/trade-offs, structure, and penalizes repetitive filler.
 */
export function evaluateAnswerRuleBased({
  question = {},
  answerText = '',
  interviewType = 'technical',
} = {}) {
  const trimmed = String(answerText || '').trim();
  const rawWords = trimmed.split(/\s+/).filter(Boolean);
  const wordCount = rawWords.length;
  const answerTokens = normalizeWords(trimmed);
  const answerTokenSet = new Set(answerTokens);

  // Detect trivial / repetitive / non-answer padding
  const uniqueRatio = wordCount > 0 ? new Set(rawWords.map((w) => w.toLowerCase())).size / wordCount : 0;
  const isSpamOrPadding = wordCount >= 12 && uniqueRatio < 0.32;

  if (!trimmed || wordCount < 4) {
    return {
      evaluationSource: 'rule_based_fallback',
      providerName: 'deterministic_rubric',
      overallScore: 0.5,
      rubricScores: {
        technicalCorrectness: 0.5,
        conceptualUnderstanding: 0.5,
        completeness: 0,
        practicalApplication: 0,
        communicationClarity: wordCount > 0 ? 1.5 : 0,
      },
      correctConcepts: [],
      missingConcepts: question.expectedConcepts?.length ? [...question.expectedConcepts] : [...(question.keyPoints || [])],
      incorrectStatements: wordCount === 0 ? ['No answer was provided.'] : ['Response is too brief to demonstrate technical reasoning.'],
      strengths: [],
      improvementAreas: ['Provide a structured explanation covering core mechanisms, trade-offs, and examples.'],
      suggestedAnswer: question.idealAnswer || '',
      followUpQuestion: buildContextualFollowUp(question, trimmed, question.expectedConcepts || question.keyPoints || []),
      difficultyAdjustment: 'decrease',
      feedbackSummary: 'Rule-based fallback evaluation: response did not contain enough technical detail to verify mastery.',
    };
  }

  // Evaluate coverage of keyPoints and expectedConcepts via stem/token matching (supports paraphrasing!)
  const expectedItems = [
    ...(Array.isArray(question.keyPoints) ? question.keyPoints : []),
    ...(Array.isArray(question.expectedConcepts) ? question.expectedConcepts : []),
  ];
  const uniqueConcepts = Array.from(new Set(expectedItems.map((x) => String(x).trim()).filter(Boolean)));

  const matched = [];
  const missing = [];

  for (const item of uniqueConcepts) {
    const itemTokens = normalizeWords(item);
    if (itemTokens.length === 0) continue;
    let hits = 0;
    for (const tok of itemTokens) {
      const stem = tok.slice(0, Math.max(4, Math.min(6, tok.length)));
      const found =
        answerTokenSet.has(tok) ||
        Array.from(answerTokenSet).some((at) => at.startsWith(stem) || tok.startsWith(at.slice(0, Math.max(4, Math.min(6, at.length)))));
      if (found) hits += 1;
    }
    const threshold = itemTokens.length === 1 ? 1 : Math.ceil(itemTokens.length * 0.45);
    if (hits >= threshold) {
      matched.push(item);
    } else {
      missing.push(item);
    }
  }

  const coverageRatio = uniqueConcepts.length > 0 ? matched.length / uniqueConcepts.length : Math.min(1, answerTokenSet.size / 18);

  // Check structural reasoning, examples, trade-offs, and coding/design specifics
  const hasReasoningMarkers = /\b(because|since|therefore|means|allows|prevents|whereas|however|unlike|compared|trade-?off)\b/i.test(trimmed);
  const hasPracticalMarkers = /\b(example|for instance|e\.g\.|production|scale|latency|o\(|complexity|memory|space|time|cache|index|thread|lock|timeout)\b/i.test(trimmed);
  const isCodingOrDesign = interviewType === 'coding' || interviewType === 'system_design';
  const hasApproachOrTradeoff = /\b(hash|map|tree|graph|queue|stack|pointer|dp|sharding|partition|replica|load balancer|throughput|bottleneck|edge case)\b/i.test(trimmed);

  const sentenceCount = trimmed.split(/[.!?\n]+/).filter((s) => s.trim().length > 8).length;
  const hasGoodStructure = sentenceCount >= 2 && wordCount >= 18 && uniqueRatio >= 0.42;

  // Score calculation (anti-padding: irrelevant long text with 0-1 concept hits stays low!)
  let technicalCorrectness = coverageRatio * 8.5 + (matched.length > 0 ? 1.5 : 1.0);
  let conceptualUnderstanding = coverageRatio * 7.5 + (hasReasoningMarkers ? 2.0 : 0.5) + (matched.length >= 2 ? 0.5 : 0);
  let completeness = coverageRatio * 9.5 + (wordCount >= 30 && matched.length >= 2 ? 0.5 : 0);
  let practicalApplication =
    coverageRatio * 5.0 +
    (hasPracticalMarkers ? 3.5 : 0.8) +
    (isCodingOrDesign && hasApproachOrTradeoff ? 1.5 : 0.5);
  let communicationClarity =
    (hasGoodStructure ? 6.0 : 3.5) +
    (sentenceCount >= 3 ? 2.0 : 0.5) +
    (coverageRatio > 0.2 ? 2.0 : 0.0);

  if (isSpamOrPadding || (wordCount > 60 && coverageRatio === 0 && uniqueConcepts.length > 0)) {
    // Strictly penalize repetitive or off-topic verbose padding
    technicalCorrectness = Math.min(technicalCorrectness, 2.0);
    conceptualUnderstanding = Math.min(conceptualUnderstanding, 2.0);
    completeness = Math.min(completeness, 1.5);
    practicalApplication = Math.min(practicalApplication, 2.0);
    communicationClarity = Math.min(communicationClarity, 2.5);
  }

  const rubricScores = {
    technicalCorrectness: clampScore(technicalCorrectness),
    conceptualUnderstanding: clampScore(conceptualUnderstanding),
    completeness: clampScore(completeness),
    practicalApplication: clampScore(practicalApplication),
    communicationClarity: clampScore(communicationClarity),
  };

  const overallScore = computeWeightedRubricScore(rubricScores);
  const { adjustment } = stepQuestionDifficulty(question.difficulty || 'medium', overallScore);

  const strengths = [];
  if (matched.length > 0) strengths.push(`Accurately addressed ${matched.length} core point(s) including "${matched[0]}".`);
  if (hasReasoningMarkers) strengths.push('Explained underlying cause-and-effect reasoning clearly.');
  if (hasPracticalMarkers) strengths.push('Included concrete complexity, practical, or production context.');
  if (strengths.length === 0) strengths.push('Attempted response with recognizable terminology.');

  const improvementAreas = [];
  if (missing.length > 0) {
    improvementAreas.push(`Cover missing concepts: ${missing.slice(0, 3).join('; ')}.`);
  }
  if (!hasPracticalMarkers) {
    improvementAreas.push(
      isCodingOrDesign
        ? 'Explicitly analyze time/space complexity, bottlenecks, and edge cases.'
        : 'Anchor your answer with a practical example or trade-off scenario.'
    );
  }
  if (wordCount < 20) {
    improvementAreas.push('Expand slightly to make your explanation self-contained for an interviewer.');
  }

  const incorrectStatements = [];
  if (isSpamOrPadding) {
    incorrectStatements.push('Detected repetitive or filler phrasing rather than substantive technical detail.');
  } else if (wordCount > 35 && matched.length === 0 && uniqueConcepts.length > 0) {
    incorrectStatements.push('Response did not address the expected technical mechanisms of the question.');
  }

  return {
    evaluationSource: 'rule_based_fallback',
    providerName: 'deterministic_rubric',
    overallScore,
    rubricScores,
    correctConcepts: matched.slice(0, 8),
    missingConcepts: missing.slice(0, 8),
    incorrectStatements,
    strengths,
    improvementAreas,
    suggestedAnswer: question.idealAnswer || '',
    followUpQuestion: buildContextualFollowUp(question, trimmed, missing),
    difficultyAdjustment: adjustment,
    feedbackSummary: `Rule-based rubric evaluation: scored ${overallScore}/10 (${matched.length}/${Math.max(1, uniqueConcepts.length)} expected concept criteria covered).`,
  };
}

/**
 * Generates a contextual follow-up prompt linked to missing concepts or the user's answer.
 */
export function buildContextualFollowUp(question = {}, answerText = '', missingConcepts = []) {
  if (question.followUp) return question.followUp;
  if (missingConcepts.length > 0) {
    const gap = missingConcepts[0];
    return `You shared a baseline answer — could you elaborate specifically on "${gap}" and how it affects real-world behavior or edge cases?`;
  }
  if (String(answerText || '').trim().length > 0) {
    return `Good coverage of ${question.category || question.subject || 'this topic'}. What failure mode or trade-off would you watch for at high production scale?`;
  }
  return `Can you break down the core mechanism behind ${question.category || question.subject || 'this concept'} in your own words?`;
}

/**
 * Adaptive Question Selector:
 * Picks the next non-repeated question prioritizing adjusted difficulty and weak/missing concepts.
 */
export function selectNextAdaptiveQuestion({
  pool = [],
  usedQuestionIds = [],
  currentDifficulty = 'medium',
  previousEvaluations = [],
  targetSubjectSlugs = [],
  weakSubjectSlugs = [],
} = {}) {
  const usedSet = new Set((usedQuestionIds || []).map(String));
  const candidates = pool.filter((q) => !usedSet.has(String(q.id)));

  if (candidates.length === 0) {
    return {
      question: null,
      nextDifficulty: currentDifficulty,
      adjustment: 'maintain',
      adaptationReason: 'No remaining unused questions in the configured pool.',
      identifiedGaps: [],
    };
  }

  let nextDifficulty = mapDifficultyToQuestionLevel(currentDifficulty);
  let adjustment = 'maintain';
  let adaptationReason = 'Initial question matched to configured interview difficulty.';

  const lastEval = previousEvaluations.length > 0 ? previousEvaluations[previousEvaluations.length - 1] : null;
  if (lastEval) {
    const step = stepQuestionDifficulty(currentDifficulty, lastEval.overallScore);
    nextDifficulty = step.nextDifficulty;
    adjustment = step.adjustment;
    adaptationReason = step.reason;
  }

  // Detect repeated knowledge gaps across recent evaluations
  const gapCounts = new Map();
  for (const ev of previousEvaluations) {
    for (const m of ev.missingConcepts || []) {
      const k = String(m).trim();
      if (k) gapCounts.set(k, (gapCounts.get(k) || 0) + 1);
    }
  }
  const identifiedGaps = Array.from(gapCounts.entries())
    .filter(([, cnt]) => cnt >= 1)
    .sort((a, b) => b[1] - a[1])
    .map(([concept]) => concept)
    .slice(0, 6);

  const weakSet = new Set((weakSubjectSlugs || []).map(normalizeSubjectSlug).filter(Boolean));
  const targetSet = new Set((targetSubjectSlugs || []).map(normalizeSubjectSlug).filter(Boolean));

  // Score candidates cleanly: exact difficulty match > adjacent difficulty, weak/target subject boost
  const diffOrder = { easy: 1, medium: 2, hard: 3 };
  const targetDiffRank = diffOrder[nextDifficulty] || 2;

  const scored = candidates.map((q) => {
    const qRank = diffOrder[mapDifficultyToQuestionLevel(q.difficulty)] || 2;
    const diffDist = Math.abs(qRank - targetDiffRank);
    const subjSlug = normalizeSubjectSlug(q.subject);

    let score = (3 - diffDist) * 100;
    if (weakSet.has(subjSlug) && lastEval && lastEval.overallScore < 6) score += 25;
    if (targetSet.has(subjSlug)) score += 15;
    if (q.sourceType === 'company') score += 5;

    return { q, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const chosen = scored[0].q;

  return {
    question: chosen,
    nextDifficulty: mapDifficultyToQuestionLevel(chosen.difficulty),
    adjustment,
    adaptationReason,
    identifiedGaps,
  };
}
