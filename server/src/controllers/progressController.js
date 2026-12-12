import { dataService } from '../services/dataService.js';
import { computeActiveStreak } from '../services/streakService.js';

/**
 * Get all progress data for current authenticated user
 * GET /api/progress
 */
export async function getProgress(req, res) {
  const user = req.user;
  const timeZone = req.query?.timeZone || 'UTC';
  const activeStreak = computeActiveStreak(user.streak, timeZone);

  return res.status(200).json({
    success: true,
    progress: {
      completedLessonIds: user.completedLessonIds || [],
      bookmarkedLessonIds: user.bookmarkedLessonIds || [],
      bookmarkedQuestionIds: user.bookmarkedQuestionIds || [],
      flashcardProgress: user.flashcardProgress || { known: [], needsRevision: [] },
      codingProgress: {
        solved: user.codingProgress?.solved || [],
        forReview: user.codingProgress?.forReview || [],
        notes: user.codingProgress?.notes || {},
      },
      sqlProgress: {
        solved: user.sqlProgress?.solved || [],
        savedQueries: user.sqlProgress?.savedQueries || {},
      },
      mockProgress: user.mockProgress || { completedSessions: 0, averageScore: 0, sessions: [] },
      learningProfile: user.learningProfile || {
        targetRoleId: 'swe',
        targetCompanyId: null,
        weeklyTargetTopics: 10,
        weeklyTargetQuestions: 25,
        weeklyTargetFlashcards: 40,
      },
      lastVisitedLessonId: user.lastVisitedLessonId || null,
      preferences: user.preferences,
      streak: activeStreak,
      studyStats: {
        completedLessonsCount: (user.completedLessonIds || []).length,
        bookmarkedQuestionsCount: (user.bookmarkedQuestionIds || []).length,
        bookmarkedLessonsCount: (user.bookmarkedLessonIds || []).length,
        flashcardsMasteredCount: ((user.flashcardProgress || {}).known || []).length,
        codingSolvedCount: ((user.codingProgress || {}).solved || []).length,
        sqlSolvedCount: ((user.sqlProgress || {}).solved || []).length,
      },
    },
  });
}

/**
 * Merge / Synchronize local storage progress into user account
 * PUT /api/progress
 */
export async function syncProgress(req, res, next) {
  try {
    const user = req.user;
    const {
      completedLessonIds = [],
      bookmarkedLessonIds = [],
      bookmarkedQuestionIds = [],
      flashcardProgress = {},
      codingSolvedIds = [],
      codingForReviewIds = [],
      codingNotes = {},
      sqlSolvedIds = [],
      sqlSavedQueries = {},
      mockProgress = null,
      lastVisitedLessonId,
    } = req.body;

    // Merge completed lessons safely using Sets
    if (Array.isArray(completedLessonIds)) {
      const merged = new Set([...user.completedLessonIds, ...completedLessonIds.map(String)]);
      user.completedLessonIds = Array.from(merged);
    }

    // Merge bookmarked lessons
    if (Array.isArray(bookmarkedLessonIds)) {
      const merged = new Set([...user.bookmarkedLessonIds, ...bookmarkedLessonIds.map(String)]);
      user.bookmarkedLessonIds = Array.from(merged);
    }

    // Merge bookmarked questions
    if (Array.isArray(bookmarkedQuestionIds)) {
      const merged = new Set([...user.bookmarkedQuestionIds, ...bookmarkedQuestionIds.map(String)]);
      user.bookmarkedQuestionIds = Array.from(merged);
    }

    // Merge flashcards
    if (flashcardProgress) {
      if (Array.isArray(flashcardProgress.known)) {
        const mergedKnown = new Set([...(user.flashcardProgress.known || []), ...flashcardProgress.known.map(String)]);
        user.flashcardProgress.known = Array.from(mergedKnown);
      }
      if (Array.isArray(flashcardProgress.needsRevision)) {
        const mergedRev = new Set([...(user.flashcardProgress.needsRevision || []), ...flashcardProgress.needsRevision.map(String)]);
        user.flashcardProgress.needsRevision = Array.from(mergedRev);
      }
    }

    // Merge coding & SQL
    if (Array.isArray(codingSolvedIds)) {
      const merged = new Set([...(user.codingProgress.solved || []), ...codingSolvedIds.map(String)]);
      user.codingProgress.solved = Array.from(merged);
    }
    if (Array.isArray(codingForReviewIds)) {
      const merged = new Set([...(user.codingProgress.forReview || []), ...codingForReviewIds.map(String)]);
      user.codingProgress.forReview = Array.from(merged);
    }
    if (codingNotes && typeof codingNotes === 'object') {
      user.codingProgress.notes = {
        ...(user.codingProgress.notes || {}),
        ...codingNotes,
      };
      if (typeof user.markModified === 'function') user.markModified('codingProgress');
    }
    if (Array.isArray(sqlSolvedIds)) {
      const merged = new Set([...(user.sqlProgress.solved || []), ...sqlSolvedIds.map(String)]);
      user.sqlProgress.solved = Array.from(merged);
    }
    if (sqlSavedQueries && typeof sqlSavedQueries === 'object') {
      user.sqlProgress.savedQueries = {
        ...(user.sqlProgress.savedQueries || {}),
        ...sqlSavedQueries,
      };
      if (typeof user.markModified === 'function') user.markModified('sqlProgress');
    }

    if (mockProgress && typeof mockProgress === 'object' && Number(mockProgress.completedSessions) > 0) {
      const existingCompleted = Number(user.mockProgress?.completedSessions || 0);
      if (existingCompleted === 0) {
        const answersObj = mockProgress.answers || {};
        const entries = Object.entries(answersObj).map(([sid, val]) => {
          const scores = Array.isArray(val?.scores) ? val.scores.map(Number).filter(Number.isFinite) : [];
          const avg = scores.length > 0 ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : 5;
          return {
            sessionId: sid,
            category: 'all',
            averageScore: avg,
            questionCount: scores.length || 1,
            completedAt: val?.timestamp ? new Date(val.timestamp) : new Date(),
          };
        });
        if (entries.length > 0) {
          const avgAll = Math.round((entries.reduce((s, e) => s + e.averageScore, 0) / entries.length) * 10) / 10;
          user.mockProgress = {
            completedSessions: entries.length,
            averageScore: avgAll,
            sessions: entries.slice(-50),
          };
          if (typeof user.markModified === 'function') user.markModified('mockProgress');
        }
      }
    }

    if (lastVisitedLessonId && typeof lastVisitedLessonId === 'string') {
      user.lastVisitedLessonId = lastVisitedLessonId;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Progress synchronized successfully.',
      progress: {
        completedLessonIds: user.completedLessonIds,
        bookmarkedLessonIds: user.bookmarkedLessonIds,
        bookmarkedQuestionIds: user.bookmarkedQuestionIds,
        flashcardProgress: user.flashcardProgress,
        codingProgress: user.codingProgress,
        sqlProgress: user.sqlProgress,
        mockProgress: user.mockProgress,
        lastVisitedLessonId: user.lastVisitedLessonId,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Mark a lesson as completed
 * POST /api/progress/lessons/:lessonId/complete
 */
export async function completeLesson(req, res, next) {
  try {
    const { lessonId } = req.params;
    const user = req.user;
    const timeZone = req.body?.timeZone || req.query?.timeZone || 'UTC';

    if (!user.completedLessonIds.includes(lessonId)) {
      user.completedLessonIds.push(lessonId);
      user.lastVisitedLessonId = lessonId;
    }

    const { streak } = await dataService.recordActivity(user, {
      activityType: 'lesson_completed',
      contentId: lessonId,
      timeZone,
    });

    return res.status(200).json({
      success: true,
      completed: true,
      lessonId,
      completedLessonIds: user.completedLessonIds,
      streak,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Mark a lesson as uncompleted
 * POST /api/progress/lessons/:lessonId/uncomplete
 */
export async function uncompleteLesson(req, res, next) {
  try {
    const { lessonId } = req.params;
    const user = req.user;

    user.completedLessonIds = user.completedLessonIds.filter((id) => id !== lessonId);
    await user.save();

    return res.status(200).json({
      success: true,
      completed: false,
      lessonId,
      completedLessonIds: user.completedLessonIds,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Add a bookmark (question or lesson)
 * POST /api/progress/bookmarks
 */
export async function addBookmark(req, res, next) {
  try {
    const { contentId, type = 'lesson' } = req.body;
    const user = req.user;

    if (!contentId || typeof contentId !== 'string') {
      return res.status(400).json({ success: false, error: 'Valid contentId is required.' });
    }

    if (type === 'question') {
      if (!user.bookmarkedQuestionIds.includes(contentId)) {
        user.bookmarkedQuestionIds.push(contentId);
      }
    } else {
      if (!user.bookmarkedLessonIds.includes(contentId)) {
        user.bookmarkedLessonIds.push(contentId);
      }
    }

    await user.save();

    return res.status(200).json({
      success: true,
      bookmarked: true,
      contentId,
      type,
      bookmarkedLessonIds: user.bookmarkedLessonIds,
      bookmarkedQuestionIds: user.bookmarkedQuestionIds,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Remove a bookmark
 * DELETE /api/progress/bookmarks/:contentId
 */
export async function removeBookmark(req, res, next) {
  try {
    const { contentId } = req.params;
    const user = req.user;

    user.bookmarkedLessonIds = user.bookmarkedLessonIds.filter((id) => id !== contentId);
    user.bookmarkedQuestionIds = user.bookmarkedQuestionIds.filter((id) => id !== contentId);

    await user.save();

    return res.status(200).json({
      success: true,
      bookmarked: false,
      contentId,
      bookmarkedLessonIds: user.bookmarkedLessonIds,
      bookmarkedQuestionIds: user.bookmarkedQuestionIds,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update flashcard review status
 * PUT /api/progress/flashcards/:flashcardId
 */
export async function updateFlashcardStatus(req, res, next) {
  try {
    const { flashcardId } = req.params;
    const { status, timeZone = 'UTC' } = req.body; // 'known' | 'revision' | 'reset'
    const user = req.user;

    if (!['known', 'revision', 'reset'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status. Allowed values: "known", "revision", "reset"',
      });
    }

    user.flashcardProgress.known = user.flashcardProgress.known.filter((id) => id !== flashcardId);
    user.flashcardProgress.needsRevision = user.flashcardProgress.needsRevision.filter((id) => id !== flashcardId);

    let streak = null;
    if (status === 'known') {
      user.flashcardProgress.known.push(flashcardId);
      const resActivity = await dataService.recordActivity(user, {
        activityType: 'flashcard_reviewed',
        contentId: flashcardId,
        timeZone,
      });
      streak = resActivity.streak;
    } else if (status === 'revision') {
      user.flashcardProgress.needsRevision.push(flashcardId);
      const resActivity = await dataService.recordActivity(user, {
        activityType: 'flashcard_reviewed',
        contentId: flashcardId,
        timeZone,
      });
      streak = resActivity.streak;
    } else {
      await user.save();
    }

    return res.status(200).json({
      success: true,
      flashcardId,
      status,
      flashcardProgress: user.flashcardProgress,
      streak,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Record a qualifying study activity (question solved, coding solved, sql solved, etc.)
 * POST /api/progress/activity
 */
export async function recordStudyActivity(req, res, next) {
  try {
    const { activityType, contentId, subject = '', metadata = {}, timeZone = 'UTC' } = req.body;
    const user = req.user;

    const validTypes = [
      'lesson_completed',
      'quiz_completed',
      'question_solved',
      'coding_solved',
      'sql_solved',
      'flashcard_reviewed',
      'mock_interview',
    ];

    if (!activityType || !validTypes.includes(activityType)) {
      return res.status(400).json({
        success: false,
        error: `Invalid activityType. Allowed types: ${validTypes.join(', ')}`,
      });
    }

    if (!contentId || typeof contentId !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'contentId is required and must be a string.',
      });
    }

    const result = await dataService.recordActivity(user, {
      activityType,
      contentId,
      subject,
      metadata,
      timeZone,
    });

    return res.status(200).json({
      success: true,
      message: 'Qualifying study activity recorded.',
      streak: result.streak,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get dynamic dashboard statistics including greeting, streaks, and analytics
 * GET /api/progress/dashboard
 */
export async function getDashboardStats(req, res, next) {
  try {
    const user = req.user;
    const timeZone = req.query?.timeZone || 'UTC';
    const stats = await dataService.getDashboardStats(user, timeZone);

    return res.status(200).json({
      success: true,
      ...stats,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update coding problem status ('solved' | 'review' | 'unsolved') and/or personal note
 * PUT /api/progress/coding/:problemId
 */
export async function updateCodingStatus(req, res, next) {
  try {
    const { problemId } = req.params;
    const { status = null, note = null, timeZone = 'UTC' } = req.body;
    const user = req.user;

    if (!user.codingProgress) {
      user.codingProgress = { solved: [], forReview: [], notes: {} };
    }

    let streak = null;
    if (status === 'solved') {
      if (!user.codingProgress.solved.includes(problemId)) {
        user.codingProgress.solved.push(problemId);
      }
      user.codingProgress.forReview = (user.codingProgress.forReview || []).filter((id) => id !== problemId);
      const resActivity = await dataService.recordActivity(user, {
        activityType: 'coding_solved',
        contentId: problemId,
        timeZone,
      });
      streak = resActivity.streak;
    } else if (status === 'review') {
      if (!user.codingProgress.forReview.includes(problemId)) {
        user.codingProgress.forReview.push(problemId);
      }
    } else if (status === 'unsolved') {
      user.codingProgress.solved = (user.codingProgress.solved || []).filter((id) => id !== problemId);
      user.codingProgress.forReview = (user.codingProgress.forReview || []).filter((id) => id !== problemId);
    }

    if (note !== null && note !== undefined) {
      const notes = { ...(user.codingProgress.notes || {}) };
      if (String(note).trim() === '') {
        delete notes[problemId];
      } else {
        notes[problemId] = String(note);
      }
      user.codingProgress.notes = notes;
    }

    if (typeof user.markModified === 'function') {
      user.markModified('codingProgress');
    }
    if (status !== 'solved') {
      await user.save();
    }

    return res.status(200).json({
      success: true,
      problemId,
      codingProgress: user.codingProgress,
      streak,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Mark SQL problem as solved and optionally persist the user's SQL query
 * PUT /api/progress/sql/:problemId
 */
export async function markSqlSolved(req, res, next) {
  try {
    const { problemId } = req.params;
    const { query = '', timeZone = 'UTC' } = req.body;
    const user = req.user;

    if (!user.sqlProgress) {
      user.sqlProgress = { solved: [], savedQueries: {} };
    }

    if (!user.sqlProgress.solved.includes(problemId)) {
      user.sqlProgress.solved.push(problemId);
    }

    if (query && typeof query === 'string') {
      user.sqlProgress.savedQueries = {
        ...(user.sqlProgress.savedQueries || {}),
        [problemId]: query,
      };
    }

    if (typeof user.markModified === 'function') {
      user.markModified('sqlProgress');
    }

    const { streak } = await dataService.recordActivity(user, {
      activityType: 'sql_solved',
      contentId: problemId,
      timeZone,
    });

    return res.status(200).json({
      success: true,
      problemId,
      sqlProgress: user.sqlProgress,
      streak,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Clear all bookmarks for the authenticated user
 * DELETE /api/progress/bookmarks
 */
export async function clearAllBookmarks(req, res, next) {
  try {
    const user = req.user;
    user.bookmarkedLessonIds = [];
    user.bookmarkedQuestionIds = [];
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'All cloud bookmarks cleared.',
      bookmarkedLessonIds: [],
      bookmarkedQuestionIds: [],
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Reset study progress for the authenticated user
 * DELETE /api/progress
 */
export async function resetUserProgress(req, res, next) {
  try {
    const user = req.user;
    user.completedLessonIds = [];
    user.flashcardProgress = { known: [], needsRevision: [] };
    user.codingProgress = { solved: [], forReview: [], notes: {} };
    user.sqlProgress = { solved: [], savedQueries: {} };
    user.mockProgress = { completedSessions: 0, averageScore: 0, sessions: [] };
    user.lastVisitedLessonId = null;

    if (typeof user.markModified === 'function') {
      user.markModified('flashcardProgress');
      user.markModified('codingProgress');
      user.markModified('sqlProgress');
      user.markModified('mockProgress');
    }

    await Promise.all([
      dataService.resetFlashcardReviews(user._id),
      dataService.resetLearningPlans(user._id),
      dataService.resetInterviewSessions(user._id),
      dataService.resetCodingWorkspaceData(user._id),
    ]);
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Cloud study progress reset successfully.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Save completed Mock Interview session rubric score
 * POST /api/progress/mock
 */
export async function saveMockInterviewProgress(req, res, next) {
  try {
    const user = req.user;
    const {
      sessionId = `mock_${Date.now()}`,
      category = 'all',
      scores = [],
      timeZone = 'UTC',
    } = req.body;

    const cleanScores = (Array.isArray(scores) ? scores : [])
      .map(Number)
      .filter((n) => Number.isFinite(n) && n >= 0 && n <= 10);

    if (cleanScores.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'At least one valid numeric score (0-10) is required.',
      });
    }

    if (!user.mockProgress) {
      user.mockProgress = { completedSessions: 0, averageScore: 0, sessions: [] };
    }

    const existingSessions = Array.isArray(user.mockProgress.sessions) ? user.mockProgress.sessions : [];
    const alreadySaved = existingSessions.some((s) => s.sessionId === sessionId);

    const sessionAvg =
      Math.round((cleanScores.reduce((a, b) => a + b, 0) / cleanScores.length) * 10) / 10;

    if (!alreadySaved) {
      const updatedSessions = [
        ...existingSessions,
        {
          sessionId: String(sessionId),
          category: String(category || 'all'),
          averageScore: sessionAvg,
          questionCount: cleanScores.length,
          completedAt: new Date(),
        },
      ].slice(-50);

      const overallAvg =
        Math.round(
          (updatedSessions.reduce((sum, s) => sum + (Number(s.averageScore) || 0), 0) /
            updatedSessions.length) *
            10
        ) / 10;

      user.mockProgress.completedSessions = updatedSessions.length;
      user.mockProgress.averageScore = overallAvg;
      user.mockProgress.sessions = updatedSessions;

      if (typeof user.markModified === 'function') {
        user.markModified('mockProgress');
      }

      await dataService.recordActivity(user, {
        activityType: 'mock_interview',
        contentId: String(sessionId),
        subject: String(category || 'Mock Interview'),
        metadata: { averageScore: sessionAvg, questionCount: cleanScores.length },
        timeZone,
      });
    }

    return res.status(200).json({
      success: true,
      idempotentReplay: alreadySaved,
      mockProgress: user.mockProgress,
    });
  } catch (error) {
    next(error);
  }
}
