/**
 * Pure Assessment Engine Utilities
 * Handles question filtering, Fisher-Yates randomization, option-index preservation,
 * wall-clock timer helpers, and offline local evaluation fallback.
 */

export function generateSubmissionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `sub_${crypto.randomUUID()}`;
  }
  return `sub_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

export function shuffleArray(items, rng = Math.random) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Prepares display options for a single MCQ while preserving the canonical `originalIndex`
 * so server-side grading always receives the authoritative canonical option index (0..3).
 */
export function prepareQuestionOptions(question, randomizeOptions = false, rng = Math.random) {
  const baseOptions = (question.options || []).map((text, idx) => ({
    text,
    originalIndex: idx,
  }));

  const displayOptions = randomizeOptions ? shuffleArray(baseOptions, rng) : baseOptions;
  return {
    ...question,
    displayOptions,
  };
}

/**
 * Builds an active assessment session from the canonical MCQ bank.
 */
export function buildAssessmentSession({
  questions = [],
  subjectSlug = 'all',
  difficulty = 'all',
  count = 10,
  randomizeQuestions = true,
  randomizeOptions = true,
  secondsPerQuestion = 0,
  matchesSubjectFn,
  rng = Math.random,
}) {
  const filtered = questions.filter((q) => {
    if (subjectSlug !== 'all') {
      const matched = matchesSubjectFn
        ? matchesSubjectFn(q.subject, subjectSlug)
        : String(q.subject || '').toLowerCase() === String(subjectSlug).toLowerCase();
      if (!matched) return false;
    }
    if (difficulty !== 'all' && String(q.difficulty || '').toLowerCase() !== difficulty.toLowerCase()) {
      return false;
    }
    return true;
  });

  const ordered = randomizeQuestions ? shuffleArray(filtered, rng) : filtered;
  const targetCount = Math.min(Math.max(1, Number(count) || 10), ordered.length);
  const selected = ordered
    .slice(0, targetCount)
    .map((q) => prepareQuestionOptions(q, randomizeOptions, rng));

  const perQ = Math.max(0, Number(secondsPerQuestion) || 0);
  const timeLimitSeconds = perQ > 0 ? selected.length * perQ : 0;

  return {
    questions: selected,
    totalQuestions: selected.length,
    timeLimitSeconds,
    secondsPerQuestion: perQ,
  };
}

/**
 * Computes remaining seconds from an absolute expiration timestamp (ms).
 */
export function computeRemainingSeconds(expiresAtMs, nowMs = Date.now()) {
  if (!expiresAtMs) return 0;
  return Math.max(0, Math.ceil((expiresAtMs - nowMs) / 1000));
}

/**
 * Computes elapsed seconds from an ISO or millisecond start timestamp.
 */
export function computeElapsedSeconds(startedAt, nowMs = Date.now()) {
  if (!startedAt) return 0;
  const startMs = typeof startedAt === 'number' ? startedAt : Date.parse(startedAt);
  if (Number.isNaN(startMs)) return 0;
  return Math.max(0, Math.round((nowMs - startMs) / 1000));
}

/**
 * Formats seconds into MM:SS.
 */
export function formatTimer(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Builds a complete question-by-question review summary.
 * When `serverAttempt` is provided (online server-verified grading), uses server-computed
 * `correctAnswers`, `scorePercentage`, and `answers[].isCorrect` as authoritative.
 * Otherwise marks `isServerVerified: false` for transparent offline/local preview.
 */
export function buildAssessmentResults({
  sessionQuestions = [],
  selections = {},
  durationSeconds = 0,
  timedOut = false,
  serverAttempt = null,
}) {
  const serverAnswersMap = new Map();
  if (serverAttempt && Array.isArray(serverAttempt.answers)) {
    for (const a of serverAttempt.answers) {
      serverAnswersMap.set(a.questionId, a);
    }
  }

  let localCorrect = 0;
  let answeredCount = 0;
  let unansweredCount = 0;

  const reviewItems = sessionQuestions.map((q) => {
    const rawSel = selections[q.id];
    const selectedOriginalIndex =
      rawSel !== undefined && rawSel !== null && Number(rawSel) >= 0 ? Number(rawSel) : null;
    const serverAns = serverAnswersMap.get(q.id);
    const isUnanswered = serverAns
      ? Boolean(serverAns.isUnanswered || serverAns.selectedOption < 0)
      : selectedOriginalIndex === null;

    if (isUnanswered) {
      unansweredCount += 1;
    } else {
      answeredCount += 1;
    }

    const effectiveCorrectIdx =
      serverAns && serverAns.correctOption !== undefined && serverAns.correctOption !== null
        ? Number(serverAns.correctOption)
        : typeof q.answer === 'number'
          ? q.answer
          : null;
    const isCorrect = serverAns
      ? Boolean(serverAns.isCorrect)
      : !isUnanswered && effectiveCorrectIdx !== null && selectedOriginalIndex === effectiveCorrectIdx;

    if (isCorrect) {
      localCorrect += 1;
    }

    const effectiveSelectedIdx = serverAns && !isUnanswered ? serverAns.selectedOption : selectedOriginalIndex;
    const selectedText =
      !isUnanswered && effectiveSelectedIdx !== null
        ? q.options?.[effectiveSelectedIdx] ?? null
        : null;
    const correctText =
      effectiveCorrectIdx !== null && effectiveCorrectIdx !== undefined
        ? q.options?.[effectiveCorrectIdx] ?? ''
        : 'Pending server verification';

    return {
      questionId: q.id,
      subject: q.subject,
      difficulty: q.difficulty,
      question: q.question,
      options: q.options,
      displayOptions: q.displayOptions,
      selectedOriginalIndex: effectiveSelectedIdx,
      selectedText,
      correctOriginalIndex: effectiveCorrectIdx,
      correctText,
      isCorrect,
      isUnanswered,
      explanation: serverAns?.explanation ?? q.explanation ?? '',
      relatedTopicId: q.relatedTopicId || null,
    };
  });

  const isServerVerified = Boolean(serverAttempt && serverAttempt.gradingStatus !== 'unverified');
  const totalQuestions = serverAttempt?.totalQuestions ?? sessionQuestions.length;
  const correctCount = serverAttempt ? serverAttempt.correctAnswers : localCorrect;
  const incorrectCount = Math.max(0, answeredCount - correctCount);
  const scorePercentage = serverAttempt
    ? serverAttempt.scorePercentage
    : totalQuestions > 0
      ? Math.round((correctCount / totalQuestions) * 100)
      : 0;

  return {
    totalQuestions,
    answeredCount,
    unansweredCount,
    correctCount,
    incorrectCount,
    scorePercentage,
    durationSeconds: serverAttempt?.durationSeconds ?? durationSeconds,
    timedOut: serverAttempt?.timedOut ?? timedOut,
    isTimed: serverAttempt ? Boolean(serverAttempt.isTimed) : false,
    isServerVerified,
    gradingStatus: serverAttempt?.gradingStatus || 'offline_local',
    attemptId: serverAttempt?.id || null,
    submissionId: serverAttempt?.submissionId || null,
    reviewItems,
  };
}
