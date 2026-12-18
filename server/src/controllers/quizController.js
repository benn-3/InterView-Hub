import { dataService } from '../services/dataService.js';
import {
  gradeQuizAnswers,
  validateQuestionIdSet,
  getMcqPostSubmissionDetails,
} from '../services/mcqBankService.js';
import { ensurePublishedContentLoaded } from '../services/contentManagementService.js';
import { computeActiveStreak } from '../services/streakService.js';

function enrichAttemptAnswersPostSubmission(answers = []) {
  return (Array.isArray(answers) ? answers : []).map((a) => {
    const plain = typeof a?.toObject === 'function' ? a.toObject() : { ...a };
    if (plain.correctOption !== undefined && plain.explanation) {
      return plain;
    }
    const details = getMcqPostSubmissionDetails(plain.questionId);
    if (!details) return plain;
    return {
      ...plain,
      correctOption: plain.correctOption ?? details.correctOption,
      explanation: plain.explanation || details.explanation,
    };
  });
}

function serializeAttemptSummary(attempt) {
  return {
    id: attempt._id.toString(),
    submissionId: attempt.submissionId || null,
    quizId: attempt.quizId,
    subject: attempt.subject,
    mode: attempt.mode || 'practice',
    isTimed: Boolean(attempt.isTimed ?? attempt.mode === 'timed'),
    timedOut: Boolean(attempt.timedOut),
    difficultyFilter: attempt.difficultyFilter || 'all',
    timeLimitSeconds: attempt.timeLimitSeconds || 0,
    questionIds: attempt.questionIds || [],
    gradingStatus: attempt.gradingStatus || 'verified',
    totalQuestions: attempt.totalQuestions,
    correctAnswers: attempt.correctAnswers,
    scorePercentage: attempt.scorePercentage,
    durationSeconds: attempt.durationSeconds || 0,
    startedAt: attempt.startedAt,
    completedAt: attempt.completedAt,
    answers: enrichAttemptAnswersPostSubmission(attempt.answers || []),
  };
}

/**
 * Start and register a tracked assessment session with server start timestamp and canonical questionIds.
 * POST /api/quizzes/sessions
 */
export async function startAssessmentSession(req, res, next) {
  try {
    await ensurePublishedContentLoaded();
    const {
      submissionId,
      subject = 'General',
      mode = 'assessment',
      difficultyFilter = 'all',
      timeLimitSeconds = 0,
      questionIds = [],
    } = req.body;

    const user = req.user;
    const { validIds, unknownIds } = validateQuestionIdSet(questionIds);

    if (validIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Assessment must include at least one valid questionId from the canonical question bank.',
        unknownQuestionIds: unknownIds,
      });
    }

    const existingSession = await dataService.findQuizSessionBySubmissionId(submissionId);
    if (existingSession) {
      if (existingSession.userId.toString() !== user._id.toString()) {
        return res.status(403).json({
          success: false,
          error: 'Submission ID belongs to another user.',
        });
      }
      return res.status(200).json({
        success: true,
        session: {
          submissionId: existingSession.submissionId,
          startedAt: existingSession.startedAt,
          timeLimitSeconds: existingSession.timeLimitSeconds,
          questionCount: existingSession.questionIds.length,
          status: existingSession.status,
        },
      });
    }

    const normalizedMode = mode === 'timed' && Number(timeLimitSeconds) > 0 ? 'timed' : 'assessment';
    const normalizedLimit = normalizedMode === 'timed' ? Math.max(1, Number(timeLimitSeconds) || 0) : 0;

    const session = await dataService.createQuizSession({
      userId: user._id,
      submissionId,
      subject: String(subject || 'General'),
      mode: normalizedMode,
      difficultyFilter: String(difficultyFilter || 'all'),
      questionIds: validIds,
      timeLimitSeconds: normalizedLimit,
      startedAt: new Date(),
      status: 'in_progress',
    });

    return res.status(201).json({
      success: true,
      session: {
        submissionId: session.submissionId,
        startedAt: session.startedAt,
        timeLimitSeconds: session.timeLimitSeconds,
        questionCount: session.questionIds.length,
        status: session.status,
      },
      rejectedQuestionIds: unknownIds,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Record an authoritatively graded quiz attempt (idempotent when submissionId is supplied)
 * or lightweight single-question practice activity.
 * POST /api/quizzes/attempts
 */
export async function saveQuizAttempt(req, res, next) {
  try {
    await ensurePublishedContentLoaded();
    const {
      submissionId = null,
      quizId,
      subject = 'General',
      mode = 'practice',
      difficultyFilter = 'all',
      timeLimitSeconds = 0,
      startedAt: clientStartedAt = null,
      timedOut: clientTimedOut = false,
      questionIds: clientQuestionIds = null,
      totalQuestions,
      durationSeconds = 0,
      answers = [],
    } = req.body;

    const user = req.user;
    const requestedTotal = Number(totalQuestions);

    if (isNaN(requestedTotal) || requestedTotal < 1) {
      return res.status(400).json({ success: false, error: 'totalQuestions must be at least 1' });
    }

    const timeZone = req.body?.timeZone || req.query?.timeZone || 'UTC';
    const submittedAnswers = Array.isArray(answers) ? answers : [];

    // 1. Idempotency check (for assessment submissions with submissionId)
    if (submissionId) {
      const existingAttempt = await dataService.findQuizAttemptBySubmissionId(submissionId);
      if (existingAttempt) {
        if (existingAttempt.userId.toString() !== user._id.toString()) {
          return res.status(403).json({
            success: false,
            error: 'Submission ID belongs to another user.',
          });
        }
        return res.status(200).json({
          success: true,
          idempotentReplay: true,
          message: 'Existing graded attempt returned (idempotent replay).',
          attempt: serializeAttemptSummary(existingAttempt),
          streak: computeActiveStreak(user.streak, timeZone),
        });
      }
    }

    // 2. Ordinary single-question browsing in practice mode should record study activity
    // without polluting assessment history with 1-question QuizAttempt rows.
    if (mode === 'practice' && requestedTotal === 1 && !submissionId && (!Array.isArray(clientQuestionIds) || clientQuestionIds.length <= 1)) {
      const { gradedAnswers, correctAnswers: verifiedCorrect, unknownQuestionIds, gradingStatus } =
        gradeQuizAnswers(submittedAnswers, subject);

      const singleQuestionId = gradedAnswers[0]?.questionId || String(quizId || 'mcq_browse');
      const { streak } = await dataService.recordActivity(user, {
        activityType: 'question_solved',
        contentId: singleQuestionId,
        subject: gradedAnswers[0]?.subject || String(subject || 'General'),
        metadata: {
          mode: 'practice',
          isCorrect: gradedAnswers[0]?.isCorrect ?? false,
          gradingStatus,
        },
        timeZone,
      });

      return res.status(200).json({
        success: true,
        recordedAsPractice: true,
        message: 'Practice question recorded without creating an assessment history entry.',
        attempt: null,
        grading: {
          questionId: singleQuestionId,
          isCorrect: Boolean(gradedAnswers[0]?.isCorrect),
          correctOption: gradedAnswers[0]?.correctOption ?? null,
          explanation: gradedAnswers[0]?.explanation || '',
          correctAnswers: verifiedCorrect,
          totalQuestions: 1,
          gradingStatus,
          unknownQuestionIds,
        },
        streak,
      });
    }

    // 3. Look up server QuizSession if submissionId was registered at start
    let serverSession = null;
    if (submissionId) {
      serverSession = await dataService.findQuizSessionBySubmissionId(submissionId);
      if (serverSession && serverSession.userId.toString() !== user._id.toString()) {
        return res.status(403).json({
          success: false,
          error: 'Submission session belongs to another user.',
        });
      }
    }

    // 4. Derive authoritative question set & denominator (never arbitrary client totalQuestions)
    let authoritativeQuestionIds = null;
    if (serverSession?.questionIds?.length > 0) {
      authoritativeQuestionIds = serverSession.questionIds;
    } else if (Array.isArray(clientQuestionIds) && clientQuestionIds.length > 0) {
      const { validIds } = validateQuestionIdSet(clientQuestionIds);
      if (validIds.length > 0) {
        authoritativeQuestionIds = validIds;
      }
    }

    const {
      gradedAnswers,
      totalQuestions: gradedTotal,
      correctAnswers: verifiedCorrect,
      unansweredCount,
      duplicateQuestionIds,
      rejectedQuestionIds,
      unknownQuestionIds,
      gradingStatus,
    } = gradeQuizAnswers(submittedAnswers, subject, authoritativeQuestionIds);

    // Denominator comes from the validated question set when tracked; for legacy requests
    // without questionIds, never allow shrinking below submitted or deduplicated answers.
    const total = authoritativeQuestionIds
      ? authoritativeQuestionIds.length
      : Math.max(requestedTotal, submittedAnswers.length, gradedTotal, 1);
    const correct = Math.min(verifiedCorrect, total);
    const scorePercentage = Math.round((correct / total) * 100);

    // 5. Server-side timer & elapsed duration validation
    const completedAt = new Date();
    const effectiveMode = serverSession?.mode || (mode === 'timed' ? 'timed' : mode === 'assessment' ? 'assessment' : 'practice');
    const effectiveLimit =
      effectiveMode === 'timed'
        ? Math.max(0, Number(serverSession?.timeLimitSeconds ?? timeLimitSeconds) || 0)
        : 0;
    const isTimed = effectiveMode === 'timed' && effectiveLimit > 0;

    let effectiveStart = null;
    if (serverSession?.startedAt) {
      effectiveStart = new Date(serverSession.startedAt);
    } else if (clientStartedAt) {
      const parsed = new Date(clientStartedAt);
      if (!Number.isNaN(parsed.getTime()) && parsed.getTime() <= completedAt.getTime()) {
        effectiveStart = parsed;
      }
    }

    const rawClientDuration = Math.max(0, Number(durationSeconds) || 0);
    let validatedDuration = rawClientDuration;

    if (effectiveStart) {
      const serverElapsed = Math.max(0, Math.round((completedAt.getTime() - effectiveStart.getTime()) / 1000));
      validatedDuration = isTimed
        ? Math.min(serverElapsed, effectiveLimit)
        : Math.min(serverElapsed, 86400);
    } else {
      validatedDuration = isTimed
        ? Math.min(rawClientDuration, effectiveLimit)
        : Math.min(rawClientDuration, 86400);
    }

    const serverTimedOut =
      isTimed &&
      (Boolean(clientTimedOut) ||
        (effectiveStart
          ? Math.round((completedAt.getTime() - effectiveStart.getTime()) / 1000) >= effectiveLimit
          : false));

    // 6. Persist QuizAttempt (with race-condition duplicate key fallback on submissionId)
    let attempt;
    try {
      attempt = await dataService.recordQuizAttempt({
        userId: user._id,
        ...(submissionId ? { submissionId } : {}),
        quizId: String(quizId || 'assessment_' + Date.now()),
        subject: String(serverSession?.subject || subject || 'General'),
        mode: effectiveMode,
        isTimed,
        timedOut: serverTimedOut,
        difficultyFilter: String(serverSession?.difficultyFilter || difficultyFilter || 'all'),
        timeLimitSeconds: effectiveLimit,
        questionIds: authoritativeQuestionIds || gradedAnswers.map((a) => a.questionId),
        gradingStatus,
        totalQuestions: total,
        correctAnswers: correct,
        scorePercentage,
        durationSeconds: validatedDuration,
        startedAt: effectiveStart || completedAt,
        completedAt,
        answers: gradedAnswers,
      });
    } catch (err) {
      if (err?.code === 11000 && submissionId) {
        const racedAttempt = await dataService.findQuizAttemptBySubmissionId(submissionId);
        if (racedAttempt && racedAttempt.userId.toString() === user._id.toString()) {
          return res.status(200).json({
            success: true,
            idempotentReplay: true,
            message: 'Existing graded attempt returned (idempotent replay).',
            attempt: serializeAttemptSummary(racedAttempt),
            streak: computeActiveStreak(user.streak, timeZone),
          });
        }
      }
      throw err;
    }

    if (submissionId) {
      await dataService.markQuizSessionSubmitted(submissionId, attempt._id);
    }

    const { streak } = await dataService.recordActivity(user, {
      activityType: 'quiz_completed',
      contentId: String(submissionId || attempt.quizId),
      subject: String(attempt.subject),
      metadata: {
        mode: effectiveMode,
        scorePercentage,
        correct,
        total,
        unansweredCount,
        gradingStatus,
      },
      timeZone,
    });

    return res.status(201).json({
      success: true,
      idempotentReplay: false,
      message: 'Quiz attempt recorded and graded server-side.',
      attempt: serializeAttemptSummary(attempt),
      duplicateQuestionIds,
      rejectedQuestionIds,
      unknownQuestionIds,
      streak,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get paginated quiz history for authenticated user (with subject filtering in DB and memory modes)
 * GET /api/quizzes/history
 */
export async function getQuizHistory(req, res, next) {
  try {
    const user = req.user;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const subject = req.query.subject || null;

    const { attempts, total } = await dataService.getQuizHistory(user._id, {
      limit,
      skip: (page - 1) * limit,
      subject,
    });

    return res.status(200).json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      attempts: attempts.map((a) => ({
        id: a._id.toString(),
        submissionId: a.submissionId || null,
        quizId: a.quizId,
        subject: a.subject,
        mode: a.mode || 'practice',
        isTimed: Boolean(a.isTimed ?? a.mode === 'timed'),
        timedOut: Boolean(a.timedOut),
        difficultyFilter: a.difficultyFilter || 'all',
        timeLimitSeconds: a.timeLimitSeconds || 0,
        gradingStatus: a.gradingStatus || 'verified',
        totalQuestions: a.totalQuestions,
        correctAnswers: a.correctAnswers,
        scorePercentage: a.scorePercentage,
        durationSeconds: a.durationSeconds || 0,
        startedAt: a.startedAt,
        completedAt: a.completedAt,
      })),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get full detail of a single quiz attempt owned by the authenticated user
 * GET /api/quizzes/attempts/:attemptId
 */
export async function getQuizAttemptById(req, res, next) {
  try {
    await ensurePublishedContentLoaded();
    const { attemptId } = req.params;
    const attempt = await dataService.getQuizAttemptById(req.user._id, attemptId);

    if (!attempt) {
      return res.status(404).json({
        success: false,
        error: 'Quiz attempt not found.',
      });
    }

    return res.status(200).json({
      success: true,
      attempt: serializeAttemptSummary(attempt),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get aggregated quiz analytics for the authenticated user
 * GET /api/quizzes/analytics
 */
export async function getQuizAnalytics(req, res, next) {
  try {
    const analytics = await dataService.getQuizAnalytics(req.user._id);
    return res.status(200).json({
      success: true,
      analytics,
    });
  } catch (error) {
    next(error);
  }
}
