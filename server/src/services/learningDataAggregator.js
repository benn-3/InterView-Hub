import { dataService } from './dataService.js';
import { computeActiveStreak, getCalendarDate } from './streakService.js';
import {
  buildLearningProfile,
  calculateInterviewReadiness,
  generateRecommendations,
  computeActivityAndQuizTrends,
} from '../../../shared/utils/readinessEngine.js';

/**
 * Loads all user-scoped evidence cleanly and computes authoritative learning state.
 */
export async function computeAuthoritativeLearningState(user, { timeZone = 'UTC' } = {}) {
  const [quizAttempts, flashcardSchedules, activities, codingSubmissions] = await Promise.all([
    dataService.getAllUserQuizAttempts(user._id),
    dataService.getUserFlashcardReviewMap(user._id),
    dataService.getUserActivities(user._id, 500),
    dataService.listUserCodingSubmissions(user._id, { limit: 200 }),
  ]);

  const activeStreak = computeActiveStreak(user.streak, timeZone);
  const now = new Date();

  const lp = user.learningProfile || {};
  const profile = buildLearningProfile({
    completedLessonIds: user.completedLessonIds || [],
    quizAttempts,
    flashcardSchedules,
    codingProgress: user.codingProgress || { solved: [], forReview: [] },
    codingSubmissions,
    sqlProgress: user.sqlProgress || { solved: [] },
    mockProgress: user.mockProgress || { completedSessions: 0, averageScore: 0, sessions: [] },
    streak: activeStreak,
    activities,
    targetRoleId: lp.targetRoleId || 'swe',
    now,
  });

  const readiness = calculateInterviewReadiness(profile);
  const recommendations = generateRecommendations({ profile, readiness });
  const trends = computeActivityAndQuizTrends({ profile, activities, days: 14, now });

  // Weekly targets progress (last 7 calendar days from real StudyActivity & user completions)
  const sevenDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
  const startDateStr = getCalendarDate(sevenDaysAgo, timeZone);

  let weeklyLessons = 0;
  let weeklyQuizzes = 0;
  let weeklyFlashcards = 0;
  let weeklyCodingSql = 0;

  for (const act of activities) {
    if (!act.activityDate || act.activityDate < startDateStr) continue;
    if (act.activityType === 'lesson_completed') weeklyLessons += 1;
    else if (act.activityType === 'quiz_completed' || act.activityType === 'question_solved') weeklyQuizzes += 1;
    else if (act.activityType === 'flashcard_reviewed') weeklyFlashcards += 1;
    else if (act.activityType === 'coding_solved' || act.activityType === 'sql_solved') weeklyCodingSql += 1;
  }

  const weeklyTargets = {
    topics: { completed: weeklyLessons, target: Number(lp.weeklyTargetTopics) || 10 },
    questions: { completed: weeklyQuizzes, target: Number(lp.weeklyTargetQuestions) || 25 },
    flashcards: { completed: weeklyFlashcards, target: Number(lp.weeklyTargetFlashcards) || 40 },
    codingAndSql: { completed: weeklyCodingSql, target: 5 },
  };

  return {
    profile,
    readiness,
    recommendations,
    trends,
    weeklyTargets,
    activeStreak,
    learningPrefs: {
      targetRoleId: lp.targetRoleId || 'swe',
      targetCompanyId: lp.targetCompanyId || null,
      lastDiagnosticAt: lp.lastDiagnosticAt || null,
    },
  };
}
