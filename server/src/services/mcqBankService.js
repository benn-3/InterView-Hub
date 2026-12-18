import { canonicalMcqsData } from '../../../shared/data/mcqBank.js';

// Build an immutable answer-key & metadata lookup Map keyed by canonical question ID
const answerKeyMap = new Map();
for (const q of canonicalMcqsData) {
  answerKeyMap.set(q.id, Object.freeze({
    id: q.id,
    subject: q.subject,
    difficulty: q.difficulty || 'medium',
    answer: q.answer,
    explanation: q.explanation || '',
    optionsCount: Array.isArray(q.options) ? q.options.length : 0,
    relatedTopicId: q.relatedTopicId || null,
  }));
}

/**
 * Retrieve authoritative answer key and metadata for a question ID.
 * Returns null if the question ID is unknown.
 */
export function getMcqAnswerKey(questionId) {
  if (!questionId || typeof questionId !== 'string') return null;
  return answerKeyMap.get(questionId) || null;
}

/**
 * Total number of questions in the canonical bank.
 */
export function getMcqBankSize() {
  return answerKeyMap.size;
}

export function getMcqPostSubmissionDetails(questionId) {
  const keyEntry = getMcqAnswerKey(questionId);
  if (!keyEntry) return null;
  return {
    correctOption: keyEntry.answer,
    explanation: keyEntry.explanation || '',
  };
}

export function upsertMcqBankItem(item) {
  if (!item?.itemId) return;
  if (item.isDeleted || item.status !== 'published') {
    answerKeyMap.delete(item.itemId);
    return;
  }
  answerKeyMap.set(
    item.itemId,
    Object.freeze({
      id: item.itemId,
      subject: item.subject,
      difficulty: item.difficulty || 'medium',
      answer: Number(item.answer),
      explanation: item.explanation || '',
      optionsCount: Array.isArray(item.options) ? item.options.length : 0,
      relatedTopicId: item.relatedTopicId || null,
    })
  );
}

export function replaceMcqBankFromDb(publishedDocs = []) {
  answerKeyMap.clear();
  for (const doc of publishedDocs) {
    upsertMcqBankItem(doc);
  }
}

/**
 * Validates and deduplicates an ordered list of question IDs against the canonical bank.
 */
export function validateQuestionIdSet(questionIds = []) {
  if (!Array.isArray(questionIds)) {
    return { validIds: [], unknownIds: [] };
  }
  const seen = new Set();
  const validIds = [];
  const unknownIds = [];

  for (const rawId of questionIds) {
    const id = String(rawId || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    if (answerKeyMap.has(id)) {
      validIds.push(id);
    } else {
      unknownIds.push(id);
    }
  }

  return { validIds, unknownIds };
}

/**
 * Authoritatively grade a quiz submission using the server's canonical answer key.
 * - Client-supplied `correctAnswers`, `isCorrect`, and `scorePercentage` are NEVER trusted.
 * - Duplicate questionIds in the same submission are deduplicated (latest valid selection wins).
 * - If `expectedQuestionIds` is provided (from server QuizSession or validated assessment set),
 *   any injected extra questionIds outside that set are rejected/ignored, and unanswered questions
 *   in `expectedQuestionIds` are explicitly accounted for in the denominator.
 * - Unknown question IDs never receive client-asserted credit (always graded false).
 */
export function gradeQuizAnswers(
  submittedAnswers = [],
  fallbackSubject = 'General',
  expectedQuestionIds = null
) {
  const answersList = Array.isArray(submittedAnswers) ? submittedAnswers : [];

  // Deduplicate submitted answers by questionId
  const dedupedById = new Map();
  const duplicateQuestionIds = [];
  const anonymousEntries = [];

  for (const item of answersList) {
    const questionId = String(item?.questionId || '').trim();
    if (!questionId) {
      anonymousEntries.push(item);
      continue;
    }
    if (dedupedById.has(questionId)) {
      duplicateQuestionIds.push(questionId);
    }
    dedupedById.set(questionId, item);
  }

  // Determine authoritative question set
  const hasExpectedSet = Array.isArray(expectedQuestionIds) && expectedQuestionIds.length > 0;
  const rejectedQuestionIds = [];
  let orderedEntries = [];

  if (hasExpectedSet) {
    const expectedSet = new Set(expectedQuestionIds.map((id) => String(id).trim()).filter(Boolean));
    for (const qId of dedupedById.keys()) {
      if (!expectedSet.has(qId)) {
        rejectedQuestionIds.push(qId);
      }
    }
    orderedEntries = Array.from(expectedSet).map((qId) => {
      const sub = dedupedById.get(qId);
      return sub ? { ...sub, questionId: qId } : { questionId: qId, selectedOption: -1, __unanswered: true };
    });
  } else {
    orderedEntries = [...dedupedById.values(), ...anonymousEntries];
  }

  if (orderedEntries.length === 0) {
    return {
      gradedAnswers: [],
      totalQuestions: 0,
      correctAnswers: 0,
      unansweredCount: 0,
      verifiedCount: 0,
      duplicateQuestionIds,
      rejectedQuestionIds,
      unknownQuestionIds: [],
      gradingStatus: 'unverified',
    };
  }

  let correctAnswers = 0;
  let unansweredCount = 0;
  let verifiedCount = 0;
  const unknownQuestionIds = [];

  const gradedAnswers = orderedEntries.map((item) => {
    const questionId = String(item?.questionId || '').trim();
    const rawSelected = item?.selectedOption;
    const selectedOption =
      rawSelected === null || rawSelected === undefined ? -1 : Number(rawSelected);
    const isUnanswered = Boolean(item?.__unanswered) || !Number.isInteger(selectedOption) || selectedOption < 0;
    const keyEntry = getMcqAnswerKey(questionId);

    if (!keyEntry) {
      if (questionId) unknownQuestionIds.push(questionId);
      if (isUnanswered) unansweredCount += 1;
      return {
        questionId: questionId || 'unknown',
        selectedOption: isUnanswered ? -1 : selectedOption,
        isCorrect: false,
        isUnanswered,
        subject: String(fallbackSubject || 'General'),
        difficulty: 'unknown',
        verified: false,
      };
    }

    verifiedCount += 1;
    if (isUnanswered) {
      unansweredCount += 1;
    }

    const isValidOption =
      !isUnanswered &&
      Number.isInteger(selectedOption) &&
      selectedOption >= 0 &&
      selectedOption < keyEntry.optionsCount;
    const isCorrect = isValidOption && selectedOption === keyEntry.answer;

    if (isCorrect) {
      correctAnswers += 1;
    }

    return {
      questionId: keyEntry.id,
      selectedOption: isUnanswered ? -1 : selectedOption,
      correctOption: keyEntry.answer,
      isCorrect,
      isUnanswered,
      subject: keyEntry.subject,
      difficulty: keyEntry.difficulty,
      explanation: keyEntry.explanation || '',
      verified: true,
    };
  });

  let gradingStatus = 'unverified';
  if (gradedAnswers.length > 0 && verifiedCount === gradedAnswers.length) {
    gradingStatus = 'verified';
  } else if (verifiedCount > 0) {
    gradingStatus = 'partial';
  }

  return {
    gradedAnswers,
    totalQuestions: gradedAnswers.length,
    correctAnswers,
    unansweredCount,
    verifiedCount,
    duplicateQuestionIds,
    rejectedQuestionIds,
    unknownQuestionIds,
    gradingStatus,
  };
}
