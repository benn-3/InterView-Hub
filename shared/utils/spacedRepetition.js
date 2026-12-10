/**
 * Pure Spaced-Repetition Engine (SM-2 Adapted for Interview Hub)
 * Shared between backend (authoritative scheduling) and frontend (offline/guest scheduling & previews).
 */

export const FLASHCARD_RATINGS = {
  again: { key: 'again', label: 'Again', quality: 1, hint: 'Forgot' },
  hard: { key: 'hard', label: 'Hard', quality: 3, hint: 'Struggled' },
  good: { key: 'good', label: 'Good', quality: 4, hint: 'Recalled' },
  easy: { key: 'easy', label: 'Easy', quality: 5, hint: 'Effortless' },
};

export const VALID_RATINGS = Object.keys(FLASHCARD_RATINGS);

export const DEFAULT_CARD_SCHEDULE = {
  easeFactor: 2.5,
  intervalDays: 0,
  repetitionCount: 0,
  reviewCount: 0,
  lapseCount: 0,
  nextReviewAt: null,
  lastReviewedAt: null,
  lastRating: null,
  status: 'new',
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function roundEaseFactor(val) {
  return Math.round(Math.max(1.3, Number(val) || 2.5) * 100) / 100;
}

export function getCalendarDayBounds(nowInput = new Date()) {
  const d = new Date(nowInput);
  const startOfToday = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
  return { startOfToday, endOfToday, now: d };
}

/**
 * Pure SM-2 schedule update for a single flashcard recall rating.
 * @param {object} currentState
 * @param {'again'|'hard'|'good'|'easy'} rating
 * @param {Date|string|number} nowInput
 */
export function calculateNextReview(currentState = {}, rating, nowInput = new Date()) {
  const ratingMeta = FLASHCARD_RATINGS[rating];
  if (!ratingMeta) {
    throw new Error(`Invalid flashcard recall rating: "${rating}". Expected one of: ${VALID_RATINGS.join(', ')}`);
  }

  const now = new Date(nowInput);
  const prevEase = Math.max(1.3, Number(currentState?.easeFactor) || 2.5);
  const prevInterval = Math.max(0, Number(currentState?.intervalDays) || 0);
  const prevReps = Math.max(0, Number(currentState?.repetitionCount) || 0);
  const prevReviews = Math.max(0, Number(currentState?.reviewCount) || 0);
  const prevLapses = Math.max(0, Number(currentState?.lapseCount) || 0);

  const q = ratingMeta.quality;
  // SM-2 ease factor update equation
  const rawEase = prevEase + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  const easeFactor = roundEaseFactor(rawEase);

  let repetitionCount;
  let intervalDays;
  let lapseCount = prevLapses;

  if (rating === 'again') {
    repetitionCount = 0;
    intervalDays = 1;
    lapseCount = prevLapses + 1;
  } else if (rating === 'hard') {
    repetitionCount = prevReps + 1;
    if (prevReps === 0) {
      intervalDays = 1;
    } else if (prevReps === 1) {
      intervalDays = 3;
    } else {
      intervalDays = Math.max(prevInterval + 1, Math.round(prevInterval * 1.2));
    }
  } else if (rating === 'good') {
    repetitionCount = prevReps + 1;
    if (prevReps === 0) {
      intervalDays = 1;
    } else if (prevReps === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.max(prevInterval + 1, Math.round(prevInterval * easeFactor));
    }
  } else {
    // easy
    repetitionCount = prevReps + 1;
    if (prevReps === 0) {
      intervalDays = 4;
    } else if (prevReps === 1) {
      intervalDays = 7;
    } else {
      intervalDays = Math.max(prevInterval + 2, Math.round(prevInterval * easeFactor * 1.3));
    }
  }

  // Clamp maximum interval at 365 days for practical interview prep cycles
  intervalDays = Math.min(365, Math.max(1, intervalDays));

  const nextReviewAt = new Date(now.getTime() + intervalDays * DAY_MS);

  let status = 'learning';
  if (rating === 'again') {
    status = 'relearning';
  } else if (repetitionCount >= 3 && intervalDays >= 14) {
    status = 'mastered';
  } else if (rating === 'easy' && repetitionCount >= 2 && intervalDays >= 7) {
    status = 'mastered';
  }

  return {
    easeFactor,
    intervalDays,
    repetitionCount,
    reviewCount: prevReviews + 1,
    lapseCount,
    lastReviewedAt: now.toISOString(),
    nextReviewAt: nextReviewAt.toISOString(),
    lastRating: rating,
    status,
  };
}

/**
 * Preview next intervals for all 4 rating choices without mutating state.
 */
export function previewNextIntervals(currentState = {}, nowInput = new Date()) {
  const previews = {};
  for (const rating of VALID_RATINGS) {
    const simulated = calculateNextReview(currentState, rating, nowInput);
    previews[rating] = simulated.intervalDays;
  }
  return previews;
}

/**
 * Formats an interval in days concisely (e.g. "1d", "6d", "3w", "2mo").
 */
export function formatIntervalLabel(days) {
  const d = Number(days) || 0;
  if (d <= 0) return 'Now';
  if (d === 1) return '1 day';
  if (d < 14) return `${d} days`;
  if (d < 60) return `${Math.round(d / 7)} wk${Math.round(d / 7) > 1 ? 's' : ''}`;
  return `${Math.round(d / 30)} mo`;
}

/**
 * Classifies a card's current scheduling bucket relative to `nowInput`.
 * Returns: 'new' | 'overdue' | 'due_today' | 'upcoming'
 */
export function classifyCardSchedule(state, nowInput = new Date()) {
  if (!state || !state.nextReviewAt || Number(state.reviewCount || 0) === 0) {
    return 'new';
  }

  const { startOfToday, endOfToday } = getCalendarDayBounds(nowInput);
  const dueDate = new Date(state.nextReviewAt);
  const lastRev = state.lastReviewedAt ? new Date(state.lastReviewedAt) : null;

  if (Number.isNaN(dueDate.getTime())) {
    return 'new';
  }

  // If reviewed earlier today and scheduled for a future day, it is upcoming
  if (lastRev && lastRev >= startOfToday && dueDate > endOfToday) {
    return 'upcoming';
  }

  if (dueDate < startOfToday) {
    return 'overdue';
  }

  if (dueDate <= endOfToday) {
    return 'due_today';
  }

  return 'upcoming';
}

export function isFrequentlyForgotten(state) {
  if (!state || Number(state.reviewCount || 0) === 0) return false;
  return (
    Number(state.lapseCount || 0) >= 2 ||
    state.status === 'relearning' ||
    (state.lastRating === 'again' && Number(state.reviewCount || 0) >= 1) ||
    Number(state.easeFactor || 2.5) < 2.0
  );
}

/**
 * Ordered review queue: Overdue (oldest first) -> Due Today -> New cards (capped by maxNew).
 */
export function buildReviewQueue({
  cards = [],
  progressMap = {},
  subject = 'all',
  topicId = 'all',
  mode = 'due', // 'due' (overdue+due+new), 'due_only' (no new), 'forgotten', 'all'
  maxNew = 15,
  shuffle = false,
  matchesSubjectFn = null,
  now = new Date(),
}) {
  const filtered = cards.filter((card) => {
    if (subject && subject !== 'all') {
      const matched = matchesSubjectFn
        ? matchesSubjectFn(card.subject, subject)
        : String(card.subject || '').toLowerCase() === String(subject).toLowerCase();
      if (!matched) return false;
    }
    if (topicId && topicId !== 'all' && card.relatedTopicId !== topicId) {
      return false;
    }
    return true;
  });

  const overdue = [];
  const dueToday = [];
  const newCards = [];
  const forgotten = [];
  const remaining = [];

  for (const card of filtered) {
    const state = progressMap[card.id] || null;
    const bucket = classifyCardSchedule(state, now);
    if (isFrequentlyForgotten(state)) {
      forgotten.push({ card, state, bucket });
    }
    if (bucket === 'overdue') overdue.push({ card, state, bucket });
    else if (bucket === 'due_today') dueToday.push({ card, state, bucket });
    else if (bucket === 'new') newCards.push({ card, state, bucket });
    else remaining.push({ card, state, bucket });
  }

  // Prioritize oldest overdue cards first
  overdue.sort((a, b) => new Date(a.state.nextReviewAt) - new Date(b.state.nextReviewAt));
  dueToday.sort((a, b) => new Date(a.state.nextReviewAt) - new Date(b.state.nextReviewAt));

  let selected = [];
  if (mode === 'due_only') {
    selected = [...overdue, ...dueToday];
  } else if (mode === 'forgotten') {
    selected = forgotten;
  } else if (mode === 'all') {
    selected = [...overdue, ...dueToday, ...newCards, ...remaining];
  } else {
    const newSlice = maxNew > 0 ? newCards.slice(0, maxNew) : newCards;
    selected = [...overdue, ...dueToday, ...newSlice];
  }

  if (shuffle && selected.length > 1) {
    for (let i = selected.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [selected[i], selected[j]] = [selected[j], selected[i]];
    }
  }

  return selected.map((item) => ({
    ...item.card,
    schedule: item.state || { ...DEFAULT_CARD_SCHEDULE },
    bucket: item.bucket,
  }));
}

/**
 * Calculates full revision dashboard statistics from canonical cards + user schedule map + history logs.
 */
export function computeRevisionDashboardStats({
  cards = [],
  progressMap = {},
  reviewLogs = [],
  currentStreak = 0,
  nowInput = new Date(),
}) {
  const { startOfToday, endOfToday, now } = getCalendarDayBounds(nowInput);
  const next7DaysEnd = new Date(endOfToday.getTime() + 7 * DAY_MS);

  let dueToday = 0;
  let overdue = 0;
  let newCards = 0;
  let upcoming = 0;
  let upcomingNext7Days = 0;
  let masteredCards = 0;
  let learningCards = 0;
  let relearningCards = 0;
  let reviewedTodayFromState = 0;
  let frequentlyForgottenCount = 0;

  const subjectMap = new Map();
  const topicWeaknessMap = new Map();

  for (const card of cards) {
    const state = progressMap[card.id] || null;
    const bucket = classifyCardSchedule(state, now);
    const subj = card.subject || 'General';

    if (!subjectMap.has(subj)) {
      subjectMap.set(subj, {
        subject: subj,
        totalCards: 0,
        reviewedCards: 0,
        masteredCards: 0,
        learningCards: 0,
        relearningCards: 0,
        newCards: 0,
        dueToday: 0,
        overdue: 0,
        dueTotal: 0,
        easeSum: 0,
        easeCount: 0,
        lapseSum: 0,
        avgEaseFactor: 2.5,
        masteryPercent: 0,
      });
    }
    const sEntry = subjectMap.get(subj);
    sEntry.totalCards += 1;

    if (bucket === 'overdue') {
      overdue += 1;
      sEntry.overdue += 1;
      sEntry.dueTotal += 1;
    } else if (bucket === 'due_today') {
      dueToday += 1;
      sEntry.dueToday += 1;
      sEntry.dueTotal += 1;
    } else if (bucket === 'new') {
      newCards += 1;
      sEntry.newCards += 1;
    } else {
      upcoming += 1;
      const dueAt = new Date(state.nextReviewAt);
      if (dueAt <= next7DaysEnd) {
        upcomingNext7Days += 1;
      }
    }

    if (state && Number(state.reviewCount || 0) > 0) {
      sEntry.reviewedCards += 1;
      sEntry.easeSum += Number(state.easeFactor) || 2.5;
      sEntry.easeCount += 1;
      sEntry.lapseSum += Number(state.lapseCount) || 0;

      if (state.lastReviewedAt) {
        const lastRevDate = new Date(state.lastReviewedAt);
        if (lastRevDate >= startOfToday && lastRevDate <= endOfToday) {
          reviewedTodayFromState += 1;
        }
      }

      if (state.status === 'mastered') {
        masteredCards += 1;
        sEntry.masteredCards += 1;
      } else if (state.status === 'relearning') {
        relearningCards += 1;
        sEntry.relearningCards += 1;
      } else {
        learningCards += 1;
        sEntry.learningCards += 1;
      }

      const forgotten = isFrequentlyForgotten(state);
      if (forgotten) {
        frequentlyForgottenCount += 1;
      }

      if (card.relatedTopicId && (forgotten || Number(state.easeFactor || 2.5) < 2.35)) {
        const tid = card.relatedTopicId;
        if (!topicWeaknessMap.has(tid)) {
          topicWeaknessMap.set(tid, {
            relatedTopicId: tid,
            subject: subj,
            weakCardCount: 0,
            totalLapses: 0,
            easeSum: 0,
          });
        }
        const tEntry = topicWeaknessMap.get(tid);
        tEntry.weakCardCount += 1;
        tEntry.totalLapses += Number(state.lapseCount || 0);
        tEntry.easeSum += Number(state.easeFactor || 2.5);
      }
    }
  }

  let reviewedTodayFromLogs = 0;
  if (Array.isArray(reviewLogs) && reviewLogs.length > 0) {
    for (const log of reviewLogs) {
      const reviewedDate = log.reviewedAt ? new Date(log.reviewedAt) : null;
      if (reviewedDate && reviewedDate >= startOfToday && reviewedDate <= endOfToday) {
        reviewedTodayFromLogs += 1;
      }
    }
  }

  const reviewedToday = Math.max(reviewedTodayFromState, reviewedTodayFromLogs);
  const totalCards = cards.length;
  const dueNowTotal = overdue + dueToday;
  const reviewedTotalCards = masteredCards + learningCards + relearningCards;
  const masteryPercent = totalCards > 0 ? Math.round((masteredCards / totalCards) * 100) : 0;

  const subjectBreakdown = Array.from(subjectMap.values()).map((s) => ({
    subject: s.subject,
    totalCards: s.totalCards,
    reviewedCards: s.reviewedCards,
    masteredCards: s.masteredCards,
    learningCards: s.learningCards,
    relearningCards: s.relearningCards,
    newCards: s.newCards,
    dueToday: s.dueToday,
    overdue: s.overdue,
    dueTotal: s.dueTotal,
    avgEaseFactor: s.easeCount > 0 ? roundEaseFactor(s.easeSum / s.easeCount) : 2.5,
    totalLapses: s.lapseSum,
    masteryPercent: s.totalCards > 0 ? Math.round((s.masteredCards / s.totalCards) * 100) : 0,
  }));

  const weakTopics = Array.from(topicWeaknessMap.values())
    .map((t) => ({
      relatedTopicId: t.relatedTopicId,
      subject: t.subject,
      weakCardCount: t.weakCardCount,
      totalLapses: t.totalLapses,
      avgEaseFactor: roundEaseFactor(t.easeSum / Math.max(1, t.weakCardCount)),
    }))
    .sort((a, b) => b.totalLapses - a.totalLapses || a.avgEaseFactor - b.avgEaseFactor)
    .slice(0, 10);

  return {
    totalCards,
    dueToday,
    overdue,
    dueNowTotal,
    newCards,
    upcoming,
    upcomingNext7Days,
    reviewedToday,
    reviewedTotalCards,
    masteredCards,
    learningCards,
    relearningCards,
    frequentlyForgottenCount,
    masteryPercent,
    currentStreak: Number(currentStreak) || 0,
    subjectBreakdown,
    weakTopics,
  };
}
