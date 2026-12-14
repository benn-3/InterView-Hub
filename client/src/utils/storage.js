// LocalStorage Utility Module - Centralized Storage Architecture with Cloud Sync
import { progressApi } from '../services/api.js';
import { calculateNextReview, DEFAULT_CARD_SCHEDULE } from '../../../shared/utils/spacedRepetition.js';

const STORAGE_KEYS = {
  THEME: 'interview_hub_theme',
  AUTH_OWNER_ID: 'interview_hub_auth_owner_id',
  COMPLETED_TOPICS: 'interview_hub_completed',
  BOOKMARKS: 'interview_hub_bookmarks',
  IMPORTANT_TOPICS: 'interview_hub_important',
  DIFFICULT_TOPICS: 'interview_hub_difficult',
  NOTES: 'interview_hub_notes',
  RECENT_TOPICS: 'interview_hub_recents',
  MCQ_PROGRESS: 'interview_hub_mcq_progress',
  CODING_PROGRESS: 'interview_hub_coding_progress',
  SQL_PROGRESS: 'interview_hub_sql_progress',
  FLASHCARD_PROGRESS: 'interview_hub_flashcard_progress',
  FLASHCARD_SRS: 'interview_hub_flashcard_srs',
  FLASHCARD_LOGS: 'interview_hub_flashcard_logs',
  PENDING_FLASHCARD_REVIEWS: 'interview_hub_pending_flashcard_reviews',
  ACTIVE_FLASHCARD_SESSION: 'interview_hub_active_flashcard_session',
  MOCK_PROGRESS: 'interview_hub_mock_progress',
  ACTIVE_INTERVIEW_SESSION: 'interview_hub_active_interview_session',
  LOCAL_INTERVIEW_SESSIONS: 'interview_hub_local_interview_sessions',
  DAILY_STUDY_PLAN: 'interview_hub_daily_plan',
  CAREER_TARGET: 'interview_hub_career_target',
  STUDY_STREAK: 'interview_hub_streak',
  DAILY_ACTIVITY: 'interview_hub_daily_activity',
  COMPANY_PREP: 'interview_hub_company_prep',
  PENDING_QUIZ_SUBMISSIONS: 'interview_hub_pending_quiz_submissions',
  CODING_DRAFTS: 'interview_hub_coding_drafts',
  ACTIVE_CODING_INTERVIEW: 'interview_hub_active_coding_interview'
};

const ACTIVE_ASSESSMENT_SESSION_KEY = 'interview_hub_active_assessment';

// Safe JSON parse helper
const getFromStorage = (key, fallback) => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch (e) {
    console.error(`Error reading ${key} from localStorage`, e);
    return fallback;
  }
};

// Safe JSON set helper
const setToStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    // Dispatch storage event for reactive tabs/components
    window.dispatchEvent(new Event('interview_storage_updated'));
  } catch (e) {
    console.error(`Error writing ${key} to localStorage`, e);
  }
};

// Theme Management
export const getTheme = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  } catch {
    return 'dark';
  }
};

export const setTheme = (theme) => {
  const normalized = theme === 'light' ? 'light' : 'dark';
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, normalized);
  } catch {
    // ignore storage errors
  }
  document.documentElement.setAttribute('data-theme', normalized);
  window.dispatchEvent(new Event('interview_storage_updated'));
};

// Completed Topics
export const getCompletedTopics = () => {
  return getFromStorage(STORAGE_KEYS.COMPLETED_TOPICS, []);
};

export const setCompletedTopic = (topicId, completed = true) => {
  const current = getCompletedTopics();
  let updated;
  if (completed) {
    if (!current.includes(topicId)) {
      updated = [...current, topicId];
      recordActivity('topic_completed');
      progressApi.completeLesson(topicId).catch(() => {});
    } else {
      updated = current;
    }
  } else {
    updated = current.filter(id => id !== topicId);
    progressApi.uncompleteLesson(topicId).catch(() => {});
  }
  setToStorage(STORAGE_KEYS.COMPLETED_TOPICS, updated);
  return updated;
};

export const toggleCompletedTopic = (topicId) => {
  const current = getCompletedTopics();
  const exists = current.includes(topicId);
  return setCompletedTopic(topicId, !exists);
};

// Bookmarks
export const getBookmarks = () => {
  return getFromStorage(STORAGE_KEYS.BOOKMARKS, []);
};

export const setBookmark = (topicId, bookmarked = true, type = 'lesson') => {
  const current = getBookmarks();
  let updated;
  if (bookmarked) {
    updated = current.includes(topicId) ? current : [...current, topicId];
    progressApi.addBookmark(topicId, type).catch(() => {});
  } else {
    updated = current.filter(id => id !== topicId);
    progressApi.removeBookmark(topicId).catch(() => {});
  }
  setToStorage(STORAGE_KEYS.BOOKMARKS, updated);
  return updated;
};

export const toggleBookmark = (topicId, type = 'lesson') => {
  const current = getBookmarks();
  const exists = current.includes(topicId);
  return setBookmark(topicId, !exists, type);
};

// Important Topics
export const getImportantTopics = () => {
  return getFromStorage(STORAGE_KEYS.IMPORTANT_TOPICS, []);
};

export const setImportantTopic = (topicId, important = true) => {
  const current = getImportantTopics();
  let updated;
  if (important) {
    updated = current.includes(topicId) ? current : [...current, topicId];
  } else {
    updated = current.filter(id => id !== topicId);
  }
  setToStorage(STORAGE_KEYS.IMPORTANT_TOPICS, updated);
  return updated;
};

export const toggleImportantTopic = (topicId) => {
  const current = getImportantTopics();
  const exists = current.includes(topicId);
  return setImportantTopic(topicId, !exists);
};

// Difficult Topics (Needs Revision)
export const getDifficultTopics = () => {
  return getFromStorage(STORAGE_KEYS.DIFFICULT_TOPICS, []);
};

export const setDifficultTopic = (topicId, difficult = true) => {
  const current = getDifficultTopics();
  let updated;
  if (difficult) {
    updated = current.includes(topicId) ? current : [...current, topicId];
  } else {
    updated = current.filter(id => id !== topicId);
  }
  setToStorage(STORAGE_KEYS.DIFFICULT_TOPICS, updated);
  return updated;
};

export const toggleDifficultTopic = (topicId) => {
  const current = getDifficultTopics();
  const exists = current.includes(topicId);
  return setDifficultTopic(topicId, !exists);
};

// Topic Personal Notes
export const getNotes = () => {
  return getFromStorage(STORAGE_KEYS.NOTES, {});
};

export const getNoteForTopic = (topicId) => {
  const notes = getNotes();
  return notes[topicId] || '';
};

export const setNote = (topicId, noteText) => {
  const notes = getNotes();
  if (!noteText || noteText.trim() === '') {
    delete notes[topicId];
  } else {
    notes[topicId] = noteText;
  }
  setToStorage(STORAGE_KEYS.NOTES, { ...notes });
  return notes;
};

// Recent Topics (Last Opened & History)
export const getRecentTopics = () => {
  return getFromStorage(STORAGE_KEYS.RECENT_TOPICS, []);
};

export const saveRecentTopic = (topic) => {
  if (!topic || !topic.id) return;
  const current = getRecentTopics();
  const filtered = current.filter(item => item.id !== topic.id);
  const entry = {
    id: topic.id,
    title: topic.title,
    subject: topic.subject,
    slug: topic.slug,
    path: topic.path,
    category: topic.category || topic.subject,
    timestamp: Date.now()
  };
  const updated = [entry, ...filtered].slice(0, 8); // Keep last 8
  setToStorage(STORAGE_KEYS.RECENT_TOPICS, updated);
  // Note: Opening a topic is passive browsing and not a qualifying study activity
  return updated;
};

export const getLastStudiedTopic = () => {
  const recents = getRecentTopics();
  return recents.length > 0 ? recents[0] : null;
};

// Qualifying study activity types
const QUALIFYING_ACTIVITIES = [
  'topic_completed',
  'mcq_solved',
  'coding_solved',
  'sql_solved',
  'flashcard_reviewed',
];

// Streak & Daily Activity Recording
export const recordActivity = (actionType = 'general', contentId = '', metadata = {}) => {
  try {
    if (!QUALIFYING_ACTIVITIES.includes(actionType)) {
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const daily = getFromStorage(STORAGE_KEYS.DAILY_ACTIVITY, {});

    if (!daily[today]) {
      daily[today] = { topics: 0, mcqs: 0, coding: 0, sql: 0, flashcards: 0, actions: 0 };
    }

    daily[today].actions += 1;
    if (actionType === 'topic_completed') {
      daily[today].topics += 1;
    } else if (actionType === 'mcq_solved') {
      daily[today].mcqs += 1;
    } else if (actionType === 'coding_solved') {
      daily[today].coding += 1;
    } else if (actionType === 'sql_solved') {
      daily[today].sql += 1;
    } else if (actionType === 'flashcard_reviewed') {
      daily[today].flashcards = (daily[today].flashcards || 0) + 1;
    }

    setToStorage(STORAGE_KEYS.DAILY_ACTIVITY, daily);
    updateStreak(today);

    // Also attempt cloud sync if authenticated session exists
    if (contentId) {
      progressApi.recordActivity({
        activityType: actionType === 'topic_completed' ? 'lesson_completed' : actionType,
        contentId,
        metadata,
      }).catch(() => {});
    }

    window.dispatchEvent(new Event('interview_storage_updated'));
  } catch (e) {
    console.error('Streak recording error:', e);
  }
};

const updateStreak = (today) => {
  const streakData = getFromStorage(STORAGE_KEYS.STUDY_STREAK, {
    currentStreak: 0,
    longestStreak: 0,
    lastDate: null,
  });

  if (streakData.lastDate === today) {
    // Already tracked for today: avoid duplicate increments
    return streakData;
  }

  let currentStreak = streakData.currentStreak || 0;
  if (!streakData.lastDate) {
    currentStreak = 1;
  } else {
    const last = new Date(streakData.lastDate + 'T00:00:00');
    const current = new Date(today + 'T00:00:00');
    const diffDays = Math.round((current - last) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      currentStreak += 1;
    } else if (diffDays > 1) {
      currentStreak = 1;
    }
  }

  const longestStreak = Math.max(streakData.longestStreak || 0, currentStreak);
  const updatedStreak = {
    currentStreak,
    longestStreak,
    lastDate: today,
  };
  setToStorage(STORAGE_KEYS.STUDY_STREAK, updatedStreak);
  return updatedStreak;
};

export const getStreakData = () => {
  const today = new Date().toISOString().split('T')[0];
  const streak = getFromStorage(STORAGE_KEYS.STUDY_STREAK, {
    currentStreak: 0,
    longestStreak: 0,
    lastDate: null,
  });

  if (!streak.lastDate || streak.currentStreak === 0) {
    return {
      currentStreak: 0,
      longestStreak: streak.longestStreak || 0,
      lastDate: null,
      isActiveToday: false,
    };
  }

  const last = new Date(streak.lastDate + 'T00:00:00');
  const current = new Date(today + 'T00:00:00');
  const diffDays = Math.round((current - last) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return {
      currentStreak: streak.currentStreak,
      longestStreak: Math.max(streak.longestStreak || 0, streak.currentStreak),
      lastDate: streak.lastDate,
      isActiveToday: true,
    };
  }

  if (diffDays === 1) {
    // Active yesterday: streak preserved waiting for today
    return {
      currentStreak: streak.currentStreak,
      longestStreak: Math.max(streak.longestStreak || 0, streak.currentStreak),
      lastDate: streak.lastDate,
      isActiveToday: false,
    };
  }

  // Missed a calendar day: reset active streak to 0, preserve longest streak
  return {
    currentStreak: 0,
    longestStreak: streak.longestStreak || 0,
    lastDate: streak.lastDate,
    isActiveToday: false,
  };
};

export const getTodayGoals = (preferences = null) => {
  const today = new Date().toISOString().split('T')[0];
  const daily = getFromStorage(STORAGE_KEYS.DAILY_ACTIVITY, {});
  const todayData = daily[today] || { topics: 0, mcqs: 0, coding: 0, sql: 0, actions: 0 };
  
  const targetTopics = Number(preferences?.dailyGoalTopics) || 5;
  const targetQuestions = Number(preferences?.dailyGoalQuestions) || 8;
  const targetMCQs = 10;
  
  return {
    topicsStudied: todayData.topics || 0,
    targetTopics,
    questionsSolved: (todayData.coding || 0) + (todayData.sql || 0),
    targetQuestions,
    mcqsCompleted: todayData.mcqs || 0,
    targetMCQs,
    overallPercent: Math.min(100, Math.round(((todayData.topics || 0) / targetTopics) * 100))
  };
};

// MCQ Practice Progress
export const getMCQProgress = () => {
  return getFromStorage(STORAGE_KEYS.MCQ_PROGRESS, {
    attempted: {},
    score: 0,
    correctCount: 0,
    incorrectCount: 0
  });
};

export const saveMCQAttempt = (questionId, selectedOption, isCorrect) => {
  const progress = getMCQProgress();
  const previouslyAnswered = !!progress.attempted[questionId];
  
  progress.attempted[questionId] = {
    selected: selectedOption,
    isCorrect,
    timestamp: Date.now()
  };

  if (!previouslyAnswered) {
    if (isCorrect) progress.correctCount += 1;
    else progress.incorrectCount += 1;
    recordActivity('mcq_solved');
  }

  setToStorage(STORAGE_KEYS.MCQ_PROGRESS, progress);
  return progress;
};

/**
 * Batch-records MCQ assessment selections into localStorage without double-counting
 * previously attempted questions and triggers a single storage update event.
 */
export const recordAssessmentLocalProgress = (reviewItems = []) => {
  const progress = getMCQProgress();
  let newlyAnswered = 0;

  for (const item of reviewItems) {
    if (item.isUnanswered || item.selectedOriginalIndex === null) continue;
    const previouslyAnswered = !!progress.attempted[item.questionId];

    progress.attempted[item.questionId] = {
      selected: item.selectedOriginalIndex,
      isCorrect: Boolean(item.isCorrect),
      timestamp: Date.now(),
    };

    if (!previouslyAnswered) {
      if (item.isCorrect) progress.correctCount += 1;
      else progress.incorrectCount += 1;
      newlyAnswered += 1;
    }
  }

  if (newlyAnswered > 0) {
    recordActivity('mcq_solved');
  }
  setToStorage(STORAGE_KEYS.MCQ_PROGRESS, progress);
  return progress;
};

// Active Assessment Session Recovery (tab-scoped via sessionStorage)
export const getActiveAssessmentSession = () => {
  try {
    const raw = sessionStorage.getItem(ACTIVE_ASSESSMENT_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const saveActiveAssessmentSession = (state) => {
  try {
    sessionStorage.setItem(ACTIVE_ASSESSMENT_SESSION_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Unable to persist active assessment session:', e);
  }
};

export const clearActiveAssessmentSession = () => {
  try {
    sessionStorage.removeItem(ACTIVE_ASSESSMENT_SESSION_KEY);
  } catch {
    // ignore
  }
};

// Offline Pending Quiz Submissions Queue (idempotent recovery via submissionId)
export const getPendingQuizSubmissions = () => {
  return getFromStorage(STORAGE_KEYS.PENDING_QUIZ_SUBMISSIONS, []);
};

export const enqueuePendingQuizSubmission = (payload) => {
  if (!payload?.submissionId) return [];
  const current = getPendingQuizSubmissions();
  if (current.some((item) => item.submissionId === payload.submissionId)) {
    return current;
  }
  const updated = [...current, payload];
  setToStorage(STORAGE_KEYS.PENDING_QUIZ_SUBMISSIONS, updated);
  return updated;
};

export const removePendingQuizSubmission = (submissionId) => {
  const current = getPendingQuizSubmissions();
  const updated = current.filter((item) => item.submissionId !== submissionId);
  setToStorage(STORAGE_KEYS.PENDING_QUIZ_SUBMISSIONS, updated);
  return updated;
};

// Coding Practice Progress
export const getCodingProgress = () => {
  return getFromStorage(STORAGE_KEYS.CODING_PROGRESS, {
    solved: [],
    forReview: [],
    notes: {}
  });
};

export const setCodingStatus = (problemId, status, note = null) => {
  const progress = getCodingProgress();
  if (status === 'solved') {
    if (!progress.solved.includes(problemId)) {
      progress.solved.push(problemId);
      recordActivity('coding_solved', problemId);
    }
    progress.forReview = progress.forReview.filter(id => id !== problemId);
  } else if (status === 'review') {
    if (!progress.forReview.includes(problemId)) {
      progress.forReview.push(problemId);
    }
  } else if (status === 'unsolved') {
    progress.solved = progress.solved.filter(id => id !== problemId);
    progress.forReview = progress.forReview.filter(id => id !== problemId);
  }

  if (note !== null) {
    progress.notes[problemId] = note;
  }

  setToStorage(STORAGE_KEYS.CODING_PROGRESS, progress);
  progressApi.updateCodingStatus(problemId, status, note).catch(() => {});
  return progress;
};

// SQL Practice Progress
export const getSQLProgress = () => {
  return getFromStorage(STORAGE_KEYS.SQL_PROGRESS, {
    solved: [],
    savedQueries: {}
  });
};

export const setSQLSolved = (problemId, query = '') => {
  const progress = getSQLProgress();
  if (!progress.solved.includes(problemId)) {
    progress.solved.push(problemId);
    recordActivity('sql_solved', problemId);
  }
  if (query) {
    progress.savedQueries[problemId] = query;
  }
  setToStorage(STORAGE_KEYS.SQL_PROGRESS, progress);
  progressApi.markSqlSolved(problemId, query).catch(() => {});
  return progress;
};

// Flashcards Progress
export const getFlashcardProgress = () => {
  return getFromStorage(STORAGE_KEYS.FLASHCARD_PROGRESS, {
    known: [],
    needsRevision: []
  });
};

export const setFlashcardStatus = (cardId, status) => {
  const progress = getFlashcardProgress();
  if (status === 'known') {
    if (!progress.known.includes(cardId)) progress.known.push(cardId);
    progress.needsRevision = progress.needsRevision.filter(id => id !== cardId);
  } else if (status === 'revision') {
    if (!progress.needsRevision.includes(cardId)) progress.needsRevision.push(cardId);
    progress.known = progress.known.filter(id => id !== cardId);
  }
  setToStorage(STORAGE_KEYS.FLASHCARD_PROGRESS, progress);
  progressApi.updateFlashcard(cardId, status).catch(() => {});
  return progress;
};

// Spaced-Repetition Flashcards & Offline Sync Helpers
export const generateFlashcardEventId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `fcev_${crypto.randomUUID()}`;
  }
  return `fcev_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

export const getFlashcardSrsMap = () => {
  return getFromStorage(STORAGE_KEYS.FLASHCARD_SRS, {});
};

export const getFlashcardLocalLogs = () => {
  return getFromStorage(STORAGE_KEYS.FLASHCARD_LOGS, []);
};

export const getPendingFlashcardReviews = () => {
  return getFromStorage(STORAGE_KEYS.PENDING_FLASHCARD_REVIEWS, []);
};

export const enqueuePendingFlashcardReview = (event) => {
  if (!event?.clientEventId || !event?.flashcardId) return [];
  const current = getPendingFlashcardReviews();
  if (current.some((e) => e.clientEventId === event.clientEventId)) {
    return current;
  }
  const updated = [...current, event];
  setToStorage(STORAGE_KEYS.PENDING_FLASHCARD_REVIEWS, updated);
  return updated;
};

export const removePendingFlashcardReviews = (eventIds = []) => {
  const removeSet = new Set(eventIds);
  const current = getPendingFlashcardReviews();
  const updated = current.filter((e) => !removeSet.has(e.clientEventId));
  setToStorage(STORAGE_KEYS.PENDING_FLASHCARD_REVIEWS, updated);
  return updated;
};

/**
 * Records a spaced-repetition card review locally (computing SM-2 if offline/guest or
 * storing authoritative serverReview when online). Keeps legacy known/needsRevision & streak synced.
 */
export const recordLocalFlashcardReview = (
  card,
  rating,
  {
    queueForCloud = true,
    serverReview = null,
    clientEventId = null,
    reviewedAt = new Date().toISOString(),
  } = {}
) => {
  const cardId = typeof card === 'string' ? card : card?.id;
  if (!cardId) return null;

  const srsMap = getFlashcardSrsMap();
  const prevState = srsMap[cardId] || DEFAULT_CARD_SCHEDULE;
  const computed = serverReview || calculateNextReview(prevState, rating, reviewedAt);
  const syncStatus = serverReview ? 'verified' : queueForCloud ? 'pending' : 'local';
  const evId = clientEventId || generateFlashcardEventId();

  srsMap[cardId] = {
    easeFactor: computed.easeFactor,
    intervalDays: computed.intervalDays,
    repetitionCount: computed.repetitionCount,
    lapseCount: computed.lapseCount || 0,
    reviewCount: computed.reviewCount,
    nextReviewAt: computed.nextReviewAt,
    lastReviewedAt: computed.lastReviewedAt,
    lastRating: computed.lastRating || rating,
    status: computed.status,
    syncStatus,
    lastEventId: evId,
  };
  setToStorage(STORAGE_KEYS.FLASHCARD_SRS, srsMap);

  const logs = getFlashcardLocalLogs();
  const newLog = {
    id: evId,
    flashcardId: cardId,
    subject: card?.subject || 'General',
    relatedTopicId: card?.relatedTopicId || null,
    rating,
    previousIntervalDays: prevState?.intervalDays || 0,
    newIntervalDays: computed.intervalDays,
    previousEaseFactor: prevState?.easeFactor || 2.5,
    newEaseFactor: computed.easeFactor,
    nextReviewAt: computed.nextReviewAt,
    reviewedAt: computed.lastReviewedAt || reviewedAt,
    syncStatus,
  };
  setToStorage(STORAGE_KEYS.FLASHCARD_LOGS, [newLog, ...logs].slice(0, 300));

  // Keep legacy known / needsRevision buckets aligned
  const legacy = getFlashcardProgress();
  legacy.known = (legacy.known || []).filter((id) => id !== cardId);
  legacy.needsRevision = (legacy.needsRevision || []).filter((id) => id !== cardId);
  if (rating === 'again' || (rating === 'hard' && computed.repetitionCount < 2)) {
    legacy.needsRevision.push(cardId);
  } else {
    legacy.known.push(cardId);
  }
  setToStorage(STORAGE_KEYS.FLASHCARD_PROGRESS, legacy);

  // Track daily flashcard count & study streak (cloud call skipped if offline/server already recorded)
  recordActivity('flashcard_reviewed', serverReview ? null : cardId, { rating });

  if (!serverReview && queueForCloud) {
    enqueuePendingFlashcardReview({
      clientEventId: evId,
      flashcardId: cardId,
      rating,
      reviewedAt: computed.lastReviewedAt || reviewedAt,
    });
  }

  return srsMap[cardId];
};

/**
 * Merges authoritative server SM-2 schedules into localStorage while preserving
 * any not-yet-synced offline pending cards.
 */
export const applyServerFlashcardSchedules = (serverSchedules = {}) => {
  if (!serverSchedules || typeof serverSchedules !== 'object') return getFlashcardSrsMap();
  const currentSrs = getFlashcardSrsMap();
  const pendingCardIds = new Set(getPendingFlashcardReviews().map((e) => e.flashcardId));
  const merged = { ...currentSrs };

  for (const [cardId, srv] of Object.entries(serverSchedules)) {
    if (!srv) continue;
    if (pendingCardIds.has(cardId) && currentSrs[cardId]?.syncStatus === 'pending') {
      continue;
    }
    merged[cardId] = {
      easeFactor: srv.easeFactor,
      intervalDays: srv.intervalDays,
      repetitionCount: srv.repetitionCount,
      lapseCount: srv.lapseCount || 0,
      reviewCount: srv.reviewCount,
      nextReviewAt: srv.nextReviewAt,
      lastReviewedAt: srv.lastReviewedAt,
      lastRating: srv.lastRating,
      status: srv.status,
      syncStatus: 'verified',
    };
  }

  setToStorage(STORAGE_KEYS.FLASHCARD_SRS, merged);

  // Sync legacy known/needsRevision summary
  const legacy = getFlashcardProgress();
  const knownSet = new Set(legacy.known || []);
  const revSet = new Set(legacy.needsRevision || []);
  for (const [cardId, st] of Object.entries(merged)) {
    if (st.lastRating === 'again' || (st.lastRating === 'hard' && Number(st.repetitionCount) < 2)) {
      knownSet.delete(cardId);
      revSet.add(cardId);
    } else if (Number(st.reviewCount) > 0) {
      revSet.delete(cardId);
      knownSet.add(cardId);
    }
  }
  setToStorage(STORAGE_KEYS.FLASHCARD_PROGRESS, {
    known: Array.from(knownSet),
    needsRevision: Array.from(revSet),
  });

  return merged;
};

export const getActiveFlashcardSession = () => {
  return getFromStorage(STORAGE_KEYS.ACTIVE_FLASHCARD_SESSION, null);
};

export const saveActiveFlashcardSession = (sessionState) => {
  setToStorage(STORAGE_KEYS.ACTIVE_FLASHCARD_SESSION, sessionState);
};

export const clearActiveFlashcardSession = () => {
  try {
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_FLASHCARD_SESSION);
    window.dispatchEvent(new Event('interview_storage_updated'));
  } catch {
    // ignore
  }
};

// Mock Interview Progress
export const getMockInterviewProgress = () => {
  return getFromStorage(STORAGE_KEYS.MOCK_PROGRESS, {
    completedSessions: 0,
    answers: {}
  });
};

export const saveMockResult = (sessionId, scores, category = 'all') => {
  const progress = getMockInterviewProgress();
  progress.completedSessions = (progress.completedSessions || 0) + 1;
  progress.answers = progress.answers || {};
  progress.answers[sessionId] = { scores, category, timestamp: Date.now() };
  const allAvgs = Object.values(progress.answers).map((a) => {
    const arr = Array.isArray(a?.scores) ? a.scores.map(Number).filter(Number.isFinite) : [];
    return arr.length > 0 ? arr.reduce((x, y) => x + y, 0) / arr.length : 0;
  });
  progress.averageScore =
    allAvgs.length > 0
      ? Math.round((allAvgs.reduce((x, y) => x + y, 0) / allAvgs.length) * 10) / 10
      : 0;
  setToStorage(STORAGE_KEYS.MOCK_PROGRESS, progress);
  recordActivity('mock_interview', sessionId, { category, averageScore: progress.averageScore });
  progressApi.saveMockResult({ sessionId, category, scores }).catch(() => {});
  return progress;
};

// Phase 6: Local / Offline AI Mock Interview Session Recovery & History
export const getActiveInterviewSession = () => {
  return getFromStorage(STORAGE_KEYS.ACTIVE_INTERVIEW_SESSION, null);
};

export const saveActiveInterviewSession = (sessionState) => {
  setToStorage(STORAGE_KEYS.ACTIVE_INTERVIEW_SESSION, sessionState);
};

export const clearActiveInterviewSession = () => {
  try {
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_INTERVIEW_SESSION);
    window.dispatchEvent(new Event('interview_storage_updated'));
  } catch {
    // ignore
  }
};

export const getLocalInterviewHistory = () => {
  return getFromStorage(STORAGE_KEYS.LOCAL_INTERVIEW_SESSIONS, []);
};

export const saveLocalInterviewSessionRecord = (sessionRecord) => {
  if (!sessionRecord?.sessionId) return [];
  const current = getLocalInterviewHistory().filter(
    (s) => s.sessionId !== sessionRecord.sessionId
  );
  const updated = [sessionRecord, ...current].slice(0, 30);
  setToStorage(STORAGE_KEYS.LOCAL_INTERVIEW_SESSIONS, updated);
  return updated;
};

// Phase 7: Local Coding Drafts & Active Timed Coding Interview
export const getCodingDraft = (problemId, language) => {
  const all = getFromStorage(STORAGE_KEYS.CODING_DRAFTS, {});
  return all?.[problemId]?.[language] ?? null;
};

export const saveCodingDraft = (problemId, language, code) => {
  if (!problemId || !language) return;
  const all = getFromStorage(STORAGE_KEYS.CODING_DRAFTS, {});
  const next = {
    ...all,
    [problemId]: {
      ...(all[problemId] || {}),
      [language]: code,
    },
  };
  setToStorage(STORAGE_KEYS.CODING_DRAFTS, next);
};

export const getActiveCodingInterview = () => {
  return getFromStorage(STORAGE_KEYS.ACTIVE_CODING_INTERVIEW, null);
};

export const saveActiveCodingInterview = (session) => {
  setToStorage(STORAGE_KEYS.ACTIVE_CODING_INTERVIEW, session);
};

export const clearActiveCodingInterview = () => {
  try {
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_CODING_INTERVIEW);
    window.dispatchEvent(new Event('interview_storage_updated'));
  } catch {
    // ignore
  }
};

// Local Offline Daily Study Plan & Career Target Helpers
export const getLocalDailyPlan = () => {
  return getFromStorage(STORAGE_KEYS.DAILY_STUDY_PLAN, null);
};

export const saveLocalDailyPlan = (plan) => {
  setToStorage(STORAGE_KEYS.DAILY_STUDY_PLAN, plan);
};

export const getLocalCareerTarget = () => {
  return getFromStorage(STORAGE_KEYS.CAREER_TARGET, { roleId: 'swe', companyId: null });
};

export const saveLocalCareerTarget = (target) => {
  setToStorage(STORAGE_KEYS.CAREER_TARGET, target);
};

// Settings Actions
export const clearBookmarks = () => {
  setToStorage(STORAGE_KEYS.BOOKMARKS, []);
  progressApi.clearBookmarks().catch(() => {});
};

export const clearNotes = () => {
  setToStorage(STORAGE_KEYS.NOTES, {});
};

export const resetProgress = () => {
  setToStorage(STORAGE_KEYS.COMPLETED_TOPICS, []);
  setToStorage(STORAGE_KEYS.MCQ_PROGRESS, { attempted: {}, score: 0, correctCount: 0, incorrectCount: 0 });
  setToStorage(STORAGE_KEYS.CODING_PROGRESS, { solved: [], forReview: [], notes: {} });
  setToStorage(STORAGE_KEYS.SQL_PROGRESS, { solved: [], savedQueries: {} });
  setToStorage(STORAGE_KEYS.FLASHCARD_PROGRESS, { known: [], needsRevision: [] });
  setToStorage(STORAGE_KEYS.FLASHCARD_SRS, {});
  setToStorage(STORAGE_KEYS.FLASHCARD_LOGS, []);
  setToStorage(STORAGE_KEYS.PENDING_FLASHCARD_REVIEWS, []);
  clearActiveFlashcardSession();
  setToStorage(STORAGE_KEYS.MOCK_PROGRESS, { completedSessions: 0, answers: {} });
  clearActiveInterviewSession();
  setToStorage(STORAGE_KEYS.LOCAL_INTERVIEW_SESSIONS, []);
  setToStorage(STORAGE_KEYS.CODING_DRAFTS, {});
  clearActiveCodingInterview();
  setToStorage(STORAGE_KEYS.COMPANY_PREP, {});
  progressApi.resetProgress().catch(() => {});
};

/**
 * Hydrate local browser storage from authenticated cloud MongoDB progress.
 * Merges cloud and local records without losing local progress.
 */
export const hydrateLocalFromCloud = (cloudProgress) => {
  if (!cloudProgress || typeof cloudProgress !== 'object') return;

  try {
    if (Array.isArray(cloudProgress.completedLessonIds)) {
      const mergedCompleted = Array.from(
        new Set([...getCompletedTopics(), ...cloudProgress.completedLessonIds])
      );
      localStorage.setItem(STORAGE_KEYS.COMPLETED_TOPICS, JSON.stringify(mergedCompleted));
    }

    const cloudBookmarks = [
      ...(Array.isArray(cloudProgress.bookmarkedLessonIds) ? cloudProgress.bookmarkedLessonIds : []),
      ...(Array.isArray(cloudProgress.bookmarkedQuestionIds) ? cloudProgress.bookmarkedQuestionIds : []),
    ];
    if (cloudBookmarks.length > 0) {
      const mergedBookmarks = Array.from(new Set([...getBookmarks(), ...cloudBookmarks]));
      localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(mergedBookmarks));
    }

    if (cloudProgress.flashcardProgress) {
      const localFc = getFlashcardProgress();
      const mergedKnown = Array.from(
        new Set([...(localFc.known || []), ...(cloudProgress.flashcardProgress.known || [])])
      );
      const mergedRevision = Array.from(
        new Set([
          ...(localFc.needsRevision || []),
          ...(cloudProgress.flashcardProgress.needsRevision || []),
        ])
      ).filter((id) => !mergedKnown.includes(id));

      localStorage.setItem(
        STORAGE_KEYS.FLASHCARD_PROGRESS,
        JSON.stringify({ known: mergedKnown, needsRevision: mergedRevision })
      );
    }

    if (cloudProgress.codingProgress) {
      const localCoding = getCodingProgress();
      const mergedSolved = Array.from(
        new Set([...(localCoding.solved || []), ...(cloudProgress.codingProgress.solved || [])])
      );
      const mergedReview = Array.from(
        new Set([...(localCoding.forReview || []), ...(cloudProgress.codingProgress.forReview || [])])
      ).filter((id) => !mergedSolved.includes(id));
      const mergedNotes = {
        ...(cloudProgress.codingProgress.notes || {}),
        ...(localCoding.notes || {}),
      };
      localStorage.setItem(
        STORAGE_KEYS.CODING_PROGRESS,
        JSON.stringify({ solved: mergedSolved, forReview: mergedReview, notes: mergedNotes })
      );
    }

    if (cloudProgress.sqlProgress) {
      const localSql = getSQLProgress();
      const mergedSqlSolved = Array.from(
        new Set([...(localSql.solved || []), ...(cloudProgress.sqlProgress.solved || [])])
      );
      const mergedQueries = {
        ...(cloudProgress.sqlProgress.savedQueries || {}),
        ...(localSql.savedQueries || {}),
      };
      localStorage.setItem(
        STORAGE_KEYS.SQL_PROGRESS,
        JSON.stringify({ solved: mergedSqlSolved, savedQueries: mergedQueries })
      );
    }

    if (cloudProgress.preferences?.theme) {
      localStorage.setItem(STORAGE_KEYS.THEME, cloudProgress.preferences.theme);
      document.documentElement.setAttribute('data-theme', cloudProgress.preferences.theme);
    }

    if (cloudProgress.mockProgress && Number(cloudProgress.mockProgress.completedSessions) > 0) {
      const localMock = getMockInterviewProgress();
      const cloudSessions = Array.isArray(cloudProgress.mockProgress.sessions)
        ? cloudProgress.mockProgress.sessions
        : [];
      const mergedAnswers = { ...(localMock.answers || {}) };
      for (const s of cloudSessions) {
        if (s?.sessionId && !mergedAnswers[s.sessionId]) {
          mergedAnswers[s.sessionId] = {
            scores: [Number(s.averageScore) || 5],
            category: s.category || 'all',
            timestamp: s.completedAt ? new Date(s.completedAt).getTime() : Date.now(),
          };
        }
      }
      localStorage.setItem(
        STORAGE_KEYS.MOCK_PROGRESS,
        JSON.stringify({
          completedSessions: Math.max(
            Number(localMock.completedSessions) || 0,
            Number(cloudProgress.mockProgress.completedSessions) || 0
          ),
          averageScore:
            Number(cloudProgress.mockProgress.averageScore) || Number(localMock.averageScore) || 0,
          answers: mergedAnswers,
        })
      );
    }

    if (cloudProgress.learningProfile?.targetRoleId) {
      localStorage.setItem(
        STORAGE_KEYS.CAREER_TARGET,
        JSON.stringify({
          roleId: cloudProgress.learningProfile.targetRoleId,
          companyId: cloudProgress.learningProfile.targetCompanyId || null,
        })
      );
    }

    window.dispatchEvent(new Event('interview_storage_updated'));
  } catch (err) {
    console.warn('[Storage] Failed to hydrate local state from cloud:', err);
  }
};

// Company Preparation Tracking
export const getCompanyPrep = (companyId) => {
  const allPrep = getFromStorage(STORAGE_KEYS.COMPANY_PREP, {});
  return allPrep[companyId] || { completedChecklist: [], targetRole: null, notes: '' };
};

export const toggleCompanyChecklistItem = (companyId, checklistItemId) => {
  const allPrep = getFromStorage(STORAGE_KEYS.COMPANY_PREP, {});
  const current = allPrep[companyId] || { completedChecklist: [], targetRole: null, notes: '' };
  const list = current.completedChecklist || [];
  const exists = list.includes(checklistItemId);
  const updated = exists ? list.filter(id => id !== checklistItemId) : [...list, checklistItemId];

  allPrep[companyId] = {
    ...current,
    completedChecklist: updated
  };
  setToStorage(STORAGE_KEYS.COMPANY_PREP, allPrep);
  return updated;
};

export const setCompanyTargetRole = (companyId, roleId) => {
  const allPrep = getFromStorage(STORAGE_KEYS.COMPANY_PREP, {});
  const current = allPrep[companyId] || { completedChecklist: [], targetRole: null, notes: '' };
  allPrep[companyId] = {
    ...current,
    targetRole: roleId
  };
  setToStorage(STORAGE_KEYS.COMPANY_PREP, allPrep);
};

export const resetAllData = () => {
  Object.values(STORAGE_KEYS).forEach(k => {
    localStorage.removeItem(k);
  });
  localStorage.removeItem(ACTIVE_ASSESSMENT_SESSION_KEY);
  window.dispatchEvent(new Event('interview_storage_updated'));
};

export const getAuthOwnerId = () => {
  try {
    return localStorage.getItem(STORAGE_KEYS.AUTH_OWNER_ID) || null;
  } catch {
    return null;
  }
};

export const setAuthOwnerId = (userId) => {
  try {
    if (userId) {
      localStorage.setItem(STORAGE_KEYS.AUTH_OWNER_ID, String(userId));
    } else {
      localStorage.removeItem(STORAGE_KEYS.AUTH_OWNER_ID);
    }
  } catch {
    // ignore
  }
};

/**
 * Clears all user-scoped cached progress on logout or account switch while preserving UI theme.
 */
export const clearUserScopedStorage = () => {
  Object.entries(STORAGE_KEYS).forEach(([name, storageKey]) => {
    if (name === 'THEME') return;
    localStorage.removeItem(storageKey);
  });
  localStorage.removeItem(ACTIVE_ASSESSMENT_SESSION_KEY);
  window.dispatchEvent(new Event('interview_storage_updated'));
};
