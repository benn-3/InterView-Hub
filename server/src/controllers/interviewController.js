import crypto from 'crypto';
import { dataService } from '../services/dataService.js';
import { computeAuthoritativeLearningState } from '../services/learningDataAggregator.js';
import {
  buildInterviewQuestionPool,
  getInterviewQuestionById,
} from '../services/interviewBankService.js';
import {
  evaluateInterviewAnswer,
  evaluateFollowUpResponse,
} from '../services/aiInterviewService.js';
import {
  CAREER_ROLES,
  normalizeSubjectSlug,
} from '../../../shared/data/curriculumCatalog.js';
import { getCompanyById } from '../../../client/src/data/companiesData.js';
import {
  mapDifficultyToQuestionLevel,
  stepQuestionDifficulty,
  selectNextAdaptiveQuestion,
  computeWeightedRubricScore,
} from '../../../shared/utils/interviewSimulationEngine.js';

/**
 * Strips ideal answers & expected concept hints for unanswered questions
 * so the candidate cannot inspect reference answers before answering.
 */
export function sanitizeSessionForClient(session) {
  if (!session) return null;
  const answeredSet = new Set(
    (session.answers || []).map((a) => a.questionId)
  );
  const isCompleted = session.status === 'completed';

  const safeQuestions = (session.questions || []).map((q) => {
    const isRevealed = isCompleted || answeredSet.has(q.questionId);
    const base = {
      index: q.index,
      questionId: q.questionId,
      subject: q.subject,
      category: q.category,
      difficulty: q.difficulty,
      interviewerPrompt: q.interviewerPrompt,
      relatedTopicId: q.relatedTopicId || null,
      sourceType: q.sourceType || 'canonical',
      companyName: q.companyName || null,
      adaptationReason: q.adaptationReason || '',
    };
    if (isRevealed) {
      base.expectedConcepts = q.expectedConcepts || [];
    }
    return base;
  });

  return {
    sessionId: session.sessionId,
    targetRoleId: session.targetRoleId,
    companyId: session.companyId || null,
    companyName: session.companyName || null,
    config: session.config,
    questions: safeQuestions,
    answers: session.answers || [],
    difficultyProgression: session.difficultyProgression || [],
    identifiedGaps: session.identifiedGaps || [],
    startedAt: session.startedAt,
    pausedAt: session.pausedAt,
    completedAt: session.completedAt,
    finalScore: session.finalScore || 0,
    rubricAverages: session.rubricAverages || {
      technicalCorrectness: 0,
      conceptualUnderstanding: 0,
      completeness: 0,
      practicalApplication: 0,
      communicationClarity: 0,
    },
    status: session.status,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  };
}

function sanitizeSessionSummary(session) {
  const answers = session.answers || [];
  const aiCount = answers.filter(
    (a) => a.evaluation?.evaluationSource === 'ai_provider'
  ).length;
  return {
    sessionId: session.sessionId,
    targetRoleId: session.targetRoleId,
    companyId: session.companyId || null,
    companyName: session.companyName || null,
    interviewType: session.config?.interviewType || 'technical',
    difficulty: session.config?.difficulty || 'intermediate',
    subject: session.config?.subject || 'all',
    questionCount: session.config?.questionCount || 5,
    answeredCount: answers.filter((a) => !a.skipped).length,
    skippedCount: answers.filter((a) => a.skipped).length,
    evaluationMode: aiCount > 0 ? 'ai_provider' : 'rule_based_fallback',
    finalScore: session.finalScore || 0,
    rubricAverages: session.rubricAverages || {},
    status: session.status,
    startedAt: session.startedAt,
    completedAt: session.completedAt,
    updatedAt: session.updatedAt,
  };
}

function computeSessionAggregates(answers = []) {
  const evaluated = answers.filter((a) => a && a.evaluation);
  if (evaluated.length === 0) {
    return {
      finalScore: 0,
      rubricAverages: {
        technicalCorrectness: 0,
        conceptualUnderstanding: 0,
        completeness: 0,
        practicalApplication: 0,
        communicationClarity: 0,
      },
    };
  }

  const dims = [
    'technicalCorrectness',
    'conceptualUnderstanding',
    'completeness',
    'practicalApplication',
    'communicationClarity',
  ];

  const rubricAverages = {};
  for (const dim of dims) {
    const sum = evaluated.reduce(
      (acc, a) => acc + (Number(a.evaluation?.rubricScores?.[dim]) || 0),
      0
    );
    rubricAverages[dim] = Math.round((sum / evaluated.length) * 10) / 10;
  }

  const scoreSum = evaluated.reduce(
    (acc, a) => acc + (Number(a.evaluation?.overallScore) || 0),
    0
  );
  const finalScore = Math.round((scoreSum / evaluated.length) * 10) / 10;

  return { finalScore, rubricAverages };
}

function formatSessionQuestion(q, index, adaptationReason) {
  return {
    index,
    questionId: q.id,
    subject: q.subject || 'General',
    category: q.category || 'Core',
    difficulty: q.difficulty || 'medium',
    interviewerPrompt: q.interviewerPrompt,
    expectedConcepts: q.expectedConcepts || [],
    relatedTopicId: q.relatedTopicId || null,
    sourceType: q.sourceType || 'canonical',
    companyName: q.companyName || null,
    adaptationReason: adaptationReason || '',
  };
}

/**
 * Start a new adaptive AI Mock Interview session
 * POST /api/interviews/sessions
 */
export async function startInterviewSession(req, res, next) {
  try {
    const user = req.user;
    const {
      targetRoleId = user.learningProfile?.targetRoleId || 'swe',
      companyId = null,
      interviewType = 'technical',
      difficulty = 'intermediate',
      durationMinutes = 30,
      questionCount = 5,
      subject = 'all',
      experienceLevel = 'mid',
      timeZone = 'UTC',
    } = req.body || {};

    const cleanCompanyId =
      companyId && companyId !== 'none' ? String(companyId).trim() : null;
    const companyObj = cleanCompanyId ? getCompanyById(cleanCompanyId) : null;
    if (cleanCompanyId && !companyObj) {
      return res.status(400).json({
        success: false,
        error: `Unknown companyId: ${cleanCompanyId}`,
      });
    }

    const roleObj =
      CAREER_ROLES.find((r) => r.id === targetRoleId) || CAREER_ROLES[0];

    let weakSubjectSlugs = [];
    try {
      const learningState = await computeAuthoritativeLearningState(user, {
        timeZone,
      });
      weakSubjectSlugs = (learningState?.profile?.weakSubjects || []).map(
        (s) => s.slug
      );
    } catch {
      weakSubjectSlugs = [];
    }

    const pool = buildInterviewQuestionPool({
      interviewType,
      targetRoleId: roleObj.id,
      subject,
      companyId: cleanCompanyId,
    });

    const initialQDiff = mapDifficultyToQuestionLevel(difficulty);
    const firstSelection = selectNextAdaptiveQuestion({
      pool,
      usedQuestionIds: [],
      currentDifficulty: initialQDiff,
      previousEvaluations: [],
      targetSubjectSlugs: roleObj.requiredSubjects || [],
      weakSubjectSlugs,
    });

    if (!firstSelection.question) {
      return res.status(400).json({
        success: false,
        error: 'No interview questions matched the requested configuration.',
      });
    }

    const sessionId = `ivs_${crypto.randomUUID()}`;
    const firstQ = formatSessionQuestion(
      firstSelection.question,
      0,
      firstSelection.adaptationReason
    );

    const sessionData = {
      sessionId,
      userId: user._id,
      targetRoleId: roleObj.id,
      companyId: companyObj ? companyObj.id : null,
      companyName: companyObj ? companyObj.name : null,
      config: {
        interviewType,
        difficulty,
        currentQuestionDifficulty: firstSelection.nextDifficulty,
        durationMinutes: Number(durationMinutes) || 30,
        questionCount: Number(questionCount) || 5,
        subject: subject || 'all',
        experienceLevel,
      },
      questions: [firstQ],
      answers: [],
      difficultyProgression: [
        {
          questionNumber: 1,
          questionId: firstQ.questionId,
          difficulty: firstSelection.nextDifficulty,
          adjustment: 'initial',
          reason: firstSelection.adaptationReason,
        },
      ],
      identifiedGaps: [],
      startedAt: new Date(),
      pausedAt: null,
      completedAt: null,
      finalScore: 0,
      rubricAverages: {
        technicalCorrectness: 0,
        conceptualUnderstanding: 0,
        completeness: 0,
        practicalApplication: 0,
        communicationClarity: 0,
      },
      status: 'in_progress',
    };

    const created = await dataService.createInterviewSession(sessionData);

    return res.status(201).json({
      success: true,
      session: sanitizeSessionForClient(created),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * List authenticated user's interview sessions
 * GET /api/interviews/sessions
 */
export async function listInterviewSessions(req, res, next) {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
    const skip = Math.max(Number(req.query.skip) || 0, 0);
    const status = req.query.status || null;

    const { sessions, total } = await dataService.listUserInterviewSessions(
      req.user._id,
      { limit, skip, status }
    );

    return res.status(200).json({
      success: true,
      sessions: sessions.map(sanitizeSessionSummary),
      pagination: {
        total,
        limit,
        skip,
        hasMore: skip + sessions.length < total,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get a single owned interview session
 * GET /api/interviews/sessions/:sessionId
 */
export async function getInterviewSession(req, res, next) {
  try {
    const session = await dataService.getInterviewSessionById(
      req.user._id,
      req.params.sessionId
    );
    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Interview session not found.',
      });
    }

    return res.status(200).json({
      success: true,
      session: sanitizeSessionForClient(session),
    });
  } catch (error) {
    next(error);
  }
}

async function advanceNextAdaptiveQuestion({ session, user, lastEval, timeZone }) {
  const answersCount = session.answers.length;
  const targetCount = session.config?.questionCount || 5;
  if (
    answersCount >= targetCount ||
    session.questions.length > answersCount
  ) {
    return null;
  }

  const roleObj =
    CAREER_ROLES.find((r) => r.id === session.targetRoleId) || CAREER_ROLES[0];

  let weakSubjectSlugs = [];
  try {
    const learningState = await computeAuthoritativeLearningState(user, {
      timeZone,
    });
    weakSubjectSlugs = (learningState?.profile?.weakSubjects || []).map(
      (s) => s.slug
    );
  } catch {
    weakSubjectSlugs = [];
  }

  const pool = buildInterviewQuestionPool({
    interviewType: session.config?.interviewType || 'technical',
    targetRoleId: session.targetRoleId || 'swe',
    subject: session.config?.subject || 'all',
    companyId: session.companyId || null,
  });

  const usedIds = session.questions.map((q) => q.questionId);
  const currentDiff =
    session.config?.currentQuestionDifficulty || 'medium';
  const previousEvals = session.answers
    .map((a) => a.evaluation)
    .filter(Boolean);

  const selection = selectNextAdaptiveQuestion({
    pool,
    usedQuestionIds: usedIds,
    currentDifficulty: currentDiff,
    previousEvaluations: previousEvals,
    targetSubjectSlugs: roleObj?.requiredSubjects || [],
    weakSubjectSlugs,
  });

  if (!selection.question) {
    return null;
  }

  const nextIndex = session.questions.length;
  const formatted = formatSessionQuestion(
    selection.question,
    nextIndex,
    selection.adaptationReason
  );

  session.questions.push(formatted);
  session.config = {
    ...session.config,
    currentQuestionDifficulty: selection.nextDifficulty,
  };
  session.difficultyProgression.push({
    questionNumber: nextIndex + 1,
    questionId: formatted.questionId,
    difficulty: selection.nextDifficulty,
    adjustment: lastEval?.difficultyAdjustment || 'maintain',
    reason: selection.adaptationReason,
  });

  return formatted;
}

/**
 * Save & evaluate candidate answer with idempotency protection
 * POST /api/interviews/sessions/:sessionId/answers
 */
export async function submitInterviewAnswer(req, res, next) {
  try {
    const user = req.user;
    const { sessionId } = req.params;
    const {
      questionId,
      answerText = '',
      submissionEventId = null,
      timeZone = 'UTC',
    } = req.body || {};

    const session = await dataService.getInterviewSessionById(
      user._id,
      sessionId
    );
    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Interview session not found.',
      });
    }

    const existingAnswers = Array.isArray(session.answers)
      ? session.answers
      : [];

    // 1. Idempotent replay check on submissionEventId
    if (submissionEventId) {
      const priorByEvent = existingAnswers.find(
        (a) => a.submissionEventId && a.submissionEventId === submissionEventId
      );
      if (priorByEvent) {
        return res.status(200).json({
          success: true,
          idempotentReplay: true,
          latestAnswer: priorByEvent,
          session: sanitizeSessionForClient(session),
        });
      }
    }

    if (session.status === 'completed') {
      return res.status(409).json({
        success: false,
        error: 'This interview session is already completed.',
      });
    }

    const questionInSession = (session.questions || []).find(
      (q) => q.questionId === questionId
    );
    if (!questionInSession) {
      return res.status(400).json({
        success: false,
        error: `Question ${questionId} does not belong to this interview session.`,
      });
    }

    const alreadyAnswered = existingAnswers.find(
      (a) => a.questionId === questionId
    );
    if (alreadyAnswered) {
      return res.status(409).json({
        success: false,
        error: `Question ${questionId} has already been submitted in this session.`,
      });
    }

    const canonicalQuestion =
      getInterviewQuestionById(questionId, session.companyId) ||
      questionInSession;

    const roleObj = CAREER_ROLES.find((r) => r.id === session.targetRoleId);

    const evaluation = await evaluateInterviewAnswer({
      question: canonicalQuestion,
      answerText,
      interviewType: session.config?.interviewType || 'technical',
      roleTitle: roleObj?.title || 'Software Engineer',
      experienceLevel: session.config?.experienceLevel || 'mid',
    });

    const newAnswer = {
      questionId,
      answerText: String(answerText).trim(),
      skipped: false,
      submissionEventId: submissionEventId ? String(submissionEventId) : null,
      submittedAt: new Date(),
      followUpPrompt: evaluation.followUpQuestion || null,
      followUpAnswer: null,
      followUpSubmittedAt: null,
      followUpFeedback: null,
      evaluation,
    };

    session.answers = [...existingAnswers, newAnswer];
    session.status = 'in_progress';
    session.pausedAt = null;

    const gapSet = new Set(session.identifiedGaps || []);
    for (const gap of evaluation.missingConcepts || []) {
      gapSet.add(gap);
    }
    session.identifiedGaps = Array.from(gapSet).slice(0, 25);

    await advanceNextAdaptiveQuestion({
      session,
      user,
      lastEval: evaluation,
      timeZone,
    });

    const { finalScore, rubricAverages } = computeSessionAggregates(
      session.answers
    );

    const updated = await dataService.claimInterviewAnswerSlot(
      user._id,
      sessionId,
      questionId,
      {
        status: session.status,
        pausedAt: null,
        config: session.config,
        questions: session.questions,
        answers: session.answers,
        difficultyProgression: session.difficultyProgression,
        identifiedGaps: session.identifiedGaps,
        finalScore,
        rubricAverages,
      }
    );

    if (!updated) {
      const latest = await dataService.getInterviewSessionById(user._id, sessionId);
      const matched = submissionEventId && (latest?.answers || []).find((a) => a.submissionEventId === submissionEventId);
      if (matched) {
        return res.status(200).json({
          success: true,
          idempotentReplay: true,
          latestAnswer: matched,
          session: sanitizeSessionForClient(latest),
        });
      }
      return res.status(409).json({
        success: false,
        error: `Question ${questionId} has already been submitted or session was finalized.`,
      });
    }

    return res.status(200).json({
      success: true,
      idempotentReplay: false,
      latestAnswer: newAnswer,
      nextQuestionAvailable:
        updated.questions.length > updated.answers.length,
      session: sanitizeSessionForClient(updated),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Evaluate or skip current question
 * POST /api/interviews/sessions/:sessionId/evaluate
 */
export async function evaluateOrSkipQuestion(req, res, next) {
  try {
    const user = req.user;
    const { sessionId } = req.params;
    const {
      questionId,
      answerText = '',
      skip = false,
      submissionEventId = null,
      timeZone = 'UTC',
    } = req.body || {};

    if (!skip) {
      // Delegate non-skip calls to authoritative answer evaluation handler
      return submitInterviewAnswer(req, res, next);
    }

    const session = await dataService.getInterviewSessionById(
      user._id,
      sessionId
    );
    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Interview session not found.',
      });
    }

    const existingAnswers = Array.isArray(session.answers)
      ? session.answers
      : [];

    if (submissionEventId) {
      const priorByEvent = existingAnswers.find(
        (a) => a.submissionEventId && a.submissionEventId === submissionEventId
      );
      if (priorByEvent) {
        return res.status(200).json({
          success: true,
          idempotentReplay: true,
          latestAnswer: priorByEvent,
          session: sanitizeSessionForClient(session),
        });
      }
    }

    if (session.status === 'completed') {
      return res.status(409).json({
        success: false,
        error: 'This interview session is already completed.',
      });
    }

    const questionInSession = (session.questions || []).find(
      (q) => q.questionId === questionId
    );
    if (!questionInSession) {
      return res.status(400).json({
        success: false,
        error: `Question ${questionId} does not belong to this interview session.`,
      });
    }

    const alreadyAnswered = existingAnswers.find(
      (a) => a.questionId === questionId
    );
    if (alreadyAnswered) {
      return res.status(409).json({
        success: false,
        error: `Question ${questionId} has already been handled in this session.`,
      });
    }

    const canonicalQ =
      getInterviewQuestionById(questionId, session.companyId) ||
      questionInSession;

    const zeroRubric = {
      technicalCorrectness: 0,
      conceptualUnderstanding: 0,
      completeness: 0,
      practicalApplication: 0,
      communicationClarity: 0,
    };

    const skipEval = {
      evaluationSource: 'rule_based_fallback',
      providerName: 'deterministic_rubric',
      aiUnavailableReason: 'Question skipped by candidate.',
      overallScore: computeWeightedRubricScore(zeroRubric),
      rubricScores: zeroRubric,
      correctConcepts: [],
      missingConcepts: canonicalQ.expectedConcepts || [],
      incorrectStatements: [],
      strengths: [],
      improvementAreas: [
        'Question skipped — review core concepts and study notes below.',
      ],
      suggestedAnswer: canonicalQ.idealAnswer || '',
      followUpQuestion: '',
      difficultyAdjustment: 'decrease',
      feedbackSummary:
        'Question skipped (scored 0/10). Difficulty adjusted downward for the next prompt.',
    };

    const skipEntry = {
      questionId,
      answerText: String(answerText || '').trim(),
      skipped: true,
      submissionEventId: submissionEventId ? String(submissionEventId) : null,
      submittedAt: new Date(),
      followUpPrompt: null,
      followUpAnswer: null,
      followUpSubmittedAt: null,
      followUpFeedback: null,
      evaluation: skipEval,
    };

    session.answers = [...existingAnswers, skipEntry];
    const gapSet = new Set(session.identifiedGaps || []);
    for (const gap of skipEval.missingConcepts) gapSet.add(gap);
    session.identifiedGaps = Array.from(gapSet).slice(0, 25);

    await advanceNextAdaptiveQuestion({
      session,
      user,
      lastEval: skipEval,
      timeZone,
    });

    const { finalScore, rubricAverages } = computeSessionAggregates(
      session.answers
    );

    const updated = await dataService.updateInterviewSession(
      user._id,
      sessionId,
      {
        status: 'in_progress',
        pausedAt: null,
        config: session.config,
        questions: session.questions,
        answers: session.answers,
        difficultyProgression: session.difficultyProgression,
        identifiedGaps: session.identifiedGaps,
        finalScore,
        rubricAverages,
      }
    );

    return res.status(200).json({
      success: true,
      idempotentReplay: false,
      latestAnswer: skipEntry,
      nextQuestionAvailable:
        updated.questions.length > updated.answers.length,
      session: sanitizeSessionForClient(updated),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Submit a conversational follow-up answer without losing original question context
 * POST /api/interviews/sessions/:sessionId/follow-up
 */
export async function submitFollowUpAnswer(req, res, next) {
  try {
    const user = req.user;
    const { sessionId } = req.params;
    const { questionId, followUpAnswer = '' } = req.body || {};

    const session = await dataService.getInterviewSessionById(
      user._id,
      sessionId
    );
    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Interview session not found.',
      });
    }
    if (session.status === 'completed') {
      return res.status(409).json({
        success: false,
        error: 'Completed sessions cannot accept new follow-up answers.',
      });
    }

    const answerIdx = (session.answers || []).findIndex(
      (a) => a.questionId === questionId && !a.skipped
    );
    if (answerIdx === -1) {
      return res.status(400).json({
        success: false,
        error:
          'You must submit an initial answer to this question before answering a follow-up.',
      });
    }

    const targetAnswer = session.answers[answerIdx];
    const canonicalQ =
      getInterviewQuestionById(questionId, session.companyId) ||
      session.questions.find((q) => q.questionId === questionId);

    const followUpFeedback = await evaluateFollowUpResponse({
      question: canonicalQ,
      followUpPrompt:
        targetAnswer.followUpPrompt ||
        targetAnswer.evaluation?.followUpQuestion ||
        'Elaborate on practical trade-offs and edge cases.',
      followUpAnswer,
      originalEvaluation: targetAnswer.evaluation,
      interviewType: session.config?.interviewType || 'technical',
    });

    const updatedAnswers = [...session.answers];
    updatedAnswers[answerIdx] = {
      ...targetAnswer,
      followUpAnswer: String(followUpAnswer).trim(),
      followUpSubmittedAt: new Date(),
      followUpFeedback,
    };

    const updated = await dataService.updateInterviewSession(
      user._id,
      sessionId,
      { answers: updatedAnswers }
    );

    return res.status(200).json({
      success: true,
      followUpFeedback,
      session: sanitizeSessionForClient(updated),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Pause, resume, or complete an interview session
 * PATCH /api/interviews/sessions/:sessionId/status
 */
export async function updateInterviewStatus(req, res, next) {
  try {
    const user = req.user;
    const { sessionId } = req.params;
    const { status, timeZone = 'UTC' } = req.body || {};

    const session = await dataService.getInterviewSessionById(
      user._id,
      sessionId
    );
    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Interview session not found.',
      });
    }

    if (session.status === 'completed') {
      if (status === 'completed') {
        return res.status(200).json({
          success: true,
          idempotentReplay: true,
          session: sanitizeSessionForClient(session),
          mockProgress: user.mockProgress,
        });
      }
      return res.status(409).json({
        success: false,
        error: 'Completed interview sessions cannot change status.',
      });
    }

    if (status === 'paused') {
      const updated = await dataService.updateInterviewSession(
        user._id,
        sessionId,
        { status: 'paused', pausedAt: new Date() }
      );
      return res.status(200).json({
        success: true,
        session: sanitizeSessionForClient(updated),
      });
    }

    if (status === 'in_progress') {
      const updated = await dataService.updateInterviewSession(
        user._id,
        sessionId,
        { status: 'in_progress', pausedAt: null }
      );
      return res.status(200).json({
        success: true,
        session: sanitizeSessionForClient(updated),
      });
    }

    // status === 'completed'
    const answers = Array.isArray(session.answers) ? session.answers : [];
    const { finalScore, rubricAverages } = computeSessionAggregates(answers);
    const completedAt = new Date();

    const updatedSession = await dataService.claimInterviewCompletion(
      user._id,
      sessionId,
      {
        status: 'completed',
        pausedAt: null,
        completedAt,
        finalScore,
        rubricAverages,
      }
    );

    if (!updatedSession) {
      const latest = await dataService.getInterviewSessionById(user._id, sessionId);
      return res.status(200).json({
        success: true,
        idempotentReplay: true,
        session: sanitizeSessionForClient(latest || session),
        mockProgress: user.mockProgress,
      });
    }

    // Sync once into user.mockProgress & StudyActivity (idempotent on sessionId)
    if (!user.mockProgress) {
      user.mockProgress = {
        completedSessions: 0,
        averageScore: 0,
        sessions: [],
      };
    }

    const existingMockSessions = Array.isArray(user.mockProgress.sessions)
      ? user.mockProgress.sessions
      : [];
    const alreadySynced = existingMockSessions.some(
      (s) => s.sessionId === sessionId
    );

    if (!alreadySynced && answers.length > 0) {
      const aiCount = answers.filter(
        (a) => a.evaluation?.evaluationSource === 'ai_provider'
      ).length;
      const subjLabel =
        session.config?.subject && session.config.subject !== 'all'
          ? session.config.subject
          : session.config?.interviewType || 'technical';

      const nextSessions = [
        ...existingMockSessions,
        {
          sessionId,
          category: subjLabel,
          interviewType: session.config?.interviewType || 'technical',
          targetRoleId: session.targetRoleId || 'swe',
          companyId: session.companyId || null,
          evaluationSource:
            aiCount > 0 ? 'ai_provider' : 'rule_based_fallback',
          averageScore: finalScore,
          rubricAverages,
          questionCount: answers.length,
          completedAt,
        },
      ].slice(-50);

      const overallAvg =
        Math.round(
          (nextSessions.reduce(
            (sum, s) => sum + (Number(s.averageScore) || 0),
            0
          ) /
            nextSessions.length) *
            10
        ) / 10;

      user.mockProgress = {
        completedSessions: nextSessions.length,
        averageScore: overallAvg,
        sessions: nextSessions,
      };
      if (typeof user.markModified === 'function') {
        user.markModified('mockProgress');
      }

      await dataService.recordActivity(user, {
        activityType: 'mock_interview',
        contentId: sessionId,
        subject: String(subjLabel),
        metadata: {
          averageScore: finalScore,
          questionCount: answers.length,
          evaluationSource:
            aiCount > 0 ? 'ai_provider' : 'rule_based_fallback',
        },
        timeZone,
      });
    }

    return res.status(200).json({
      success: true,
      idempotentReplay: false,
      session: sanitizeSessionForClient(updatedSession),
      mockProgress: user.mockProgress,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Interview history analytics derived strictly from persisted InterviewSession data
 * GET /api/interviews/analytics
 */
export async function getInterviewAnalytics(req, res, next) {
  try {
    const sessions = await dataService.getAllUserInterviewSessions(
      req.user._id
    );
    const completed = sessions.filter((s) => s.status === 'completed');

    const completedWithAnswers = completed.filter(
      (s) => (s.answers || []).length > 0
    );

    const avgScore =
      completedWithAnswers.length > 0
        ? Math.round(
            (completedWithAnswers.reduce(
              (acc, s) => acc + (Number(s.finalScore) || 0),
              0
            ) /
              completedWithAnswers.length) *
              10
          ) / 10
        : 0;

    const bestScore =
      completedWithAnswers.length > 0
        ? Math.max(
            ...completedWithAnswers.map((s) => Number(s.finalScore) || 0)
          )
        : 0;

    const dims = [
      'technicalCorrectness',
      'conceptualUnderstanding',
      'completeness',
      'practicalApplication',
      'communicationClarity',
    ];
    const rubricAverages = {};
    for (const dim of dims) {
      rubricAverages[dim] =
        completedWithAnswers.length > 0
          ? Math.round(
              (completedWithAnswers.reduce(
                (acc, s) => acc + (Number(s.rubricAverages?.[dim]) || 0),
                0
              ) /
                completedWithAnswers.length) *
                10
            ) / 10
          : 0;
    }

    const subjectStats = new Map();
    const typeStats = new Map();
    const weaknessCounts = new Map();
    let aiEvaluatedAnswers = 0;
    let fallbackEvaluatedAnswers = 0;

    for (const s of completedWithAnswers) {
      const qById = new Map((s.questions || []).map((q) => [q.questionId, q]));
      const typeKey = s.config?.interviewType || 'technical';
      if (!typeStats.has(typeKey)) {
        typeStats.set(typeKey, { interviewType: typeKey, sessions: 0, totalScore: 0 });
      }
      const ts = typeStats.get(typeKey);
      ts.sessions += 1;
      ts.totalScore += Number(s.finalScore) || 0;

      for (const ans of s.answers || []) {
        const ev = ans.evaluation;
        if (!ev) continue;
        if (ev.evaluationSource === 'ai_provider') aiEvaluatedAnswers += 1;
        else fallbackEvaluatedAnswers += 1;

        const qObj = qById.get(ans.questionId);
        const subjSlug = normalizeSubjectSlug(qObj?.subject || 'general');
        const subjLabel = qObj?.subject || 'General';
        if (!subjectStats.has(subjSlug)) {
          subjectStats.set(subjSlug, {
            slug: subjSlug,
            subject: subjLabel,
            questionsAnswered: 0,
            totalScore: 0,
          });
        }
        const ss = subjectStats.get(subjSlug);
        ss.questionsAnswered += 1;
        ss.totalScore += Number(ev.overallScore) || 0;

        for (const concept of ev.missingConcepts || []) {
          const clean = String(concept).trim();
          if (!clean) continue;
          weaknessCounts.set(clean, (weaknessCounts.get(clean) || 0) + 1);
        }
      }
    }

    const subjectBreakdown = Array.from(subjectStats.values())
      .map((s) => ({
        ...s,
        averageScore:
          s.questionsAnswered > 0
            ? Math.round((s.totalScore / s.questionsAnswered) * 10) / 10
            : 0,
      }))
      .sort((a, b) => a.averageScore - b.averageScore);

    const typeBreakdown = Array.from(typeStats.values()).map((t) => ({
      interviewType: t.interviewType,
      sessions: t.sessions,
      averageScore:
        t.sessions > 0 ? Math.round((t.totalScore / t.sessions) * 10) / 10 : 0,
    }));

    const commonWeaknesses = Array.from(weaknessCounts.entries())
      .map(([concept, count]) => ({ concept, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const chronological = [...completedWithAnswers].sort(
      (a, b) =>
        new Date(a.completedAt || a.updatedAt) -
        new Date(b.completedAt || b.updatedAt)
    );

    const scoreTrend = chronological.map((s) => ({
      sessionId: s.sessionId,
      completedAt: s.completedAt || s.updatedAt,
      score: Number(s.finalScore) || 0,
      interviewType: s.config?.interviewType || 'technical',
      evaluationMode: (s.answers || []).some(
        (a) => a.evaluation?.evaluationSource === 'ai_provider'
      )
        ? 'ai_provider'
        : 'rule_based_fallback',
    }));

    let improvementDelta = null;
    if (scoreTrend.length >= 2) {
      const latest = scoreTrend[scoreTrend.length - 1].score;
      const earlier = scoreTrend.slice(0, -1);
      const earlierAvg =
        earlier.reduce((sum, x) => sum + x.score, 0) / earlier.length;
      improvementDelta = Math.round((latest - earlierAvg) * 10) / 10;
    }

    return res.status(200).json({
      success: true,
      analytics: {
        totalSessions: sessions.length,
        completedSessions: completed.length,
        activeOrPausedSessions: sessions.filter((s) => s.status !== 'completed')
          .length,
        averageScore: avgScore,
        bestScore,
        improvementDelta,
        rubricAverages,
        subjectBreakdown,
        typeBreakdown,
        commonWeaknesses,
        scoreTrend,
        aiEvaluatedAnswers,
        fallbackEvaluatedAnswers,
        aiConfigured: Boolean(
          process.env.AI_PROVIDER &&
            process.env.AI_PROVIDER !== 'none' &&
            (process.env.OPENAI_API_KEY ||
              process.env.GEMINI_API_KEY ||
              process.env.ANTHROPIC_API_KEY)
        ),
      },
    });
  } catch (error) {
    next(error);
  }
}
