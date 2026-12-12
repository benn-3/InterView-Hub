/**
 * Provider-Independent AI Interview Evaluation Service
 * - Keeps API keys strictly on the backend (OPENAI_API_KEY / GEMINI_API_KEY / ANTHROPIC_API_KEY / AI_API_KEY).
 * - Enforces request timeouts, response schema validation, and safe error handling.
 * - Falls back deterministically to SM-rubric evaluation whenever AI is unavailable.
 */

import {
  evaluateAnswerRuleBased,
  computeWeightedRubricScore,
  buildContextualFollowUp,
  stepQuestionDifficulty,
} from '../../../shared/utils/interviewSimulationEngine.js';

const DEFAULT_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS) || 12000;
const MAX_ANSWER_CHARS = 6000;

export function detectProviderConfig(env = process.env) {
  const explicit = String(env.AI_PROVIDER || 'auto').toLowerCase().trim();
  if (explicit === 'none' || explicit === 'fallback') {
    return { provider: 'none', apiKey: null, model: null };
  }

  if ((explicit === 'auto' || explicit === 'openai') && env.OPENAI_API_KEY) {
    return {
      provider: 'openai',
      apiKey: env.OPENAI_API_KEY,
      model: env.AI_MODEL || 'gpt-4o-mini',
      url: env.AI_API_URL || 'https://api.openai.com/v1/chat/completions',
    };
  }

  if ((explicit === 'auto' || explicit === 'gemini') && env.GEMINI_API_KEY) {
    return {
      provider: 'gemini',
      apiKey: env.GEMINI_API_KEY,
      model: env.AI_MODEL || 'gemini-2.0-flash',
    };
  }

  if ((explicit === 'auto' || explicit === 'anthropic') && env.ANTHROPIC_API_KEY) {
    return {
      provider: 'anthropic',
      apiKey: env.ANTHROPIC_API_KEY,
      model: env.AI_MODEL || 'claude-3-5-haiku-latest',
    };
  }

  if (explicit === 'custom' && env.AI_API_URL && env.AI_API_KEY) {
    return {
      provider: 'custom',
      apiKey: env.AI_API_KEY,
      model: env.AI_MODEL || 'default',
      url: env.AI_API_URL,
    };
  }

  return { provider: 'none', apiKey: null, model: null };
}

/**
 * Extracts and parses JSON even if wrapped in markdown code fences.
 */
export function parseAndValidateAiJson(rawText, fallbackQuestion = {}) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('MALFORMED_EMPTY_RESPONSE');
  }

  let cleaned = rawText.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('MALFORMED_JSON');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('MALFORMED_SCHEMA');
  }

  const rs = parsed.rubricScores || parsed;
  const requiredKeys = [
    'technicalCorrectness',
    'conceptualUnderstanding',
    'completeness',
    'practicalApplication',
    'communicationClarity',
  ];

  const validatedScores = {};
  for (const k of requiredKeys) {
    const val = Number(rs[k]);
    if (!Number.isFinite(val)) {
      throw new Error(`MISSING_RUBRIC_SCORE_${k}`);
    }
    validatedScores[k] = Math.max(0, Math.min(10, Math.round(val * 10) / 10));
  }

  const overallScore = computeWeightedRubricScore(validatedScores);
  const toStringArray = (arr) =>
    Array.isArray(arr) ? arr.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 8) : [];

  const { adjustment } = stepQuestionDifficulty(fallbackQuestion.difficulty || 'medium', overallScore);

  return {
    overallScore,
    rubricScores: validatedScores,
    correctConcepts: toStringArray(parsed.correctConcepts),
    missingConcepts: toStringArray(parsed.missingConcepts),
    incorrectStatements: toStringArray(parsed.incorrectStatements),
    strengths: toStringArray(parsed.strengths),
    improvementAreas: toStringArray(parsed.improvementAreas),
    suggestedAnswer: String(parsed.suggestedAnswer || fallbackQuestion.idealAnswer || '').trim(),
    followUpQuestion: String(
      parsed.followUpQuestion ||
        buildContextualFollowUp(fallbackQuestion, '', toStringArray(parsed.missingConcepts))
    ).trim(),
    difficultyAdjustment: ['increase', 'maintain', 'decrease'].includes(parsed.difficultyAdjustment)
      ? parsed.difficultyAdjustment
      : adjustment,
    feedbackSummary: String(parsed.feedbackSummary || 'AI rubric evaluation completed.').trim(),
  };
}

function buildEvaluationPrompt({ question, answerText, interviewType, roleTitle, experienceLevel }) {
  const safeAnswer = String(answerText || '').slice(0, MAX_ANSWER_CHARS);
  return {
    system:
      'You are an experienced technical interviewer. Evaluate the candidate response objectively against the rubric (0-10 each). Do NOT reward irrelevant verbose padding or buzzword stuffing. Do NOT penalize valid paraphrasing that differs from the reference wording. For coding and system design, focus on problem-solving approach, complexity/scalability trade-offs, and correctness. Respond ONLY with valid JSON.',
    user: JSON.stringify({
      task: 'Evaluate candidate interview answer',
      context: {
        interviewType,
        roleTitle,
        experienceLevel,
        subject: question.subject,
        difficulty: question.difficulty,
      },
      question: question.interviewerPrompt,
      referenceKeyPoints: question.keyPoints || [],
      expectedConcepts: question.expectedConcepts || [],
      candidateAnswer: safeAnswer,
      requiredJsonSchema: {
        rubricScores: {
          technicalCorrectness: 'number 0-10',
          conceptualUnderstanding: 'number 0-10',
          completeness: 'number 0-10',
          practicalApplication: 'number 0-10',
          communicationClarity: 'number 0-10',
        },
        correctConcepts: ['string'],
        missingConcepts: ['string'],
        incorrectStatements: ['string'],
        strengths: ['string'],
        improvementAreas: ['string'],
        suggestedAnswer: 'string concise model answer',
        followUpQuestion: 'string targeted follow-up question referencing the answer',
        difficultyAdjustment: 'increase | maintain | decrease',
        feedbackSummary: 'string concise constructive summary',
      },
    }),
  };
}

function classifyHttpFailure(status) {
  if (status === 429) return 'RATE_LIMITED';
  if (status === 401 || status === 403) return 'AUTH_ERROR';
  if (status >= 500) return 'PROVIDER_OUTAGE';
  return `PROVIDER_HTTP_${status}`;
}

export async function callProviderApi({ config, systemPrompt, userPrompt, fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (config.provider === 'openai' || config.provider === 'custom') {
      const res = await fetchImpl(config.url, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: config.model,
          temperature: 0.2,
          max_tokens: 900,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!res.ok) throw new Error(classifyHttpFailure(res.status));
      const data = await res.json();
      return data?.choices?.[0]?.message?.content || '';
    }

    if (config.provider === 'gemini') {
      // Pass Gemini key in header rather than URL query string so keys never appear in URLs or traces
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent`;
      const res = await fetchImpl(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': config.apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      });
      if (!res.ok) throw new Error(classifyHttpFailure(res.status));
      const data = await res.json();
      return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }

    if (config.provider === 'anthropic') {
      const res = await fetchImpl('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': config.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: config.model,
          max_tokens: 900,
          temperature: 0.2,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        }),
      });
      if (!res.ok) throw new Error(classifyHttpFailure(res.status));
      const data = await res.json();
      return data?.content?.[0]?.text || '';
    }

    throw new Error('NO_PROVIDER');
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('TIMEOUT');
    }
    const known = String(err?.message || '');
    if (
      known === 'RATE_LIMITED' ||
      known === 'AUTH_ERROR' ||
      known === 'PROVIDER_OUTAGE' ||
      known === 'NO_PROVIDER' ||
      known.startsWith('PROVIDER_HTTP_')
    ) {
      throw err;
    }
    // Scrub raw transport errors so URLs/headers never leak
    throw new Error('PROVIDER_OUTAGE');
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Authoritative answer evaluation entry point with automatic rule-based fallback.
 * Never logs raw user answers; accepts injected env/fetchImpl for deterministic tests.
 */
export async function evaluateInterviewAnswer({
  question,
  answerText,
  interviewType = 'technical',
  roleTitle = 'Software Engineer',
  experienceLevel = 'mid',
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const config = detectProviderConfig(env);

  if (config.provider === 'none' || !config.apiKey) {
    const fallback = evaluateAnswerRuleBased({ question, answerText, interviewType });
    return {
      ...fallback,
      aiAvailable: false,
      aiUnavailableReason: 'not_configured',
    };
  }

  try {
    const prompt = buildEvaluationPrompt({
      question,
      answerText,
      interviewType,
      roleTitle,
      experienceLevel,
    });

    const rawText = await callProviderApi({
      config,
      systemPrompt: prompt.system,
      userPrompt: prompt.user,
      fetchImpl,
      timeoutMs,
    });

    const validated = parseAndValidateAiJson(rawText, question);
    return {
      evaluationSource: 'ai_provider',
      providerName: config.provider,
      model: config.model,
      aiAvailable: true,
      aiUnavailableReason: null,
      ...validated,
    };
  } catch (err) {
    const msg = String(err?.message || 'PROVIDER_ERROR');
    let reason = 'provider_error';
    if (msg === 'RATE_LIMITED') reason = 'rate_limited';
    else if (msg === 'AUTH_ERROR') reason = 'auth_error';
    else if (msg === 'PROVIDER_OUTAGE') reason = 'provider_outage';
    else if (msg === 'TIMEOUT') reason = 'timeout';
    else if (msg.startsWith('MALFORMED') || msg.startsWith('MISSING_RUBRIC')) reason = 'malformed_response';

    console.warn(`[AI Interview] Falling back to deterministic rubric (${config.provider}: ${reason})`);

    const fallback = evaluateAnswerRuleBased({ question, answerText, interviewType });
    return {
      ...fallback,
      aiAvailable: false,
      aiUnavailableReason: reason,
    };
  }
}

/**
 * Evaluates a conversational follow-up response without losing original question context.
 */
export async function evaluateFollowUpResponse({
  question,
  followUpPrompt,
  followUpAnswer,
  originalEvaluation,
  interviewType = 'technical',
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const trimmed = String(followUpAnswer || '').trim();
  const baseMissing = originalEvaluation?.missingConcepts || question.expectedConcepts || [];
  const config = detectProviderConfig(env);

  if (config.provider !== 'none' && config.apiKey && trimmed.length >= 10) {
    try {
      const rawText = await callProviderApi({
        config,
        systemPrompt:
          'You are an interviewer reviewing a candidate\'s follow-up response. Respond strictly in JSON with keys: clarityScore (0-10), addressedConcepts (string[]), feedbackSummary (string).',
        userPrompt: JSON.stringify({
          originalQuestion: question.interviewerPrompt,
          followUpPrompt,
          followUpAnswer: trimmed.slice(0, MAX_ANSWER_CHARS),
          previouslyMissingConcepts: baseMissing,
        }),
        fetchImpl,
        timeoutMs,
      });

      const parsed = JSON.parse(rawText.replace(/```(?:json)?|```/gi, '').trim());
      return {
        evaluationSource: 'ai_provider',
        clarityScore: Math.max(0, Math.min(10, Number(parsed.clarityScore) || 5)),
        addressedConcepts: Array.isArray(parsed.addressedConcepts) ? parsed.addressedConcepts.map(String) : [],
        feedbackSummary: String(parsed.feedbackSummary || 'Follow-up response reviewed by AI interviewer.'),
      };
    } catch {
      // Fall back cleanly below
    }
  }

  // Rule-based deterministic follow-up evaluation (concise conversational answers shouldn't be penalized harshly for length)
  const simulated = evaluateAnswerRuleBased({
    question: {
      ...question,
      keyPoints: baseMissing.length > 0 ? baseMissing : question.keyPoints,
      expectedConcepts: baseMissing,
    },
    answerText: trimmed,
    interviewType,
  });

  const wordsCount = trimmed.split(/\s+/).filter(Boolean).length;
  const followUpBoost = wordsCount >= 10 ? 1.5 : 0;
  const followUpScore = Math.max(
    0,
    Math.min(10, Math.round((simulated.overallScore + followUpBoost) * 10) / 10)
  );

  return {
    evaluationSource: 'rule_based_fallback',
    clarityScore: followUpScore,
    addressedConcepts: simulated.correctConcepts,
    feedbackSummary:
      simulated.correctConcepts.length > 0
        ? `Rule-based follow-up check: clarified ${simulated.correctConcepts.join(', ')}.`
        : 'Rule-based follow-up check: recorded additional explanation; review missing concepts in ideal answer.',
  };
}
