import crypto from 'crypto';
import { dataService } from '../services/dataService.js';
import { ensurePublishedContentLoaded } from '../services/contentManagementService.js';
import {
  getPublicCodingProblems,
  getPublicCodingProblemById,
  getAuthoritativeProblemForExecution,
} from '../services/codingBankService.js';
import { SUPPORTED_LANGUAGES } from '../../../shared/data/codingBank.js';
import {
  executeCodingTests,
  getSandboxStatus,
} from '../services/codeExecutionService.js';
import { generateAiCodeReview } from '../services/aiCodeReviewService.js';

/**
 * List canonical coding problems (without hidden test inputs/outputs)
 * GET /api/coding/problems
 */
export async function listCodingProblems(req, res, next) {
  try {
    await ensurePublishedContentLoaded();
    const { difficulty = 'all', subject = 'all', tag = '' } = req.query || {};
    let problems = getPublicCodingProblems();

    if (difficulty && difficulty !== 'all') {
      problems = problems.filter((p) => p.difficulty === difficulty);
    }
    if (subject && subject !== 'all') {
      problems = problems.filter(
        (p) => p.subject.toLowerCase() === String(subject).toLowerCase()
      );
    }
    if (tag) {
      const tagLower = String(tag).toLowerCase();
      problems = problems.filter((p) =>
        (p.tags || []).some((t) => t.toLowerCase().includes(tagLower))
      );
    }

    const sandboxStatus = await getSandboxStatus();

    return res.status(200).json({
      success: true,
      problems,
      languages: SUPPORTED_LANGUAGES,
      sandboxStatus,
      solvedIds: req.user?.codingProgress?.solved || [],
      forReviewIds: req.user?.codingProgress?.forReview || [],
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get public problem detail + user's submission history for that problem
 * GET /api/coding/problems/:problemId
 */
export async function getCodingProblemDetail(req, res, next) {
  try {
    await ensurePublishedContentLoaded();
    const { problemId } = req.params;
    const problem = getPublicCodingProblemById(problemId);
    if (!problem) {
      return res.status(404).json({
        success: false,
        error: `Coding problem not found: ${problemId}`,
      });
    }

    const [submissions, sandboxStatus] = await Promise.all([
      dataService.listUserCodingSubmissions(req.user._id, { problemId, limit: 20 }),
      getSandboxStatus(),
    ]);

    return res.status(200).json({
      success: true,
      problem,
      submissions,
      sandboxStatus,
      isSolved: (req.user?.codingProgress?.solved || []).includes(problemId),
      isForReview: (req.user?.codingProgress?.forReview || []).includes(problemId),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Run code against public test cases (never marks problem solved)
 * POST /api/coding/execute
 */
export async function executeCodingSample(req, res, next) {
  try {
    await ensurePublishedContentLoaded();
    const {
      problemId,
      language,
      sourceCode,
      includeAiReview = false,
    } = req.body || {};

    const problem = getAuthoritativeProblemForExecution(problemId, false);
    if (!problem) {
      return res.status(404).json({
        success: false,
        error: `Coding problem not found: ${problemId}`,
      });
    }

    const testRunner = req.app?.locals?.codingSandboxRunner || null;
    const execResult = await executeCodingTests({
      problem,
      language,
      sourceCode,
      includeHidden: false,
      sandboxRunner: testRunner,
    });

    let aiReview = null;
    if (includeAiReview) {
      aiReview = await generateAiCodeReview({
        problem,
        language,
        sourceCode,
        executionResult: execResult,
      });
    }

    return res.status(200).json({
      success: true,
      mode: 'execute',
      result: execResult,
      aiReview,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Submit code against authoritative public + hidden test cases (idempotent on submissionEventId).
 * Only verified Accepted executions mark the problem solved and record coding_solved activity.
 * POST /api/coding/submit
 */
export async function submitCodingSolution(req, res, next) {
  try {
    await ensurePublishedContentLoaded();
    const user = req.user;
    const {
      problemId,
      language,
      sourceCode,
      submissionEventId = null,
      includeAiReview = true,
      timeZone = 'UTC',
    } = req.body || {};

    const problem = getAuthoritativeProblemForExecution(problemId, true);
    if (!problem) {
      return res.status(404).json({
        success: false,
        error: `Coding problem not found: ${problemId}`,
      });
    }

    // 1. Idempotent replay check
    if (submissionEventId) {
      const existingSub = await dataService.getCodingSubmissionByEventId(
        user._id,
        submissionEventId
      );
      if (existingSub) {
        return res.status(200).json({
          success: true,
          idempotentReplay: true,
          submission: existingSub,
          codingProgress: user.codingProgress,
        });
      }
    }

    // 2. Run public + hidden tests strictly on backend
    const testRunner = req.app?.locals?.codingSandboxRunner || null;
    const execResult = await executeCodingTests({
      problem,
      language,
      sourceCode,
      includeHidden: true,
      sandboxRunner: testRunner,
    });

    // 3. Optional advisory AI code review (strictly separated from test verdicts)
    let aiReview = null;
    if (includeAiReview) {
      aiReview = await generateAiCodeReview({
        problem,
        language,
        sourceCode,
        executionResult: execResult,
      });
    }

    const submissionId = `csub_${crypto.randomUUID()}`;
    let submissionDoc;
    try {
      submissionDoc = await dataService.createCodingSubmission({
        submissionId,
        userId: user._id,
        problemId,
        language,
        sourceCode,
        mode: 'submit',
        submissionEventId: submissionEventId ? String(submissionEventId) : null,
        status: execResult.status,
        executionMode: execResult.executionMode,
        isVerifiedExecution: execResult.isVerifiedExecution,
        publicResults: execResult.publicResults,
        hiddenPassed: execResult.hiddenPassed,
        hiddenTotal: execResult.hiddenTotal,
        totalPassed: execResult.totalPassed,
        totalTests: execResult.totalTests,
        runtimeMs: execResult.runtimeMs,
        memoryKb: execResult.memoryKb,
        errorMessage: execResult.errorMessage || null,
        aiReview,
      });
    } catch (err) {
      if (err?.code === 11000 && submissionEventId) {
        const concurrentExisting = await dataService.getCodingSubmissionByEventId(
          user._id,
          submissionEventId
        );
        if (concurrentExisting) {
          return res.status(200).json({
            success: true,
            idempotentReplay: true,
            submission: concurrentExisting,
            codingProgress: user.codingProgress,
          });
        }
      }
      throw err;
    }

    // 4. Only Accepted + Verified execution marks solved & records StudyActivity once
    let markedSolved = false;
    if (
      execResult.status === 'Accepted' &&
      execResult.isVerifiedExecution === true
    ) {
      if (!user.codingProgress) {
        user.codingProgress = { solved: [], forReview: [], notes: {} };
      }
      if (!user.codingProgress.solved.includes(problemId)) {
        user.codingProgress.solved.push(problemId);
      }
      user.codingProgress.forReview = (user.codingProgress.forReview || []).filter(
        (id) => id !== problemId
      );
      if (typeof user.markModified === 'function') {
        user.markModified('codingProgress');
      }
      await dataService.recordActivity(user, {
        activityType: 'coding_solved',
        contentId: problemId,
        subject: problem.subject || 'DSA',
        metadata: { language, submissionId, runtimeMs: execResult.runtimeMs },
        timeZone,
      });
      markedSolved = true;
    }

    return res.status(201).json({
      success: true,
      idempotentReplay: false,
      markedSolved,
      submission: submissionDoc,
      codingProgress: user.codingProgress,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Start a timed coding interview session
 * POST /api/coding/interviews
 */
export async function startCodingInterview(req, res, next) {
  try {
    await ensurePublishedContentLoaded();
    const user = req.user;
    const {
      targetRoleId = user.learningProfile?.targetRoleId || 'swe',
      difficulty = 'all',
      problemCount = 2,
      durationMinutes = 45,
    } = req.body || {};

    let candidates = getPublicCodingProblems();
    if (difficulty && difficulty !== 'all') {
      const exact = candidates.filter((p) => p.difficulty === difficulty);
      if (exact.length > 0) candidates = exact;
    }

    // Prioritize unsolved problems first while staying deterministic
    const solvedSet = new Set(user.codingProgress?.solved || []);
    const ordered = [
      ...candidates.filter((p) => !solvedSet.has(p.id)),
      ...candidates.filter((p) => solvedSet.has(p.id)),
    ].slice(0, Math.min(Number(problemCount) || 2, candidates.length));

    const sessionId = `civ_${crypto.randomUUID()}`;
    const draftsByProblem = {};
    for (const p of ordered) {
      draftsByProblem[p.id] = {
        language: 'javascript',
        code: p.starterCode?.javascript || '',
      };
    }

    const session = await dataService.createCodingInterviewSession({
      sessionId,
      userId: user._id,
      targetRoleId,
      difficulty,
      problemCount: ordered.length,
      durationMinutes: Number(durationMinutes) || 45,
      problems: ordered.map((p) => ({
        problemId: p.id,
        title: p.title,
        difficulty: p.difficulty,
        subject: p.subject,
        tags: p.tags || [],
      })),
      submissionsByProblem: {},
      draftsByProblem,
      status: 'in_progress',
      startedAt: new Date(),
      resumedAt: new Date(),
      accumulatedActiveSeconds: 0,
      pausedAt: null,
      completedAt: null,
      elapsedSeconds: 0,
      finalScore: 0,
    });

    return res.status(201).json({
      success: true,
      session,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * List owned coding interview sessions
 * GET /api/coding/interviews
 */
export async function listCodingInterviews(req, res, next) {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
    const skip = Math.max(Number(req.query.skip) || 0, 0);
    const { sessions, total } = await dataService.listUserCodingInterviewSessions(
      req.user._id,
      { limit, skip }
    );
    return res.status(200).json({
      success: true,
      sessions,
      pagination: { total, limit, skip },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get owned coding interview session
 * GET /api/coding/interviews/:sessionId
 */
export async function getCodingInterview(req, res, next) {
  try {
    const session = await dataService.getCodingInterviewSessionById(
      req.user._id,
      req.params.sessionId
    );
    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Coding interview session not found.',
      });
    }
    return res.status(200).json({ success: true, session });
  } catch (error) {
    next(error);
  }
}

/**
 * Update drafts, submit problem inside interview session, pause/resume, or complete interview
 * PATCH /api/coding/interviews/:sessionId
 */
export async function updateCodingInterview(req, res, next) {
  try {
    await ensurePublishedContentLoaded();
    const user = req.user;
    const { sessionId } = req.params;
    const {
      status = null,
      draftProblemId = null,
      draftLanguage = null,
      draftCode = null,
      submitProblemId = null,
      submitLanguage = null,
      submitCode = null,
      elapsedSeconds = null,
      timeZone = 'UTC',
    } = req.body || {};

    const session = await dataService.getCodingInterviewSessionById(
      user._id,
      sessionId
    );
    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Coding interview session not found.',
      });
    }

    if (session.status === 'completed') {
      if (status === 'completed') {
        return res.status(200).json({
          success: true,
          idempotentReplay: true,
          session,
        });
      }
      return res.status(409).json({
        success: false,
        error: 'Completed coding interview sessions cannot be modified.',
      });
    }

    const nextDrafts = { ...(session.draftsByProblem || {}) };
    if (draftProblemId && typeof draftCode === 'string') {
      nextDrafts[draftProblemId] = {
        language: draftLanguage || nextDrafts[draftProblemId]?.language || 'javascript',
        code: draftCode,
      };
    }

    const nextSubmissions = { ...(session.submissionsByProblem || {}) };
    let latestSubmission = null;
    if (submitProblemId && submitLanguage && typeof submitCode === 'string') {
      const problem = getAuthoritativeProblemForExecution(submitProblemId, true);
      if (!problem) {
        return res.status(404).json({
          success: false,
          error: `Problem ${submitProblemId} not found.`,
        });
      }
      const testRunner = req.app?.locals?.codingSandboxRunner || null;
      const execResult = await executeCodingTests({
        problem,
        language: submitLanguage,
        sourceCode: submitCode,
        includeHidden: true,
        sandboxRunner: testRunner,
      });

      const subId = `csub_${crypto.randomUUID()}`;
      latestSubmission = await dataService.createCodingSubmission({
        submissionId: subId,
        userId: user._id,
        problemId: submitProblemId,
        language: submitLanguage,
        sourceCode: submitCode,
        mode: 'interview',
        status: execResult.status,
        executionMode: execResult.executionMode,
        isVerifiedExecution: execResult.isVerifiedExecution,
        publicResults: execResult.publicResults,
        hiddenPassed: execResult.hiddenPassed,
        hiddenTotal: execResult.hiddenTotal,
        totalPassed: execResult.totalPassed,
        totalTests: execResult.totalTests,
        runtimeMs: execResult.runtimeMs,
        memoryKb: execResult.memoryKb,
        errorMessage: execResult.errorMessage || null,
      });

      nextSubmissions[submitProblemId] = {
        submissionId: subId,
        language: submitLanguage,
        status: execResult.status,
        isVerifiedExecution: execResult.isVerifiedExecution,
        totalPassed: execResult.totalPassed,
        totalTests: execResult.totalTests,
        runtimeMs: execResult.runtimeMs,
        submittedAt: new Date(),
      };
      nextDrafts[submitProblemId] = { language: submitLanguage, code: submitCode };

      if (execResult.status === 'Accepted' && execResult.isVerifiedExecution === true) {
        if (!user.codingProgress) {
          user.codingProgress = { solved: [], forReview: [], notes: {} };
        }
        if (!user.codingProgress.solved.includes(submitProblemId)) {
          user.codingProgress.solved.push(submitProblemId);
        }
        if (typeof user.markModified === 'function') {
          user.markModified('codingProgress');
        }
        await dataService.recordActivity(user, {
          activityType: 'coding_solved',
          contentId: submitProblemId,
          subject: problem.subject || 'DSA',
          metadata: { sessionId, language: submitLanguage },
          timeZone,
        });
      }
    }

    // Compute server-authoritative elapsed seconds (never trust client timer values)
    const now = new Date();
    const baseAccum = Number(session.accumulatedActiveSeconds) || 0;
    const activeSegmentSecs =
      session.status === 'in_progress' && (session.resumedAt || session.startedAt)
        ? Math.max(0, Math.floor((now.getTime() - new Date(session.resumedAt || session.startedAt).getTime()) / 1000))
        : 0;
    const authoritativeElapsed = Math.min(
      (Number(session.durationMinutes) || 45) * 60 + 60,
      baseAccum + activeSegmentSecs
    );

    const updates = {
      draftsByProblem: nextDrafts,
      submissionsByProblem: nextSubmissions,
      elapsedSeconds: authoritativeElapsed,
    };

    if (status === 'paused') {
      updates.status = 'paused';
      updates.pausedAt = now;
      updates.accumulatedActiveSeconds = authoritativeElapsed;
    } else if (status === 'in_progress') {
      updates.status = 'in_progress';
      updates.pausedAt = null;
      updates.resumedAt = now;
    } else if (status === 'completed') {
      updates.status = 'completed';
      updates.pausedAt = null;
      updates.completedAt = now;
      updates.accumulatedActiveSeconds = authoritativeElapsed;

      const probs = session.problems || [];
      let totalPct = 0;
      for (const p of probs) {
        const sub = nextSubmissions[p.problemId];
        if (sub && sub.isVerifiedExecution && sub.totalTests > 0) {
          totalPct += (sub.totalPassed / sub.totalTests) * 100;
        }
      }
      updates.finalScore =
        probs.length > 0 ? Math.round(totalPct / probs.length) : 0;

      const claimed = await dataService.claimCodingInterviewCompletion(
        user._id,
        sessionId,
        updates
      );
      if (!claimed) {
        const latest = await dataService.getCodingInterviewSessionById(user._id, sessionId);
        return res.status(200).json({
          success: true,
          idempotentReplay: true,
          session: latest || session,
          latestSubmission,
        });
      }
      return res.status(200).json({
        success: true,
        idempotentReplay: false,
        session: claimed,
        latestSubmission,
      });
    }

    const updated = await dataService.updateCodingInterviewSession(
      user._id,
      sessionId,
      updates
    );

    return res.status(200).json({
      success: true,
      session: updated,
      latestSubmission,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Aggregated coding submissions & interview analytics
 * GET /api/coding/analytics
 */
export async function getCodingAnalytics(req, res, next) {
  try {
    const userId = req.user._id;
    const [submissions, interviewRes, sandboxStatus] = await Promise.all([
      dataService.listUserCodingSubmissions(userId, { limit: 200 }),
      dataService.listUserCodingInterviewSessions(userId, { limit: 50, skip: 0 }),
      getSandboxStatus(),
    ]);

    const verifiedSubmissions = submissions.filter((s) => s.isVerifiedExecution);
    const acceptedSubmissions = verifiedSubmissions.filter(
      (s) => s.status === 'Accepted'
    );
    const unverifiedCount = submissions.length - verifiedSubmissions.length;

    const languageBreakdown = {};
    for (const s of submissions) {
      languageBreakdown[s.language] = (languageBreakdown[s.language] || 0) + 1;
    }

    const completedInterviews = interviewRes.sessions.filter(
      (s) => s.status === 'completed'
    );
    const avgInterviewScore =
      completedInterviews.length > 0
        ? Math.round(
            completedInterviews.reduce((acc, s) => acc + (Number(s.finalScore) || 0), 0) /
              completedInterviews.length
          )
        : 0;

    return res.status(200).json({
      success: true,
      analytics: {
        totalProblems: getPublicCodingProblems().length,
        solvedCount: (req.user?.codingProgress?.solved || []).length,
        totalSubmissions: submissions.length,
        verifiedSubmissionsCount: verifiedSubmissions.length,
        acceptedSubmissionsCount: acceptedSubmissions.length,
        acceptanceRate:
          verifiedSubmissions.length > 0
            ? Math.round((acceptedSubmissions.length / verifiedSubmissions.length) * 100)
            : null,
        unverifiedOrUnavailableCount: unverifiedCount,
        languageBreakdown,
        completedCodingInterviews: completedInterviews.length,
        averageInterviewScore: avgInterviewScore,
        sandboxStatus,
      },
    });
  } catch (error) {
    next(error);
  }
}
