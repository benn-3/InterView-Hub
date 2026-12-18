import { dataService } from '../services/dataService.js';
import { ensurePublishedContentLoaded } from '../services/contentManagementService.js';
import {
  getAllCanonicalFlashcards,
  getCanonicalFlashcard,
  matchesFlashcardSubject,
} from '../services/flashcardBankService.js';
import { computeActiveStreak } from '../services/streakService.js';
import {
  calculateNextReview,
  buildReviewQueue,
  computeRevisionDashboardStats,
  DEFAULT_CARD_SCHEDULE,
  VALID_RATINGS,
} from '../../../shared/utils/spacedRepetition.js';

function serializeReviewRecord(rec) {
  if (!rec) return null;
  return {
    id: rec._id ? rec._id.toString() : null,
    flashcardId: rec.flashcardId,
    subject: rec.subject,
    relatedTopicId: rec.relatedTopicId || null,
    easeFactor: rec.easeFactor,
    intervalDays: rec.intervalDays,
    repetitionCount: rec.repetitionCount,
    lapseCount: rec.lapseCount || 0,
    nextReviewAt: rec.nextReviewAt,
    lastReviewedAt: rec.lastReviewedAt,
    lastRating: rec.lastRating,
    status: rec.status,
    reviewCount: rec.reviewCount,
    createdAt: rec.createdAt,
    updatedAt: rec.updatedAt,
  };
}

function serializeLog(log) {
  return {
    id: log._id ? log._id.toString() : null,
    flashcardId: log.flashcardId,
    subject: log.subject,
    relatedTopicId: log.relatedTopicId || null,
    rating: log.rating,
    previousIntervalDays: log.previousIntervalDays || 0,
    newIntervalDays: log.newIntervalDays,
    previousEaseFactor: log.previousEaseFactor || 2.5,
    newEaseFactor: log.newEaseFactor,
    nextReviewAt: log.nextReviewAt,
    reviewedAt: log.reviewedAt,
    sessionId: log.sessionId || null,
    clientEventId: log.clientEventId || null,
  };
}

function serializeSession(session) {
  if (!session) return null;
  return {
    id: session._id ? session._id.toString() : null,
    sessionId: session.sessionId,
    subject: session.subject,
    topicId: session.topicId,
    mode: session.mode,
    cardIds: session.cardIds || [],
    completedCardIds: session.completedCardIds || [],
    currentIndex: session.currentIndex || 0,
    ratingsSummary: session.ratingsSummary || { again: 0, hard: 0, good: 0, easy: 0 },
    status: session.status,
    startedAt: session.startedAt,
    pausedAt: session.pausedAt,
    completedAt: session.completedAt,
  };
}

/**
 * Apply an authoritative SM-2 rating for a single canonical card on behalf of `user`.
 * Handles idempotency via `clientEventId` and updates legacy `flashcardProgress` compatibility.
 */
async function processAuthoritativeCardReview(
  user,
  { flashcardId, rating, clientEventId = null, sessionId = null, reviewedAt = null }
) {
  const card = getCanonicalFlashcard(flashcardId);
  if (!card) {
    return { errorStatus: 400, error: `Unknown flashcardId: ${flashcardId}` };
  }
  if (!VALID_RATINGS.includes(rating)) {
    return { errorStatus: 400, error: `Invalid recall rating: ${rating}` };
  }

  // Idempotent duplicate check before mutating schedule
  if (clientEventId) {
    const existingLog = await dataService.findFlashcardReviewLogByEventId(user._id, clientEventId);
    if (existingLog) {
      const currentReview = await dataService.getFlashcardReview(user._id, flashcardId);
      return {
        idempotentReplay: true,
        review: serializeReviewRecord(currentReview),
        log: serializeLog(existingLog),
      };
    }
  }

  const existingReview = await dataService.getFlashcardReview(user._id, card.id);
  const now = reviewedAt && !Number.isNaN(new Date(reviewedAt).getTime())
    ? new Date(reviewedAt)
    : new Date();

  const nextSchedule = calculateNextReview(existingReview || DEFAULT_CARD_SCHEDULE, rating, now);

  const savedReview = await dataService.upsertFlashcardReview(user._id, card.id, {
    subject: card.subject,
    relatedTopicId: card.relatedTopicId || null,
    easeFactor: nextSchedule.easeFactor,
    intervalDays: nextSchedule.intervalDays,
    repetitionCount: nextSchedule.repetitionCount,
    lapseCount: nextSchedule.lapseCount,
    nextReviewAt: new Date(nextSchedule.nextReviewAt),
    lastReviewedAt: new Date(nextSchedule.lastReviewedAt),
    lastRating: nextSchedule.lastRating,
    status: nextSchedule.status,
    reviewCount: nextSchedule.reviewCount,
  });

  const savedLog = await dataService.recordFlashcardReviewLog({
    userId: user._id,
    flashcardId: card.id,
    subject: card.subject,
    relatedTopicId: card.relatedTopicId || null,
    rating,
    previousIntervalDays: existingReview?.intervalDays || 0,
    newIntervalDays: nextSchedule.intervalDays,
    previousEaseFactor: existingReview?.easeFactor || 2.5,
    newEaseFactor: nextSchedule.easeFactor,
    nextReviewAt: new Date(nextSchedule.nextReviewAt),
    reviewedAt: now,
    sessionId: sessionId || null,
    ...(clientEventId ? { clientEventId } : {}),
  });

  // Sync backward-compatible legacy buckets on User document
  if (!user.flashcardProgress) {
    user.flashcardProgress = { known: [], needsRevision: [] };
  }
  user.flashcardProgress.known = (user.flashcardProgress.known || []).filter((id) => id !== card.id);
  user.flashcardProgress.needsRevision = (user.flashcardProgress.needsRevision || []).filter((id) => id !== card.id);
  if (rating === 'again' || (rating === 'hard' && nextSchedule.repetitionCount < 2)) {
    user.flashcardProgress.needsRevision.push(card.id);
  } else {
    user.flashcardProgress.known.push(card.id);
  }
  if (typeof user.markModified === 'function') {
    user.markModified('flashcardProgress');
  }

  // Update active session progress if attached and owned by user
  if (sessionId) {
    const sess = await dataService.getFlashcardSessionById(user._id, sessionId);
    if (sess) {
      const completedSet = new Set(sess.completedCardIds || []);
      completedSet.add(card.id);
      const nextCompleted = Array.from(completedSet);
      const nextSummary = {
        again: sess.ratingsSummary?.again || 0,
        hard: sess.ratingsSummary?.hard || 0,
        good: sess.ratingsSummary?.good || 0,
        easy: sess.ratingsSummary?.easy || 0,
      };
      nextSummary[rating] = (nextSummary[rating] || 0) + 1;
      const isDone = sess.cardIds?.length > 0 && nextCompleted.length >= sess.cardIds.length;
      await dataService.updateFlashcardSession(user._id, sessionId, {
        completedCardIds: nextCompleted,
        currentIndex: Math.min(nextCompleted.length, Math.max(0, (sess.cardIds?.length || 1) - 1)),
        ratingsSummary: nextSummary,
        status: isDone ? 'completed' : 'in_progress',
        completedAt: isDone ? new Date() : null,
      });
    }
  }

  return {
    idempotentReplay: false,
    review: serializeReviewRecord(savedReview),
    log: serializeLog(savedLog),
    card,
  };
}

/**
 * GET /api/flashcards/due
 */
export async function getDueFlashcards(req, res, next) {
  try {
    await ensurePublishedContentLoaded();
    const user = req.user;
    const {
      subject = 'all',
      topicId = 'all',
      mode = 'due',
      maxNew = '15',
      limit = '50',
    } = req.query;

    const progressMap = await dataService.getUserFlashcardReviewMap(user._id);
    const cards = getAllCanonicalFlashcards();
    const queue = buildReviewQueue({
      cards,
      progressMap,
      subject,
      topicId,
      mode,
      maxNew: Math.min(100, Math.max(0, Number(maxNew) || 15)),
      matchesSubjectFn: matchesFlashcardSubject,
    });

    const maxLimit = Math.min(250, Math.max(1, Number(limit) || 50));
    const sliced = queue.slice(0, maxLimit);
    const activeSession = await dataService.getActiveFlashcardSession(user._id);

    return res.status(200).json({
      success: true,
      totalDueInQueue: queue.length,
      dueCards: sliced,
      schedules: Object.fromEntries(
        Object.entries(progressMap).map(([k, v]) => [k, serializeReviewRecord(v)])
      ),
      activeSession: serializeSession(activeSession),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/flashcards/stats
 */
export async function getFlashcardStats(req, res, next) {
  try {
    await ensurePublishedContentLoaded();
    const user = req.user;
    const timeZone = req.query?.timeZone || 'UTC';
    const [progressMap, historyRes, activeSession] = await Promise.all([
      dataService.getUserFlashcardReviewMap(user._id),
      dataService.getFlashcardReviewHistory(user._id, { limit: 200, skip: 0 }),
      dataService.getActiveFlashcardSession(user._id),
    ]);

    const activeStreak = computeActiveStreak(user.streak, timeZone);
    const stats = computeRevisionDashboardStats({
      cards: getAllCanonicalFlashcards(),
      progressMap,
      reviewLogs: historyRes.logs,
      currentStreak: activeStreak.currentStreak,
    });

    return res.status(200).json({
      success: true,
      stats,
      schedules: Object.fromEntries(
        Object.entries(progressMap).map(([k, v]) => [k, serializeReviewRecord(v)])
      ),
      activeSession: serializeSession(activeSession),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/flashcards/subjects
 */
export async function getFlashcardSubjectPerformance(req, res, next) {
  try {
    await ensurePublishedContentLoaded();
    const user = req.user;
    const progressMap = await dataService.getUserFlashcardReviewMap(user._id);
    const stats = computeRevisionDashboardStats({
      cards: getAllCanonicalFlashcards(),
      progressMap,
      reviewLogs: [],
      currentStreak: user.streak?.currentStreak || 0,
    });

    return res.status(200).json({
      success: true,
      subjects: stats.subjectBreakdown,
      weakTopics: stats.weakTopics,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/flashcards/reviews
 */
export async function submitFlashcardReview(req, res, next) {
  try {
    await ensurePublishedContentLoaded();
    const user = req.user;
    const {
      flashcardId,
      rating,
      clientEventId = null,
      sessionId = null,
      timeZone = 'UTC',
    } = req.body;

    const result = await processAuthoritativeCardReview(user, {
      flashcardId,
      rating,
      clientEventId,
      sessionId,
    });

    if (result.errorStatus) {
      return res.status(result.errorStatus).json({ success: false, error: result.error });
    }

    if (result.idempotentReplay) {
      return res.status(200).json({
        success: true,
        idempotentReplay: true,
        review: result.review,
        log: result.log,
        streak: computeActiveStreak(user.streak, timeZone),
      });
    }

    const { streak } = await dataService.recordActivity(user, {
      activityType: 'flashcard_reviewed',
      contentId: flashcardId,
      subject: result.card.subject,
      metadata: {
        rating,
        intervalDays: result.review.intervalDays,
        easeFactor: result.review.easeFactor,
      },
      timeZone,
    });

    return res.status(201).json({
      success: true,
      idempotentReplay: false,
      review: result.review,
      log: result.log,
      flashcardProgress: user.flashcardProgress,
      streak,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/flashcards/sync
 * Idempotently replays queued local/offline SM-2 review events on login or reconnect.
 */
export async function syncFlashcardReviews(req, res, next) {
  try {
    await ensurePublishedContentLoaded();
    const user = req.user;
    const { events = [], timeZone = 'UTC' } = req.body;

    const sortedEvents = [...events].sort(
      (a, b) => new Date(a.reviewedAt || 0) - new Date(b.reviewedAt || 0)
    );

    let appliedCount = 0;
    let replayedCount = 0;
    const rejectedIds = [];

    for (const ev of sortedEvents) {
      const outcome = await processAuthoritativeCardReview(user, {
        flashcardId: ev.flashcardId,
        rating: ev.rating,
        clientEventId: ev.clientEventId,
        reviewedAt: ev.reviewedAt || null,
      });

      if (outcome.errorStatus) {
        rejectedIds.push(ev.flashcardId);
      } else if (outcome.idempotentReplay) {
        replayedCount += 1;
      } else {
        appliedCount += 1;
      }
    }

    if (appliedCount > 0) {
      await dataService.recordActivity(user, {
        activityType: 'flashcard_reviewed',
        contentId: `sync_${sortedEvents[sortedEvents.length - 1]?.flashcardId || 'batch'}`,
        subject: 'Spaced Repetition',
        metadata: { syncedEvents: appliedCount },
        timeZone,
      });
    } else {
      await user.save();
    }

    const [progressMap, historyRes] = await Promise.all([
      dataService.getUserFlashcardReviewMap(user._id),
      dataService.getFlashcardReviewHistory(user._id, { limit: 200, skip: 0 }),
    ]);

    const activeStreak = computeActiveStreak(user.streak, timeZone);
    const stats = computeRevisionDashboardStats({
      cards: getAllCanonicalFlashcards(),
      progressMap,
      reviewLogs: historyRes.logs,
      currentStreak: activeStreak.currentStreak,
    });

    return res.status(200).json({
      success: true,
      appliedCount,
      replayedCount,
      rejectedIds,
      stats,
      schedules: Object.fromEntries(
        Object.entries(progressMap).map(([k, v]) => [k, serializeReviewRecord(v)])
      ),
      streak: activeStreak,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/flashcards/history
 */
export async function getFlashcardHistory(req, res, next) {
  try {
    const user = req.user;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const subject = req.query.subject || null;

    const { logs, total } = await dataService.getFlashcardReviewHistory(user._id, {
      limit,
      skip: (page - 1) * limit,
      subject,
    });

    return res.status(200).json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      logs: logs.map(serializeLog),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/flashcards/sessions/active
 */
export async function getActiveSession(req, res, next) {
  try {
    const session = await dataService.getActiveFlashcardSession(req.user._id);
    return res.status(200).json({
      success: true,
      session: serializeSession(session),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/flashcards/sessions
 */
export async function startFlashcardSession(req, res, next) {
  try {
    const user = req.user;
    const {
      sessionId = `fcs_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      subject = 'all',
      topicId = 'all',
      mode = 'due',
      cardIds = [],
    } = req.body;

    // Validate every cardId against canonical bank
    const validCardIds = [];
    const seen = new Set();
    for (const id of cardIds) {
      if (!seen.has(id) && getCanonicalFlashcard(id)) {
        seen.add(id);
        validCardIds.push(id);
      }
    }

    if (validCardIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Session must contain at least one valid canonical flashcardId.',
      });
    }

    const existing = await dataService.getFlashcardSessionById(user._id, sessionId);
    if (existing) {
      return res.status(200).json({
        success: true,
        session: serializeSession(existing),
      });
    }

    const session = await dataService.createFlashcardSession({
      userId: user._id,
      sessionId,
      subject: String(subject || 'all'),
      topicId: String(topicId || 'all'),
      mode,
      cardIds: validCardIds,
      completedCardIds: [],
      currentIndex: 0,
      ratingsSummary: { again: 0, hard: 0, good: 0, easy: 0 },
      status: 'in_progress',
      startedAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      session: serializeSession(session),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/flashcards/sessions/:sessionId
 */
export async function updateFlashcardSessionState(req, res, next) {
  try {
    const user = req.user;
    const { sessionId } = req.params;
    const { status, currentIndex, completedCardIds } = req.body;

    const existing = await dataService.getFlashcardSessionById(user._id, sessionId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: 'Flashcard review session not found.',
      });
    }

    const updates = {};
    if (status) {
      updates.status = status;
      if (status === 'paused') updates.pausedAt = new Date();
      if (status === 'completed') updates.completedAt = new Date();
    }
    if (typeof currentIndex === 'number') {
      updates.currentIndex = Math.min(currentIndex, Math.max(0, (existing.cardIds?.length || 1) - 1));
    }
    if (Array.isArray(completedCardIds)) {
      const allowedSet = new Set(existing.cardIds || []);
      updates.completedCardIds = Array.from(new Set(completedCardIds.filter((id) => allowedSet.has(id))));
    }

    const updated = await dataService.updateFlashcardSession(user._id, sessionId, updates);
    return res.status(200).json({
      success: true,
      session: serializeSession(updated),
    });
  } catch (error) {
    next(error);
  }
}
