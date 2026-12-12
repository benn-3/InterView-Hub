/**
 * Personalized Learning, Subject Classification, Interview Readiness,
 * Recommendation Engine, Daily Study Planner & Role Readiness Calculator.
 *
 * Reusable across server (authoritative API) and client (guest/offline preview).
 */

import {
  CANONICAL_SUBJECTS,
  CANONICAL_TOPICS,
  CODING_CATALOG,
  SQL_CATALOG,
  CAREER_ROLES,
  normalizeSubjectSlug,
} from '../data/curriculumCatalog.js';
import { canonicalMcqsData } from '../data/mcqBank.js';
import { canonicalFlashcardsData } from '../data/flashcardBank.js';
import {
  classifyCardSchedule,
  isFrequentlyForgotten,
} from './spacedRepetition.js';

export const READINESS_WEIGHTS = {
  coreTechnical: { key: 'coreTechnical', label: 'Core Technical Knowledge (MCQs & Assessments)', weight: 25 },
  codingDsa: { key: 'codingDsa', label: 'Coding & DSA Practice', weight: 20 },
  dbmsSql: { key: 'dbmsSql', label: 'DBMS & SQL Proficiency', weight: 15 },
  mockInterview: { key: 'mockInterview', label: 'Mock Interview Performance', weight: 15 },
  studyMaterial: { key: 'studyMaterial', label: 'Study Material Completion', weight: 10 },
  flashcardRetention: { key: 'flashcardRetention', label: 'Flashcard Retention & Revision', weight: 10 },
  learningConsistency: { key: 'learningConsistency', label: 'Learning Consistency', weight: 5 },
};

export const NORMALIZATION_POLICY =
  'Each category requires minimum verified activity evidence to score. Categories marked "Not Enough Data" contribute 0 points to the Strict Overall Readiness Score (0-100) so missing areas never inflate readiness. The "Verified Areas Average" shows your performance across evaluated categories only.';

const TOPIC_BY_ID = new Map(CANONICAL_TOPICS.map((t) => [t.id, t]));
const MCQ_BY_ID = new Map(canonicalMcqsData.map((m) => [m.id, m]));
const FLASHCARD_BY_ID = new Map(canonicalFlashcardsData.map((f) => [f.id, f]));

const clampPct = (val) => Math.max(0, Math.min(100, Math.round(Number(val) || 0)));

function formatIsoDate(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

/**
 * Builds an authoritative per-subject and cross-platform learning profile
 * directly from real persisted user records.
 */
export function buildLearningProfile({
  completedLessonIds = [],
  quizAttempts = [],
  flashcardSchedules = {},
  codingProgress = { solved: [], forReview: [] },
  codingSubmissions = [],
  sqlProgress = { solved: [] },
  mockProgress = { completedSessions: 0, averageScore: 0, sessions: [] },
  streak = { currentStreak: 0, longestStreak: 0, lastActivityDate: null, totalActivities: 0 },
  activities = [],
  targetRoleId = 'swe',
  localMcqAttempted = null, // Only passed in guest/offline mode; excluded on authoritative backend
  now = new Date(),
} = {}) {
  const completedSet = new Set((completedLessonIds || []).map(String));
  const codingSolvedSet = new Set((codingProgress?.solved || []).map(String));
  const codingReviewSet = new Set((codingProgress?.forReview || []).map(String));
  const sqlSolvedSet = new Set((sqlProgress?.solved || []).map(String));
  const verifiedCodingSubs = (codingSubmissions || []).filter((s) => s && s.isVerifiedExecution);
  const acceptedCodingSubs = verifiedCodingSubs.filter((s) => s.status === 'Accepted');
  const codingAcceptanceRate =
    verifiedCodingSubs.length > 0
      ? clampPct((acceptedCodingSubs.length / verifiedCodingSubs.length) * 100)
      : null;

  // Initialize accumulator map for all 22 canonical subjects
  const subjectStats = new Map();
  for (const subj of CANONICAL_SUBJECTS) {
    subjectStats.set(subj.slug, {
      slug: subj.slug,
      title: subj.title,
      shortTitle: subj.shortTitle,
      category: subj.category,
      color: subj.color,
      topics: [],
      completedTopics: 0,
      guideCompletionPercent: 0,
      mcqsTotal: 0,
      verifiedMcqsAttempted: 0,
      verifiedMcqsCorrect: 0,
      mcqAccuracy: null,
      assessmentCount: 0,
      failedMcqIds: new Set(),
      flashcardsTotal: 0,
      reviewedFlashcards: 0,
      masteredFlashcards: 0,
      relearningFlashcards: 0,
      overdueFlashcards: 0,
      dueTodayFlashcards: 0,
      forgottenFlashcardIds: [],
      overdueFlashcardIds: [],
      easeSum: 0,
      avgEaseFactor: 2.5,
      flashcardMasteryPercent: null,
      codingTotal: 0,
      codingSolved: 0,
      codingForReview: 0,
      sqlTotal: 0,
      sqlSolved: 0,
      weakTopicMap: new Map(), // topicId -> { topicId, title, reasons: Set }
      lastStudiedAt: null,
    });
  }

  const updateLastStudied = (slug, dateVal) => {
    const entry = subjectStats.get(slug);
    if (!entry || !dateVal) return;
    const t = new Date(dateVal).getTime();
    if (Number.isNaN(t)) return;
    if (!entry.lastStudiedAt || t > new Date(entry.lastStudiedAt).getTime()) {
      entry.lastStudiedAt = new Date(t).toISOString();
    }
  };

  const addWeakTopic = (slug, topicId, reason) => {
    const entry = subjectStats.get(slug);
    if (!entry || !topicId) return;
    const topicMeta = TOPIC_BY_ID.get(topicId);
    if (!topicMeta) return;
    if (!entry.weakTopicMap.has(topicId)) {
      entry.weakTopicMap.set(topicId, {
        topicId,
        title: topicMeta.title,
        estimatedMinutes: topicMeta.estimatedMinutes,
        reasons: new Set(),
      });
    }
    entry.weakTopicMap.get(topicId).reasons.add(reason);
  };

  // 1. Index study guides per subject & target role subjects
  const targetRole = CAREER_ROLES.find((r) => r.id === targetRoleId) || CAREER_ROLES[0];
  const targetSubjectsSet = new Set(targetRole.requiredSubjects || []);
  let targetSubjectTotalTopics = 0;
  let targetSubjectCompletedTopics = 0;

  for (const topic of CANONICAL_TOPICS) {
    const slug = normalizeSubjectSlug(topic.subjectId);
    const entry = subjectStats.get(slug);
    const isCompleted = completedSet.has(topic.id);
    if (targetSubjectsSet.has(slug)) {
      targetSubjectTotalTopics += 1;
      if (isCompleted) targetSubjectCompletedTopics += 1;
    }
    if (!entry) continue;
    entry.topics.push(topic);
    if (isCompleted) {
      entry.completedTopics += 1;
    }
  }

  // 2. Index MCQs & Coding & SQL totals per subject
  for (const mcq of canonicalMcqsData) {
    const slug = normalizeSubjectSlug(mcq.subject);
    const entry = subjectStats.get(slug);
    if (entry) entry.mcqsTotal += 1;
  }
  for (const c of CODING_CATALOG) {
    const entry = subjectStats.get(c.subjectId);
    if (entry) {
      entry.codingTotal += 1;
      if (codingSolvedSet.has(c.id)) entry.codingSolved += 1;
      else if (codingReviewSet.has(c.id)) entry.codingForReview += 1;
    }
  }
  for (const s of SQL_CATALOG) {
    const entry = subjectStats.get(s.subjectId);
    if (entry) {
      entry.sqlTotal += 1;
      if (sqlSolvedSet.has(s.id)) entry.sqlSolved += 1;
    }
  }

  // 3. Process verified QuizAttempts (strictly excluding unverified attempts, unanswered items, and duplicate question double-counting)
  let totalVerifiedAttempts = 0;
  let unverifiedAttemptsCount = 0;
  const verifiedQuizTrend = [];
  // Track unique verified canonical questions (latest chronological attempt wins, preventing 1-question repetition inflation)
  const uniqueVerifiedMcqs = new Map();
  let legacyMcqsAttempted = 0;
  let legacyMcqsCorrect = 0;

  const chronologicalAttempts = [...(quizAttempts || [])].sort(
    (a, b) => new Date(a.completedAt || 0) - new Date(b.completedAt || 0)
  );

  for (const attempt of chronologicalAttempts) {
    const status = attempt.gradingStatus || 'verified';
    if (status === 'unverified') {
      unverifiedAttemptsCount += 1;
      continue;
    }
    totalVerifiedAttempts += 1;

    const answers = Array.isArray(attempt.answers) ? attempt.answers : [];
    const attemptSlug = normalizeSubjectSlug(attempt.subject);

    if (answers.length > 0) {
      let verifiedAnsCount = 0;
      let verifiedCorrectCount = 0;
      const seenSubjectsInAttempt = new Set();

      for (const ans of answers) {
        if (ans.verified === false) continue;
        // Never treat unanswered slots as conceptual errors or answered attempts
        if (ans.isUnanswered || Number(ans.selectedOption) < 0) continue;

        const canonical = MCQ_BY_ID.get(ans.questionId);
        if (!canonical && attempt.gradingStatus) continue;

        const slug = normalizeSubjectSlug(ans.subject || canonical?.subject || attempt.subject);
        verifiedAnsCount += 1;
        if (ans.isCorrect) {
          verifiedCorrectCount += 1;
        }

        uniqueVerifiedMcqs.set(ans.questionId, {
          questionId: ans.questionId,
          slug,
          isCorrect: Boolean(ans.isCorrect),
          relatedTopicId: canonical?.relatedTopicId || null,
          completedAt: attempt.completedAt,
        });

        if (slug && subjectStats.has(slug)) {
          seenSubjectsInAttempt.add(slug);
          updateLastStudied(slug, attempt.completedAt);
        }
      }

      for (const slug of seenSubjectsInAttempt) {
        const entry = subjectStats.get(slug);
        if (entry) entry.assessmentCount += 1;
      }

      if (verifiedAnsCount > 0) {
        verifiedQuizTrend.push({
          attemptId: attempt._id ? String(attempt._id) : attempt.id || attempt.quizId,
          subject: attempt.subject || 'Mixed',
          scorePercentage: Number(attempt.scorePercentage) || Math.round((verifiedCorrectCount / verifiedAnsCount) * 100),
          correctAnswers: Number(attempt.correctAnswers ?? verifiedCorrectCount),
          totalQuestions: Number(attempt.totalQuestions || verifiedAnsCount),
          completedAt: attempt.completedAt,
          mode: attempt.mode || 'assessment',
        });
      }
    } else if (attemptSlug && subjectStats.has(attemptSlug)) {
      // Legacy summary attempt without per-answer rows
      const entry = subjectStats.get(attemptSlug);
      const tq = Number(attempt.totalQuestions) || 0;
      const ca = Number(attempt.correctAnswers) || 0;
      if (tq > 0) {
        entry.verifiedMcqsAttempted += tq;
        entry.verifiedMcqsCorrect += ca;
        entry.assessmentCount += 1;
        legacyMcqsAttempted += tq;
        legacyMcqsCorrect += ca;
        updateLastStudied(attemptSlug, attempt.completedAt);
        verifiedQuizTrend.push({
          attemptId: attempt._id ? String(attempt._id) : attempt.id || attempt.quizId,
          subject: attempt.subject || entry.shortTitle,
          scorePercentage: Number(attempt.scorePercentage) || Math.round((ca / tq) * 100),
          correctAnswers: ca,
          totalQuestions: tq,
          completedAt: attempt.completedAt,
          mode: attempt.mode || 'assessment',
        });
      }
    }
  }

  // Optional guest-only local MCQ attempt fallback (never replaces server verification)
  if (
    localMcqAttempted &&
    typeof localMcqAttempted === 'object' &&
    uniqueVerifiedMcqs.size === 0 &&
    legacyMcqsAttempted === 0
  ) {
    for (const [qid, rec] of Object.entries(localMcqAttempted)) {
      const canonical = MCQ_BY_ID.get(qid);
      if (!canonical) continue;
      const slug = normalizeSubjectSlug(canonical.subject);
      uniqueVerifiedMcqs.set(qid, {
        questionId: qid,
        slug,
        isCorrect: Boolean(rec.isCorrect),
        relatedTopicId: canonical.relatedTopicId || null,
        completedAt: rec.timestamp ? new Date(rec.timestamp) : null,
      });
      if (rec.timestamp && slug) updateLastStudied(slug, new Date(rec.timestamp));
    }
  }

  // Accumulate deduplicated verified MCQ stats per subject and overall
  let totalVerifiedMcqsAttempted = legacyMcqsAttempted;
  let totalVerifiedMcqsCorrect = legacyMcqsCorrect;
  for (const item of uniqueVerifiedMcqs.values()) {
    totalVerifiedMcqsAttempted += 1;
    if (item.isCorrect) totalVerifiedMcqsCorrect += 1;
    const entry = subjectStats.get(item.slug);
    if (!entry) continue;
    entry.verifiedMcqsAttempted += 1;
    if (item.isCorrect) {
      entry.verifiedMcqsCorrect += 1;
      entry.failedMcqIds.delete(item.questionId);
    } else {
      entry.failedMcqIds.add(item.questionId);
      if (item.relatedTopicId) {
        addWeakTopic(item.slug, item.relatedTopicId, 'Missed MCQ assessment question');
      }
    }
  }

  // 4. Process Flashcards & SM-2 Schedules per subject
  let totalFlashcardsReviewed = 0;
  let totalFlashcardsMastered = 0;
  let totalOverdueFlashcards = 0;
  let totalDueTodayFlashcards = 0;
  let totalForgottenFlashcards = 0;

  for (const card of canonicalFlashcardsData) {
    const slug = normalizeSubjectSlug(card.subject);
    const entry = subjectStats.get(slug);
    if (!entry) continue;
    entry.flashcardsTotal += 1;

    const sched = flashcardSchedules?.[card.id];
    if (!sched || Number(sched.reviewCount || 0) === 0) continue;

    entry.reviewedFlashcards += 1;
    totalFlashcardsReviewed += 1;
    entry.easeSum += Number(sched.easeFactor) || 2.5;

    if (sched.status === 'mastered') {
      entry.masteredFlashcards += 1;
      totalFlashcardsMastered += 1;
    } else if (sched.status === 'relearning') {
      entry.relearningFlashcards += 1;
    }

    const bucket = classifyCardSchedule(sched, now);
    if (bucket === 'overdue') {
      entry.overdueFlashcards += 1;
      entry.overdueFlashcardIds.push(card.id);
      totalOverdueFlashcards += 1;
    } else if (bucket === 'due_today') {
      entry.dueTodayFlashcards += 1;
      totalDueTodayFlashcards += 1;
    }

    if (isFrequentlyForgotten(sched)) {
      entry.forgottenFlashcardIds.push(card.id);
      totalForgottenFlashcards += 1;
      if (card.relatedTopicId) {
        addWeakTopic(slug, card.relatedTopicId, 'Repeatedly forgotten flashcards');
      }
    }

    if (sched.lastReviewedAt) {
      updateLastStudied(slug, sched.lastReviewedAt);
    }
  }

  // 5. Update lastStudiedAt from StudyActivity
  const recentTopicsSet = [];
  for (const act of activities || []) {
    const actDate = act.createdAt || act.activityDate;
    let slug = normalizeSubjectSlug(act.subject);
    if (!slug && act.contentId && TOPIC_BY_ID.has(act.contentId)) {
      slug = normalizeSubjectSlug(TOPIC_BY_ID.get(act.contentId).subjectId);
    }
    if (slug && subjectStats.has(slug)) {
      updateLastStudied(slug, actDate);
    }
    if (act.activityType === 'lesson_completed' && TOPIC_BY_ID.has(act.contentId)) {
      const tMeta = TOPIC_BY_ID.get(act.contentId);
      recentTopicsSet.push({ topicId: tMeta.id, title: tMeta.title, subjectId: tMeta.subjectId, studiedAt: actDate });
    }
  }

  // 6. Classify each of the 22 subjects with transparent calculation explanations
  const subjects = [];
  const countsByClassification = {
    Strong: 0,
    Improving: 0,
    'Needs Improvement': 0,
    'Not Started': 0,
  };

  for (const entry of subjectStats.values()) {
    const totalTopics = entry.topics.length;
    entry.guideCompletionPercent = totalTopics > 0 ? clampPct((entry.completedTopics / totalTopics) * 100) : 0;
    entry.mcqAccuracy =
      entry.verifiedMcqsAttempted > 0
        ? clampPct((entry.verifiedMcqsCorrect / entry.verifiedMcqsAttempted) * 100)
        : null;
    entry.avgEaseFactor =
      entry.reviewedFlashcards > 0
        ? Math.round((entry.easeSum / entry.reviewedFlashcards) * 100) / 100
        : 2.5;
    entry.flashcardMasteryPercent =
      entry.reviewedFlashcards > 0
        ? clampPct(
            ((entry.masteredFlashcards + 0.5 * (entry.reviewedFlashcards - entry.masteredFlashcards - entry.relearningFlashcards)) /
              entry.reviewedFlashcards) *
              100
          )
        : null;

    const practiceDone = entry.codingSolved + entry.sqlSolved;
    const practiceTotal = entry.codingTotal + entry.sqlTotal;
    // Actual completed/solved coding & SQL evidence only (never award artificial credit for forReview)
    const practicePercent = practiceTotal > 0 ? clampPct((practiceDone / practiceTotal) * 100) : null;

    const evidenceSignals =
      entry.completedTopics +
      entry.verifiedMcqsAttempted +
      entry.reviewedFlashcards +
      practiceDone +
      entry.codingForReview;

    // Normalized weighted subject composite across signals that actually exist
    let subScoreWeighted = 0;
    let subWeightSum = 0;
    if (entry.completedTopics > 0 || entry.guideCompletionPercent > 0) {
      subScoreWeighted += entry.guideCompletionPercent * 25;
      subWeightSum += 25;
    }
    if (entry.mcqAccuracy !== null) {
      subScoreWeighted += entry.mcqAccuracy * 40;
      subWeightSum += 40;
    }
    if (entry.flashcardMasteryPercent !== null) {
      subScoreWeighted += entry.flashcardMasteryPercent * 20;
      subWeightSum += 20;
    }
    if (practicePercent !== null && (practiceDone > 0 || entry.codingForReview > 0)) {
      subScoreWeighted += practicePercent * 15;
      subWeightSum += 15;
    }

    const compositeScore = subWeightSum > 0 ? Math.round(subScoreWeighted / subWeightSum) : null;

    const hasEnoughEvidence =
      entry.verifiedMcqsAttempted >= 3 ||
      entry.reviewedFlashcards >= 3 ||
      entry.completedTopics >= 2 ||
      practiceDone >= 2 ||
      evidenceSignals >= 3;

    let classification = 'Not Started';
    let classificationReason = 'No verified assessments, study guides, flashcards, or coding drills recorded yet.';

    if (evidenceSignals === 0) {
      classification = 'Not Started';
    } else if (!hasEnoughEvidence) {
      classification = 'Improving';
      classificationReason = `Early activity only (${evidenceSignals} signal${evidenceSignals > 1 ? 's' : ''}). Complete at least 3 MCQs/flashcards or 2 study guides before classifying as Strong or Needs Improvement.`;
    } else if (
      compositeScore >= 75 &&
      entry.relearningFlashcards === 0 &&
      entry.failedMcqIds.size <= 1 &&
      (entry.verifiedMcqsAttempted === 0 || entry.mcqAccuracy >= 70)
    ) {
      classification = 'Strong';
      classificationReason = buildReasonText(entry, compositeScore, 'Meets >=75% composite threshold with consistent accuracy.');
    } else if (
      compositeScore < 55 ||
      (entry.mcqAccuracy !== null && entry.mcqAccuracy < 50 && entry.verifiedMcqsAttempted >= 3) ||
      entry.forgottenFlashcardIds.length >= 2 ||
      entry.codingForReview > entry.codingSolved
    ) {
      classification = 'Needs Improvement';
      classificationReason = buildReasonText(entry, compositeScore, 'Accuracy, lapses, or flagged problems indicate conceptual gaps.');
    } else {
      classification = 'Improving';
      classificationReason = buildReasonText(entry, compositeScore, 'Active progress between 55% and 74% with room to solidify mastery.');
    }

    countsByClassification[classification] += 1;

    const incompleteTopics = entry.topics.filter((t) => !completedSet.has(t.id));
    const weakTopics = Array.from(entry.weakTopicMap.values()).map((wt) => ({
      topicId: wt.topicId,
      title: wt.title,
      estimatedMinutes: wt.estimatedMinutes,
      reasons: Array.from(wt.reasons),
    }));

    subjects.push({
      slug: entry.slug,
      title: entry.title,
      shortTitle: entry.shortTitle,
      category: entry.category,
      color: entry.color,
      classification,
      classificationReason,
      compositeScore,
      hasEnoughEvidence,
      evidenceSignals,
      totalTopics,
      completedTopics: entry.completedTopics,
      guideCompletionPercent: entry.guideCompletionPercent,
      mcqsTotal: entry.mcqsTotal,
      verifiedMcqsAttempted: entry.verifiedMcqsAttempted,
      verifiedMcqsCorrect: entry.verifiedMcqsCorrect,
      mcqAccuracy: entry.mcqAccuracy,
      assessmentCount: entry.assessmentCount,
      failedMcqIds: Array.from(entry.failedMcqIds),
      flashcardsTotal: entry.flashcardsTotal,
      reviewedFlashcards: entry.reviewedFlashcards,
      masteredFlashcards: entry.masteredFlashcards,
      relearningFlashcards: entry.relearningFlashcards,
      overdueFlashcards: entry.overdueFlashcards,
      dueTodayFlashcards: entry.dueTodayFlashcards,
      forgottenFlashcardIds: entry.forgottenFlashcardIds,
      overdueFlashcardIds: entry.overdueFlashcardIds,
      avgEaseFactor: entry.avgEaseFactor,
      flashcardMasteryPercent: entry.flashcardMasteryPercent,
      codingApplicable: entry.codingTotal > 0,
      codingTotal: entry.codingTotal,
      codingSolved: entry.codingSolved,
      codingForReview: entry.codingForReview,
      sqlApplicable: entry.sqlTotal > 0,
      sqlTotal: entry.sqlTotal,
      sqlSolved: entry.sqlSolved,
      lastStudiedAt: entry.lastStudiedAt,
      weakTopics,
      incompleteTopics: incompleteTopics.map((t) => ({
        id: t.id,
        title: t.title,
        importance: t.importance,
        difficulty: t.difficulty,
        estimatedMinutes: t.estimatedMinutes,
      })),
    });
  }

  // Mock interview summary (distinguish unattempted vs evaluated 0 score cleanly)
  const mockCompleted = Number(mockProgress?.completedSessions || 0);
  const hasExplicitAvg =
    mockCompleted > 0 &&
    (Number.isFinite(Number(mockProgress?.averageScore)) &&
      ((Array.isArray(mockProgress?.sessions) && mockProgress.sessions.length > 0) ||
        Number(mockProgress?.averageScore) > 0));
  let mockAvgOutOf10 = hasExplicitAvg ? Number(mockProgress.averageScore) : null;
  if (mockAvgOutOf10 === null && mockProgress?.answers && typeof mockProgress.answers === 'object') {
    const allScores = [];
    for (const sess of Object.values(mockProgress.answers)) {
      if (Array.isArray(sess?.scores)) {
        for (const v of sess.scores) {
          if (Number.isFinite(Number(v))) allScores.push(Number(v));
        }
      }
    }
    if (allScores.length > 0) {
      mockAvgOutOf10 = allScores.reduce((a, b) => a + b, 0) / allScores.length;
    }
  }
  const mockAveragePercent =
    mockCompleted > 0 && mockAvgOutOf10 !== null ? clampPct((mockAvgOutOf10 / 10) * 100) : null;
  const mockSessionList = Array.isArray(mockProgress?.sessions) ? mockProgress.sessions : [];
  const mockAiCount = mockSessionList.filter((s) => s?.evaluationSource === 'ai_provider').length;
  const mockFallbackCount = mockSessionList.filter((s) => s?.evaluationSource === 'rule_based_fallback').length;

  return {
    subjects,
    countsByClassification,
    totals: {
      totalSubjects: CANONICAL_SUBJECTS.length,
      totalTopics: CANONICAL_TOPICS.length,
      completedTopicsCount: completedSet.size,
      overallStudyMaterialPercent:
        CANONICAL_TOPICS.length > 0 ? clampPct((completedSet.size / CANONICAL_TOPICS.length) * 100) : 0,
      targetRoleId: targetRole.id,
      targetRoleTitle: targetRole.title,
      targetSubjectCompletedTopics,
      targetSubjectTotalTopics,
      targetSubjectStudyMaterialPercent:
        targetSubjectTotalTopics > 0
          ? clampPct((targetSubjectCompletedTopics / targetSubjectTotalTopics) * 100)
          : 0,
      totalVerifiedAttempts,
      unverifiedAttemptsCount,
      uniqueVerifiedMcqsCount: uniqueVerifiedMcqs.size,
      totalVerifiedMcqsAttempted,
      totalVerifiedMcqsCorrect,
      overallVerifiedMcqAccuracy:
        totalVerifiedMcqsAttempted > 0
          ? clampPct((totalVerifiedMcqsCorrect / totalVerifiedMcqsAttempted) * 100)
          : null,
      codingTotal: CODING_CATALOG.length,
      codingSolvedCount: codingSolvedSet.size,
      codingForReviewCount: codingReviewSet.size,
      codingVerifiedSubmissionsCount: verifiedCodingSubs.length,
      codingAcceptedSubmissionsCount: acceptedCodingSubs.length,
      codingAcceptanceRate,
      sqlTotal: SQL_CATALOG.length,
      sqlSolvedCount: sqlSolvedSet.size,
      flashcardsTotal: canonicalFlashcardsData.length,
      flashcardsReviewedCount: totalFlashcardsReviewed,
      flashcardsMasteredCount: totalFlashcardsMastered,
      overdueFlashcardsCount: totalOverdueFlashcards,
      dueTodayFlashcardsCount: totalDueTodayFlashcards,
      forgottenFlashcardsCount: totalForgottenFlashcards,
      mockCompletedSessions: mockCompleted,
      mockAveragePercent,
      mockAiCount,
      mockFallbackCount,
      currentStreak: Number(streak?.currentStreak || 0),
      longestStreak: Number(streak?.longestStreak || 0),
      totalActivities: Number(streak?.totalActivities || 0),
    },
    verifiedQuizTrend,
    recentTopics: recentTopicsSet.slice(0, 8),
    activitiesCountLast7Days: countRecentActiveDays(activities, now, 7),
  };
}

function buildReasonText(entry, compositeScore, tail) {
  const parts = [];
  if (entry.verifiedMcqsAttempted > 0) {
    parts.push(`${entry.verifiedMcqsCorrect}/${entry.verifiedMcqsAttempted} verified MCQs (${entry.mcqAccuracy}%)`);
  }
  if (entry.completedTopics > 0) {
    parts.push(`${entry.completedTopics}/${entry.topics.length} guides`);
  }
  if (entry.reviewedFlashcards > 0) {
    parts.push(`${entry.masteredFlashcards}/${entry.reviewedFlashcards} cards mastered`);
  }
  if (entry.codingTotal > 0 && (entry.codingSolved > 0 || entry.codingForReview > 0)) {
    parts.push(`${entry.codingSolved}/${entry.codingTotal} coding solved`);
  }
  if (entry.sqlTotal > 0 && entry.sqlSolved > 0) {
    parts.push(`${entry.sqlSolved}/${entry.sqlTotal} SQL solved`);
  }
  return `Composite ${compositeScore}% from ${parts.join(', ')}. ${tail}`;
}

function countRecentActiveDays(activities = [], now = new Date(), windowDays = 7) {
  const cutoff = new Date(now.getTime() - windowDays * 24 * 60 * 60 * 1000);
  const days = new Set();
  for (const act of activities) {
    const dt = act.activityDate || formatIsoDate(act.createdAt);
    if (!dt) continue;
    const parsed = new Date(`${dt}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime()) && parsed >= cutoff) {
      days.add(dt);
    }
  }
  return days.size;
}

/**
 * Calculates the 0-100 Weighted Interview Readiness Score from real profile evidence.
 */
export function calculateInterviewReadiness(profile) {
  const { totals, subjects, activitiesCountLast7Days } = profile;
  const categories = [];
  const scoreDrivers = [];

  // 1. Core Technical Knowledge (25%)
  {
    const w = READINESS_WEIGHTS.coreTechnical;
    const enough = totals.totalVerifiedMcqsAttempted >= 5;
    const rawScore = enough ? totals.overallVerifiedMcqAccuracy : null;
    const contrib = enough ? (rawScore * w.weight) / 100 : 0;
    categories.push({
      ...w,
      rawScore,
      weightedContribution: Math.round(contrib * 10) / 10,
      hasEnoughData: enough,
      status: enough ? 'ready' : 'insufficient_data',
      evidenceSummary: enough
        ? `${totals.totalVerifiedMcqsCorrect}/${totals.totalVerifiedMcqsAttempted} verified MCQ answers correct (${rawScore}%)`
        : `${totals.totalVerifiedMcqsAttempted}/5 verified MCQs attempted (need at least 5)`,
    });
    if (!enough) {
      scoreDrivers.push('Core Technical (25%) needs at least 5 verified assessment questions to unlock.');
    } else if (rawScore >= 75) {
      scoreDrivers.push(`Strong verified MCQ accuracy (${rawScore}%) boosts Core Technical.`);
    } else {
      scoreDrivers.push(`Verified MCQ accuracy (${rawScore}%) is limiting Core Technical score.`);
    }
  }

  // 2. Coding & DSA Practice (20%) — strictly actual solved evidence only (no artificial review credit)
  {
    const w = READINESS_WEIGHTS.codingDsa;
    const touched = totals.codingSolvedCount + totals.codingForReviewCount;
    const enough = touched >= 1 && totals.codingTotal > 0;
    const rawScore = enough
      ? clampPct((totals.codingSolvedCount / totals.codingTotal) * 100)
      : null;
    const contrib = enough ? (rawScore * w.weight) / 100 : 0;
    categories.push({
      ...w,
      rawScore,
      weightedContribution: Math.round(contrib * 10) / 10,
      hasEnoughData: enough,
      status: enough ? 'ready' : 'insufficient_data',
      evidenceSummary: enough
        ? `${totals.codingSolvedCount}/${totals.codingTotal} coding solved${
            totals.codingAcceptanceRate !== null
              ? ` • ${totals.codingAcceptanceRate}% verified submit accuracy`
              : ''
          }${totals.codingForReviewCount > 0 ? ` (${totals.codingForReviewCount} marked for review — 0 solved credit)` : ''}`
        : `0/${totals.codingTotal} coding problems attempted`,
    });
    if (!enough) {
      scoreDrivers.push('Solve at least 1 DSA/OOP coding problem to score Coding & DSA (20%).');
    } else if (totals.codingForReviewCount > 0) {
      scoreDrivers.push(`${totals.codingForReviewCount} coding problem(s) flagged for review earn 0 solved credit until marked solved.`);
    }
  }

  // 3. DBMS & SQL Proficiency (15%)
  {
    const w = READINESS_WEIGHTS.dbmsSql;
    const dbmsSubj = subjects.find((s) => s.slug === 'dbms');
    const sqlSubj = subjects.find((s) => s.slug === 'sql');
    const mcqTotal = (dbmsSubj?.verifiedMcqsAttempted || 0) + (sqlSubj?.verifiedMcqsAttempted || 0);
    const mcqCorrect = (dbmsSubj?.verifiedMcqsCorrect || 0) + (sqlSubj?.verifiedMcqsCorrect || 0);
    const evidencePts = totals.sqlSolvedCount + mcqTotal;
    const enough = evidencePts >= 2;

    let rawScore = null;
    if (enough) {
      const sqlPct = totals.sqlTotal > 0 ? (totals.sqlSolvedCount / totals.sqlTotal) * 100 : 0;
      const mcqPct = mcqTotal > 0 ? (mcqCorrect / mcqTotal) * 100 : sqlPct;
      rawScore = mcqTotal > 0 ? clampPct(sqlPct * 0.5 + mcqPct * 0.5) : clampPct(sqlPct);
    }

    const contrib = enough ? (rawScore * w.weight) / 100 : 0;
    categories.push({
      ...w,
      rawScore,
      weightedContribution: Math.round(contrib * 10) / 10,
      hasEnoughData: enough,
      status: enough ? 'ready' : 'insufficient_data',
      evidenceSummary: enough
        ? `${totals.sqlSolvedCount}/${totals.sqlTotal} SQL solved${mcqTotal > 0 ? ` • ${mcqCorrect}/${mcqTotal} DBMS/SQL MCQs` : ''}`
        : `${evidencePts}/2 DBMS/SQL signals recorded`,
    });
  }

  // 4. Mock Interview Performance (15%)
  {
    const w = READINESS_WEIGHTS.mockInterview;
    const enough = totals.mockCompletedSessions >= 1 && totals.mockAveragePercent !== null;
    const rawScore = enough ? totals.mockAveragePercent : null;
    const contrib = enough ? (rawScore * w.weight) / 100 : 0;
    categories.push({
      ...w,
      rawScore,
      weightedContribution: Math.round(contrib * 10) / 10,
      hasEnoughData: enough,
      status: enough ? 'ready' : 'insufficient_data',
      evidenceSummary: enough
        ? `${totals.mockCompletedSessions} session(s) • ${rawScore}% average rubric score${
            totals.mockAiCount > 0 || totals.mockFallbackCount > 0
              ? ` (${totals.mockAiCount} AI, ${totals.mockFallbackCount} rule-based)`
              : ''
          }`
        : '0 mock interview sessions completed',
    });
    if (!enough) {
      scoreDrivers.push('Complete a Mock Interview session to unlock the 15% Mock Interview weight.');
    }
  }

  // 5. Study Material Completion (10%) — tracks both overall curriculum and target role completion
  {
    const w = READINESS_WEIGHTS.studyMaterial;
    const enough = totals.completedTopicsCount >= 2;
    const rawScore = enough && totals.totalTopics > 0
      ? clampPct((totals.completedTopicsCount / totals.totalTopics) * 100)
      : null;
    const contrib = enough ? (rawScore * w.weight) / 100 : 0;
    categories.push({
      ...w,
      rawScore,
      weightedContribution: Math.round(contrib * 10) / 10,
      hasEnoughData: enough,
      status: enough ? 'ready' : 'insufficient_data',
      overallPercent: totals.overallStudyMaterialPercent ?? 0,
      targetSubjectPercent: totals.targetSubjectStudyMaterialPercent ?? 0,
      targetRoleTitle: totals.targetRoleTitle || 'Software Engineer',
      evidenceSummary: `Overall: ${totals.completedTopicsCount}/${totals.totalTopics} (${totals.overallStudyMaterialPercent ?? 0}%) • Target (${totals.targetRoleTitle || 'SWE'}): ${totals.targetSubjectCompletedTopics ?? 0}/${totals.targetSubjectTotalTopics ?? 0} (${totals.targetSubjectStudyMaterialPercent ?? 0}%)`,
    });
  }

  // 6. Flashcard Retention & Revision (10%)
  {
    const w = READINESS_WEIGHTS.flashcardRetention;
    const enough = totals.flashcardsReviewedCount >= 5;
    let rawScore = null;
    if (enough) {
      const middleLearning = Math.max(
        0,
        totals.flashcardsReviewedCount -
          totals.flashcardsMasteredCount -
          totals.forgottenFlashcardsCount
      );
      const baseMastery =
        ((totals.flashcardsMasteredCount + 0.55 * middleLearning) / totals.flashcardsReviewedCount) *
        100;
      const overduePenalty = Math.min(35, (totals.overdueFlashcardsCount / Math.max(1, totals.flashcardsReviewedCount)) * 45);
      rawScore = clampPct(baseMastery - overduePenalty);
    }
    const contrib = enough ? (rawScore * w.weight) / 100 : 0;
    categories.push({
      ...w,
      rawScore,
      weightedContribution: Math.round(contrib * 10) / 10,
      hasEnoughData: enough,
      status: enough ? 'ready' : 'insufficient_data',
      evidenceSummary: enough
        ? `${totals.flashcardsMasteredCount}/${totals.flashcardsReviewedCount} reviewed mastered • ${totals.overdueFlashcardsCount} overdue`
        : `${totals.flashcardsReviewedCount}/5 flashcards reviewed (need at least 5)`,
    });
    if (totals.overdueFlashcardsCount > 0) {
      scoreDrivers.push(`${totals.overdueFlashcardsCount} overdue flashcard(s) are reducing retention score.`);
    }
  }

  // 7. Learning Consistency (5%)
  {
    const w = READINESS_WEIGHTS.learningConsistency;
    const enough = totals.currentStreak >= 2 || activitiesCountLast7Days >= 2;
    let rawScore = null;
    if (enough) {
      const streakPart = Math.min(1, totals.currentStreak / 7) * 60;
      const daysPart = Math.min(1, activitiesCountLast7Days / 5) * 40;
      rawScore = clampPct(streakPart + daysPart);
    }
    const contrib = enough ? (rawScore * w.weight) / 100 : 0;
    categories.push({
      ...w,
      rawScore,
      weightedContribution: Math.round(contrib * 10) / 10,
      hasEnoughData: enough,
      status: enough ? 'ready' : 'insufficient_data',
      evidenceSummary: enough
        ? `${totals.currentStreak}-day streak • ${activitiesCountLast7Days} active day(s) in last 7 days`
        : `${totals.currentStreak}-day streak • ${activitiesCountLast7Days}/2 recent active days`,
    });
  }

  const annotatedCategories = categories.map((c) => {
    const performanceBand = !c.hasEnoughData
      ? 'insufficient_data'
      : c.rawScore < 50
      ? 'low_performance'
      : c.rawScore < 75
      ? 'developing'
      : 'strong';
    return { ...c, performanceBand };
  });

  const readyCategories = annotatedCategories.filter((c) => c.hasEnoughData);
  const insufficientCategories = annotatedCategories.filter((c) => !c.hasEnoughData);
  const lowPerformanceCategories = readyCategories.filter((c) => c.rawScore < 50);
  const rawTotalContribution = readyCategories.reduce((sum, c) => sum + c.weightedContribution, 0);
  const coveredWeight = readyCategories.reduce((sum, c) => sum + c.weight, 0);
  const overallScore = clampPct(rawTotalContribution);
  const evidenceNormalizedScore =
    coveredWeight > 0 ? clampPct((rawTotalContribution / coveredWeight) * 100) : null;

  const confidenceLabel =
    coveredWeight >= 75
      ? 'High Evidence Coverage'
      : coveredWeight >= 40
      ? 'Moderate Evidence Coverage'
      : 'Low Evidence Coverage';

  const readinessBand =
    overallScore >= 75
      ? 'Interview Ready'
      : overallScore >= 50
      ? 'On Track'
      : overallScore >= 25
      ? 'Building Foundation'
      : 'Getting Started';

  if (totals.unverifiedAttemptsCount > 0) {
    scoreDrivers.push(
      `${totals.unverifiedAttemptsCount} offline/unverified assessment attempt(s) were excluded so readiness remains server-verified.`
    );
  }

  return {
    overallScore,
    evidenceNormalizedScore,
    coveredWeight,
    coveragePercent: coveredWeight,
    confidenceLabel,
    readyCategoriesCount: readyCategories.length,
    insufficientCategoriesCount: insufficientCategories.length,
    lowPerformanceCategoriesCount: lowPerformanceCategories.length,
    readinessBand,
    categories: annotatedCategories,
    insufficientCategories: insufficientCategories.map((c) => ({
      key: c.key,
      label: c.label,
      weight: c.weight,
      evidenceSummary: c.evidenceSummary,
    })),
    normalizationPolicy: NORMALIZATION_POLICY,
    scoreDrivers,
  };
}

/**
 * Generates prioritized, deduplicated personalized recommendations linked to existing app routes.
 */
export function generateRecommendations({ profile, readiness, maxItems = 12 } = {}) {
  const recs = [];
  const seenKeys = new Set();

  const pushRec = (dedupeKey, rec) => {
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);
    recs.push({
      id: `rec_${dedupeKey.replace(/[^a-z0-9_-]/gi, '_')}`,
      completed: false,
      ...rec,
    });
  };

  const { totals, subjects } = profile;

  // 1. Diagnostic nudge when Core Technical has insufficient verified MCQs
  if (totals.totalVerifiedMcqsAttempted < 5) {
    pushRec('diagnostic:initial', {
      title: 'Take a Diagnostic Assessment',
      explanation: 'Verify your current conceptual baseline across core subjects to unlock your full Interview Readiness breakdown.',
      priority: 'high',
      subject: 'All Subjects',
      relatedTopicId: null,
      activityType: 'diagnostic',
      link: '/learning?tab=diagnostic',
      estimatedMinutes: 15,
      reason: `Only ${totals.totalVerifiedMcqsAttempted} verified MCQ(s) recorded so far.`,
    });
  }

  // 2. Overdue flashcard revision
  if (totals.overdueFlashcardsCount > 0) {
    pushRec('flashcards:overdue', {
      title: `Complete ${totals.overdueFlashcardsCount} Overdue Flashcard Review${totals.overdueFlashcardsCount > 1 ? 's' : ''}`,
      explanation: 'Overdue SM-2 intervals are actively lowering your Flashcard Retention score.',
      priority: 'high',
      subject: 'Spaced Repetition',
      relatedTopicId: null,
      activityType: 'flashcards',
      link: '/flashcards?mode=review',
      estimatedMinutes: Math.min(25, Math.max(5, totals.overdueFlashcardsCount * 2)),
      reason: `${totals.overdueFlashcardsCount} card(s) have passed their scheduled nextReviewAt date.`,
    });
  }

  // 3. Frequently forgotten flashcards
  if (totals.forgottenFlashcardsCount > 0) {
    pushRec('flashcards:forgotten', {
      title: `Re-drill ${totals.forgottenFlashcardsCount} Frequently Forgotten Card${totals.forgottenFlashcardsCount > 1 ? 's' : ''}`,
      explanation: 'Cards rated "Again" multiple times need targeted active recall.',
      priority: 'high',
      subject: 'Spaced Repetition',
      relatedTopicId: null,
      activityType: 'flashcards',
      link: '/flashcards?mode=review&filter=forgotten',
      estimatedMinutes: Math.min(20, Math.max(5, totals.forgottenFlashcardsCount * 3)),
      reason: `${totals.forgottenFlashcardsCount} card(s) flagged in relearning/high-lapse status.`,
    });
  }

  // 4. Flagged or missing coding problems
  if (totals.codingForReviewCount > 0) {
    pushRec('coding:review', {
      title: 'Revisit Flagged Coding Problems',
      explanation: 'Review problems previously marked "Needs Review" and finalize optimal Big-O implementations.',
      priority: 'high',
      subject: 'DSA & OOP',
      relatedTopicId: null,
      activityType: 'coding',
      link: '/coding',
      estimatedMinutes: 25,
      reason: `${totals.codingForReviewCount} coding problem(s) currently flagged for follow-up review.`,
    });
  } else if (totals.codingSolvedCount < totals.codingTotal) {
    pushRec('coding:solve', {
      title: 'Solve DSA & OOP Coding Challenges',
      explanation: 'Practice canonical coding interview patterns (Two Sum, LRU Cache, Cycle Detection).',
      priority: totals.codingSolvedCount === 0 ? 'high' : 'medium',
      subject: 'DSA',
      relatedTopicId: 'dsa_arrays-and-memory',
      activityType: 'coding',
      link: '/coding',
      estimatedMinutes: 30,
      reason: `${totals.codingSolvedCount}/${totals.codingTotal} coding challenges completed.`,
    });
  }

  // 5. SQL practice gap or weak SQL/DBMS
  const sqlSubj = subjects.find((s) => s.slug === 'sql');
  const dbmsSubj = subjects.find((s) => s.slug === 'dbms');
  if (
    totals.sqlSolvedCount < totals.sqlTotal &&
    (totals.sqlSolvedCount < 2 || sqlSubj?.classification === 'Needs Improvement' || dbmsSubj?.classification === 'Needs Improvement')
  ) {
    pushRec('sql:practice', {
      title: 'Practice Relational SQL Query Drills',
      explanation: 'Strengthen joins, window functions (`DENSE_RANK`), and subqueries using schema challenges.',
      priority: sqlSubj?.classification === 'Needs Improvement' ? 'high' : 'medium',
      subject: 'SQL',
      relatedTopicId: 'sql_joins',
      activityType: 'sql',
      link: '/sql',
      estimatedMinutes: 20,
      reason: `${totals.sqlSolvedCount}/${totals.sqlTotal} SQL challenges solved.`,
    });
  }

  // 6. Weak topics & weak subjects (Needs Improvement first, then Improving)
  const prioritizedSubjects = [...subjects]
    .filter((s) => s.classification === 'Needs Improvement' || s.classification === 'Improving')
    .sort((a, b) => {
      if (a.classification !== b.classification) {
        return a.classification === 'Needs Improvement' ? -1 : 1;
      }
      return (a.compositeScore ?? 50) - (b.compositeScore ?? 50);
    });

  for (const subj of prioritizedSubjects) {
    for (const wt of subj.weakTopics) {
      pushRec(`topic:${wt.topicId}`, {
        title: `Revise ${wt.title}`,
        explanation: `Review core conceptual guide and examples for ${subj.shortTitle}.`,
        priority: subj.classification === 'Needs Improvement' ? 'high' : 'medium',
        subject: subj.shortTitle,
        subjectSlug: subj.slug,
        relatedTopicId: wt.topicId,
        activityType: 'study_guide',
        link: `/topic/${wt.topicId}`,
        estimatedMinutes: wt.estimatedMinutes || 12,
        reason: wt.reasons.join('; '),
      });
    }

    if (subj.classification === 'Needs Improvement') {
      pushRec(`mcq:${subj.slug}`, {
        title: `Attempt ${subj.shortTitle} Timed Assessment`,
        explanation: `Test weak concepts in ${subj.title} under timed conditions to raise verified accuracy.`,
        priority: 'high',
        subject: subj.shortTitle,
        subjectSlug: subj.slug,
        relatedTopicId: subj.incompleteTopics[0]?.id || null,
        activityType: 'assessment',
        link: `/practice/mcqs?mode=assessment&subject=${encodeURIComponent(subj.slug)}`,
        estimatedMinutes: 15,
        reason: subj.classificationReason,
      });
    }
  }

  // 7. Incomplete high-importance study guides in core or weak subjects
  const highYieldTargets = ['oop', 'dsa', 'dbms', 'sql', 'os', 'networks', 'system-design', 'kubernetes'];
  for (const subj of subjects) {
    const isPrioritySubj = subj.classification === 'Needs Improvement' || highYieldTargets.includes(subj.slug);
    if (!isPrioritySubj || subj.classification === 'Strong') continue;
    const highTopic = subj.incompleteTopics.find((t) => t.importance === 'high') || subj.incompleteTopics[0];
    if (highTopic) {
      pushRec(`guide:${highTopic.id}`, {
        title: `Complete Study Guide: ${highTopic.title}`,
        explanation: `Cover foundational ${subj.shortTitle} interview concepts before attempting assessments.`,
        priority: subj.classification === 'Needs Improvement' ? 'medium' : 'low',
        subject: subj.shortTitle,
        subjectSlug: subj.slug,
        relatedTopicId: highTopic.id,
        activityType: 'study_guide',
        link: `/topic/${highTopic.id}`,
        estimatedMinutes: highTopic.estimatedMinutes || 12,
        reason: `Incomplete ${subj.shortTitle} guide (${subj.completedTopics}/${subj.totalTopics} finished).`,
      });
    }
  }

  // 8. Mock interview performance / gap
  if (totals.mockCompletedSessions === 0 || (totals.mockAveragePercent !== null && totals.mockAveragePercent < 70)) {
    pushRec('mock:practice', {
      title: totals.mockCompletedSessions === 0 ? 'Complete Your First Mock Interview' : 'Practice Mock Technical Interview',
      explanation: 'Practice structured verbal/written answers against model evaluation rubrics.',
      priority: totals.mockCompletedSessions === 0 ? 'medium' : 'high',
      subject: 'Mock Interview',
      relatedTopicId: null,
      activityType: 'mock_interview',
      link: '/mock-interview',
      estimatedMinutes: 20,
      reason:
        totals.mockCompletedSessions === 0
          ? 'Mock Interview category (15% weight) currently has Not Enough Data.'
          : `Average mock rubric score is ${totals.mockAveragePercent}% (target >= 75%).`,
    });
  }

  // Sort strictly by priority rank
  const rank = { high: 0, medium: 1, low: 2 };
  recs.sort((a, b) => rank[a.priority] - rank[b.priority]);

  // Also ensure Readiness categories marked Not Enough Data are reflected cleanly if list is short
  if (readiness && recs.length < 4) {
    const coreSubj = subjects.find((s) => s.classification === 'Not Started');
    if (coreSubj && coreSubj.incompleteTopics[0]) {
      pushRec(`start:${coreSubj.slug}`, {
        title: `Start ${coreSubj.shortTitle}: ${coreSubj.incompleteTopics[0].title}`,
        explanation: `Begin exploring ${coreSubj.title} study material.`,
        priority: 'low',
        subject: coreSubj.shortTitle,
        subjectSlug: coreSubj.slug,
        relatedTopicId: coreSubj.incompleteTopics[0].id,
        activityType: 'study_guide',
        link: `/topic/${coreSubj.incompleteTopics[0].id}`,
        estimatedMinutes: coreSubj.incompleteTopics[0].estimatedMinutes || 10,
        reason: 'Subject currently Not Started.',
      });
    }
  }

  return recs.slice(0, maxItems);
}

/**
 * Generates a realistic daily study plan fitting user-selected duration (30, 60, 120, 180 mins),
 * prioritizing overdue revisions & weak subjects, capped cleanly, preserving completed tasks on regeneration.
 */
export function generateDailyStudyPlan({
  durationMinutes = 60,
  profile,
  recommendations = [],
  existingTasks = [],
  focusSubject = 'all',
  preserveCompleted = true,
  now = new Date(),
} = {}) {
  const validDuration = Math.min(240, Math.max(20, Number(durationMinutes) || 60));
  const maxTasks = validDuration <= 30 ? 3 : validDuration <= 60 ? 4 : validDuration <= 120 ? 5 : 6;

  const preservedTasks = [];
  const preservedIds = new Set();
  const preservedTopicIds = new Set();
  let usedMinutes = 0;

  if (preserveCompleted && Array.isArray(existingTasks)) {
    for (const t of existingTasks) {
      if (t.completed) {
        const plainTask = {
          taskId: t.taskId,
          title: t.title,
          category: t.category || 'study_guide',
          subject: t.subject || 'General',
          relatedTopicId: t.relatedTopicId || null,
          link: t.link || '/subjects',
          estimatedMinutes: Number(t.estimatedMinutes) || 15,
          priority: t.priority || 'medium',
          reason: t.reason || '',
          completed: true,
          completedAt: t.completedAt || now.toISOString(),
          actualMinutes: Number(t.actualMinutes) || Number(t.estimatedMinutes) || 15,
        };
        preservedTasks.push(plainTask);
        preservedIds.add(plainTask.taskId);
        if (plainTask.relatedTopicId) preservedTopicIds.add(plainTask.relatedTopicId);
        usedMinutes += plainTask.estimatedMinutes;
      }
    }
  }

  const tasks = [...preservedTasks];
  const candidatePool = [];

  // Optional subject filter boost
  const normalizedFocus = focusSubject && focusSubject !== 'all' ? normalizeSubjectSlug(focusSubject) : null;
  const sortedRecs = [...recommendations].sort((a, b) => {
    if (normalizedFocus) {
      const aMatch = a.subjectSlug === normalizedFocus ? 0 : 1;
      const bMatch = b.subjectSlug === normalizedFocus ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
    }
    return 0;
  });

  for (const r of sortedRecs) {
    if (tasks.length >= maxTasks) break;
    const candidateId = r.id;
    if (preservedIds.has(candidateId) || (r.relatedTopicId && preservedTopicIds.has(r.relatedTopicId))) {
      continue;
    }
    const est = Math.min(40, Math.max(5, Number(r.estimatedMinutes) || 15));
    if (usedMinutes + est <= validDuration + 5 || tasks.length === 0) {
      const taskObj = {
        taskId: candidateId,
        title: r.title,
        category: r.activityType,
        subject: r.subject,
        relatedTopicId: r.relatedTopicId || null,
        link: r.link,
        estimatedMinutes: est,
        priority: r.priority,
        reason: r.reason,
        completed: false,
        completedAt: null,
        actualMinutes: 0,
      };
      tasks.push(taskObj);
      preservedIds.add(candidateId);
      if (r.relatedTopicId) preservedTopicIds.add(r.relatedTopicId);
      usedMinutes += est;
    } else {
      candidatePool.push({ ...r, estimatedMinutes: est });
    }
  }

  // If still room in budget for longer durations (2h/3h), fill cleanly with balanced practice blocks
  const fallbackBlocks = [
    {
      taskId: 'plan_mcqs_mixed',
      title: 'Solve 10 Timed Mixed MCQs',
      category: 'assessment',
      subject: 'All Subjects',
      relatedTopicId: null,
      link: '/practice/mcqs?mode=assessment',
      estimatedMinutes: 15,
      priority: 'medium',
      reason: 'Builds speed and cross-subject recall accuracy.',
    },
    {
      taskId: 'plan_flashcards_daily',
      title: 'Review Daily Spaced-Repetition Deck',
      category: 'flashcards',
      subject: 'Spaced Repetition',
      relatedTopicId: null,
      link: '/flashcards?mode=review',
      estimatedMinutes: 15,
      priority: 'medium',
      reason: 'Strengthens long-term active recall.',
    },
    {
      taskId: 'plan_coding_drill',
      title: 'Complete 1 Coding Problem & Review Complexity',
      category: 'coding',
      subject: 'DSA',
      relatedTopicId: 'dsa_dynamic-programming',
      link: '/coding',
      estimatedMinutes: 25,
      priority: 'medium',
      reason: 'Direct practice toward Coding & DSA (20% readiness weight).',
    },
    {
      taskId: 'plan_sql_drill',
      title: 'Practice 1 SQL Schema Query Problem',
      category: 'sql',
      subject: 'SQL',
      relatedTopicId: 'sql_window-functions',
      link: '/sql',
      estimatedMinutes: 20,
      priority: 'medium',
      reason: 'Directly supports DBMS & SQL Proficiency (15% weight).',
    },
  ];

  // Add incomplete non-mastered topic guides from weakest/unstarted subjects if budget allows
  if (profile?.subjects) {
    for (const s of profile.subjects) {
      if (tasks.length >= maxTasks || usedMinutes >= validDuration - 10) break;
      if (s.classification === 'Strong') continue;
      if (normalizedFocus && s.slug !== normalizedFocus) continue;
      const nextGuide = s.incompleteTopics?.[0];
      if (nextGuide && !preservedTopicIds.has(nextGuide.id)) {
        const gid = `plan_guide_${nextGuide.id}`;
        if (!preservedIds.has(gid) && usedMinutes + nextGuide.estimatedMinutes <= validDuration + 5) {
          tasks.push({
            taskId: gid,
            title: `Study ${s.shortTitle}: ${nextGuide.title}`,
            category: 'study_guide',
            subject: s.shortTitle,
            relatedTopicId: nextGuide.id,
            link: `/topic/${nextGuide.id}`,
            estimatedMinutes: nextGuide.estimatedMinutes || 12,
            priority: s.classification === 'Needs Improvement' ? 'high' : 'low',
            reason: `Incomplete guide in ${s.shortTitle} (${s.classification}).`,
            completed: false,
            completedAt: null,
            actualMinutes: 0,
          });
          preservedIds.add(gid);
          preservedTopicIds.add(nextGuide.id);
          usedMinutes += nextGuide.estimatedMinutes || 12;
        }
      }
    }
  }

  for (const blk of fallbackBlocks) {
    if (tasks.length >= maxTasks || usedMinutes >= validDuration - 5) break;
    if (!preservedIds.has(blk.taskId) && usedMinutes + blk.estimatedMinutes <= validDuration + 10) {
      tasks.push({
        ...blk,
        completed: false,
        completedAt: null,
        actualMinutes: 0,
      });
      preservedIds.add(blk.taskId);
      usedMinutes += blk.estimatedMinutes;
    }
  }

  const completedCount = tasks.filter((t) => t.completed).length;
  const estimatedTotalMinutes = tasks.reduce((s, t) => s + (Number(t.estimatedMinutes) || 0), 0);
  const actualStudyMinutes = tasks.reduce(
    (s, t) => s + (t.completed ? Number(t.actualMinutes) || Number(t.estimatedMinutes) || 0 : 0),
    0
  );

  return {
    planDate: formatIsoDate(now),
    durationMinutes: validDuration,
    tasks,
    completedCount,
    totalTasks: tasks.length,
    completionPercent: tasks.length > 0 ? clampPct((completedCount / tasks.length) * 100) : 0,
    estimatedTotalMinutes,
    actualStudyMinutes,
  };
}

/**
 * Computes real historical activity counts over the past N days and verified assessment trends.
 */
export function computeActivityAndQuizTrends({
  profile,
  activities = [],
  days = 14,
  now = new Date(),
} = {}) {
  const dailyMap = new Map();
  for (let i = days - 1; i >= 0; i -= 1) {
    const dt = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const key = formatIsoDate(dt);
    dailyMap.set(key, {
      date: key,
      total: 0,
      lessons: 0,
      quizzes: 0,
      flashcards: 0,
      codingOrSql: 0,
    });
  }

  for (const act of activities || []) {
    const key = act.activityDate || formatIsoDate(act.createdAt);
    if (!key || !dailyMap.has(key)) continue;
    const bucket = dailyMap.get(key);
    bucket.total += 1;
    if (act.activityType === 'lesson_completed') bucket.lessons += 1;
    else if (act.activityType === 'quiz_completed' || act.activityType === 'question_solved') bucket.quizzes += 1;
    else if (act.activityType === 'flashcard_reviewed') bucket.flashcards += 1;
    else if (act.activityType === 'coding_solved' || act.activityType === 'sql_solved') bucket.codingOrSql += 1;
  }

  return {
    dailyActivitySeries: Array.from(dailyMap.values()),
    verifiedQuizTrend: profile.verifiedQuizTrend || [],
  };
}

/**
 * Evaluates preparation readiness for a target role (and optional company context).
 * Explicitly separates generic role curriculum from company-specific content.
 */
export function evaluateRoleReadiness({
  roleId = 'swe',
  profile,
  company = null,
} = {}) {
  const role = CAREER_ROLES.find((r) => r.id === roleId) || CAREER_ROLES[0];
  const subjMap = new Map(profile.subjects.map((s) => [s.slug, s]));

  const requiredSubjectDetails = [];
  let scoreSum = 0;
  let subjectsWithEvidence = 0;
  const recommendedGuides = [];
  let relevantMcqsTotal = 0;

  for (const slug of role.requiredSubjects) {
    const subj = subjMap.get(slug);
    if (!subj) continue;
    relevantMcqsTotal += subj.mcqsTotal;

    const subjectScore = subj.compositeScore;
    if (subjectScore !== null) {
      scoreSum += subjectScore;
      subjectsWithEvidence += 1;
    }

    requiredSubjectDetails.push({
      slug: subj.slug,
      title: subj.title,
      shortTitle: subj.shortTitle,
      classification: subj.classification,
      compositeScore: subj.compositeScore,
      guideCompletionPercent: subj.guideCompletionPercent,
      mcqAccuracy: subj.mcqAccuracy,
      flashcardMasteryPercent: subj.flashcardMasteryPercent,
    });

    for (const t of (subj.incompleteTopics || []).slice(0, 2)) {
      recommendedGuides.push({
        ...t,
        subject: subj.shortTitle,
        subjectSlug: subj.slug,
      });
    }
  }

  const codingPct =
    role.codingRequired && profile.totals.codingTotal > 0
      ? clampPct((profile.totals.codingSolvedCount / profile.totals.codingTotal) * 100)
      : null;
  const sqlPct =
    role.sqlRequired && profile.totals.sqlTotal > 0
      ? clampPct((profile.totals.sqlSolvedCount / profile.totals.sqlTotal) * 100)
      : null;

  // Compute honest role readiness across required subjects + required coding/SQL weights
  let rolePoints = 0;
  const reqSubjWeight = role.requiredSubjects.length;
  rolePoints += scoreSum; // each required subject worth up to 100
  let denominator = reqSubjWeight * 100;

  if (role.codingRequired) {
    rolePoints += codingPct || 0;
    denominator += 100;
  }
  if (role.sqlRequired) {
    rolePoints += sqlPct || 0;
    denominator += 100;
  }

  const roleReadinessScore = denominator > 0 ? clampPct((rolePoints / denominator) * 100) : 0;

  return {
    role,
    roleReadinessScore,
    subjectsWithEvidence,
    totalRequiredSubjects: role.requiredSubjects.length,
    requiredSubjectDetails,
    recommendedGuides: recommendedGuides.slice(0, 8),
    relevantMcqsTotal,
    codingSummary: role.codingRequired
      ? {
          required: true,
          solved: profile.totals.codingSolvedCount,
          total: profile.totals.codingTotal,
          percent: codingPct,
        }
      : { required: false },
    sqlSummary: role.sqlRequired
      ? {
          required: true,
          solved: profile.totals.sqlSolvedCount,
          total: profile.totals.sqlTotal,
          percent: sqlPct,
        }
      : { required: false },
    companyContext: company
      ? {
          id: company.id,
          name: company.name,
          tier: company.tier,
          hiringProcessNote: company.hiringProcessNote,
          rounds: company.rounds || [],
          preparationTips: company.preparationTips || [],
          questions: company.questions || [],
        }
      : null,
  };
}
