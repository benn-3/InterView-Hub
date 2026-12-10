import { body, param, query, validationResult } from 'express-validator';

/**
 * Middleware to check validation results and respond with formatted errors.
 */
export const validate = (validations) => {
  return async (req, res, next) => {
    for (const validation of validations) {
      const result = await validation.run(req);
      if (result.errors.length) break;
    }

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array().map((e) => ({
        field: e.path,
        message: e.msg,
      })),
    });
  };
};

/**
 * Auth validators
 */
export const validateGoogleAuth = validate([
  body('idToken')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('idToken is required and must be a valid string'),
]);

/**
 * User preferences validators
 */
export const validatePreferences = validate([
  body('theme')
    .optional()
    .isString()
    .isIn(['dark', 'light'])
    .withMessage('Invalid theme value. Allowed: "dark", "light"'),
  body('dailyGoalTopics')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('dailyGoalTopics must be a number between 1 and 50'),
  body('dailyGoalQuestions')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('dailyGoalQuestions must be a number between 1 and 100'),
]);

/**
 * Quiz session, attempt & history validators
 */
export const validateStartQuizSession = validate([
  body('submissionId')
    .isString()
    .trim()
    .isLength({ min: 8, max: 128 })
    .withMessage('submissionId must be a string between 8 and 128 characters'),
  body('subject')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('subject is required'),
  body('mode')
    .optional()
    .isString()
    .isIn(['assessment', 'timed'])
    .withMessage('mode must be one of: assessment, timed'),
  body('difficultyFilter')
    .optional()
    .isString()
    .isIn(['all', 'easy', 'medium', 'hard'])
    .withMessage('difficultyFilter must be one of: all, easy, medium, hard'),
  body('timeLimitSeconds')
    .optional()
    .isInt({ min: 0, max: 7200 })
    .withMessage('timeLimitSeconds must be between 0 and 7200'),
  body('questionIds')
    .isArray({ min: 1, max: 50 })
    .withMessage('questionIds must be a non-empty array of up to 50 question IDs'),
]);

export const validateQuizAttempt = validate([
  body('submissionId')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 8, max: 128 })
    .withMessage('submissionId must be between 8 and 128 characters'),
  body('quizId')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('quizId must be a non-empty string'),
  body('subject')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('subject is required'),
  body('mode')
    .optional()
    .isString()
    .isIn(['practice', 'assessment', 'timed'])
    .withMessage('mode must be one of: practice, assessment, timed'),
  body('difficultyFilter')
    .optional()
    .isString()
    .isIn(['all', 'easy', 'medium', 'hard'])
    .withMessage('difficultyFilter must be one of: all, easy, medium, hard'),
  body('timeLimitSeconds')
    .optional()
    .isInt({ min: 0, max: 7200 })
    .withMessage('timeLimitSeconds must be between 0 and 7200'),
  body('startedAt')
    .optional()
    .isISO8601()
    .withMessage('startedAt must be a valid ISO 8601 timestamp'),
  body('timedOut')
    .optional()
    .isBoolean()
    .withMessage('timedOut must be a boolean'),
  body('questionIds')
    .optional()
    .isArray({ max: 50 })
    .withMessage('questionIds must be an array of up to 50 IDs'),
  body('totalQuestions')
    .isInt({ min: 1 })
    .withMessage('totalQuestions must be an integer greater than 0'),
  body('correctAnswers')
    .optional()
    .isInt({ min: 0 })
    .withMessage('correctAnswers must be a non-negative integer'),
  body('durationSeconds')
    .optional()
    .isInt({ min: 0 })
    .withMessage('durationSeconds must be a non-negative integer'),
  body('answers')
    .optional()
    .isArray()
    .withMessage('answers must be an array'),
  body('answers.*.questionId')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Each answer must include a non-empty questionId'),
  body('answers.*.selectedOption')
    .optional()
    .isInt({ min: -1 })
    .withMessage('Each answer selectedOption must be an integer'),
]);

export const validateQuizAttemptParam = validate([
  param('attemptId')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('attemptId is required'),
]);

export const validateQuizHistoryQuery = validate([
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('limit must be between 1 and 50'),
  query('subject')
    .optional()
    .isString()
    .trim(),
]);

/**
 * Progress & activity validators
 */
export const validateLessonParam = validate([
  param('lessonId')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('lessonId is required'),
]);

export const validateSyncProgress = validate([
  body('completedLessonIds').optional().isArray().withMessage('completedLessonIds must be an array'),
  body('bookmarkedLessonIds').optional().isArray().withMessage('bookmarkedLessonIds must be an array'),
  body('bookmarkedQuestionIds').optional().isArray().withMessage('bookmarkedQuestionIds must be an array'),
  body('codingSolvedIds').optional().isArray().withMessage('codingSolvedIds must be an array'),
  body('codingForReviewIds').optional().isArray().withMessage('codingForReviewIds must be an array'),
  body('codingNotes').optional().isObject().withMessage('codingNotes must be an object'),
  body('sqlSolvedIds').optional().isArray().withMessage('sqlSolvedIds must be an array'),
  body('sqlSavedQueries').optional().isObject().withMessage('sqlSavedQueries must be an object'),
  body('flashcardProgress').optional().isObject().withMessage('flashcardProgress must be an object'),
  body('lastVisitedLessonId').optional({ values: 'null' }).isString(),
]);

export const validateBookmark = validate([
  body('contentId')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('contentId is required'),
  body('type')
    .optional()
    .isString()
    .isIn(['lesson', 'question', 'flashcard'])
    .withMessage('type must be one of: lesson, question, flashcard'),
]);

export const validateBookmarkParam = validate([
  param('contentId')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('contentId is required'),
]);

export const validateFlashcardStatus = validate([
  param('flashcardId')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('flashcardId is required'),
  body('status')
    .isString()
    .isIn(['known', 'revision', 'reset'])
    .withMessage('status must be one of: known, revision, reset'),
]);

export const validateStudyActivity = validate([
  body('activityType')
    .isString()
    .isIn([
      'lesson_completed',
      'quiz_completed',
      'question_solved',
      'coding_solved',
      'sql_solved',
      'flashcard_reviewed',
    ])
    .withMessage('Invalid activityType'),
  body('contentId')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('contentId is required and must be a string'),
  body('subject').optional().isString(),
  body('metadata').optional().isObject(),
  body('timeZone').optional().isString(),
]);

export const validateCodingStatus = validate([
  param('problemId')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('problemId is required'),
  body('status')
    .optional({ values: 'null' })
    .isIn(['solved', 'review', 'unsolved'])
    .withMessage('status must be one of: solved, review, unsolved'),
  body('note')
    .optional({ values: 'null' })
    .isString()
    .isLength({ max: 5000 })
    .withMessage('note must be a string under 5000 characters'),
  body('timeZone').optional().isString(),
]);

export const validateSqlSolved = validate([
  param('problemId')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('problemId is required'),
  body('query')
    .optional({ values: 'null' })
    .isString()
    .isLength({ max: 10000 })
    .withMessage('query must be a string under 10000 characters'),
  body('timeZone').optional().isString(),
]);

/**
 * Spaced-repetition flashcard review & session validators
 */
export const validateFlashcardReviewSubmission = validate([
  body('flashcardId')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('flashcardId is required'),
  body('rating')
    .isString()
    .isIn(['again', 'hard', 'good', 'easy'])
    .withMessage('rating must be one of: again, hard, good, easy'),
  body('clientEventId')
    .optional({ values: 'null' })
    .isString()
    .trim()
    .isLength({ min: 6, max: 128 })
    .withMessage('clientEventId must be between 6 and 128 characters'),
  body('sessionId')
    .optional({ values: 'null' })
    .isString()
    .trim(),
  body('timeZone').optional().isString(),
]);

export const validateFlashcardSync = validate([
  body('events')
    .optional()
    .isArray({ max: 500 })
    .withMessage('events must be an array of up to 500 review events'),
  body('events.*.flashcardId')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Each event requires flashcardId'),
  body('events.*.rating')
    .isString()
    .isIn(['again', 'hard', 'good', 'easy'])
    .withMessage('Each event rating must be one of: again, hard, good, easy'),
  body('events.*.clientEventId')
    .isString()
    .trim()
    .isLength({ min: 6, max: 128 })
    .withMessage('Each sync event requires a valid clientEventId'),
  body('legacyProgress')
    .optional()
    .isObject(),
  body('timeZone').optional().isString(),
]);

export const validateFlashcardSessionCreate = validate([
  body('sessionId')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 6, max: 128 })
    .withMessage('sessionId must be between 6 and 128 characters'),
  body('subject').optional().isString().trim(),
  body('topicId').optional().isString().trim(),
  body('mode')
    .optional()
    .isIn(['due', 'due_only', 'forgotten', 'all'])
    .withMessage('mode must be one of: due, due_only, forgotten, all'),
  body('cardIds')
    .isArray({ min: 1, max: 250 })
    .withMessage('cardIds must be a non-empty array of flashcard IDs'),
]);

export const validateFlashcardSessionUpdate = validate([
  param('sessionId')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('sessionId is required'),
  body('status')
    .optional()
    .isIn(['in_progress', 'paused', 'completed'])
    .withMessage('status must be one of: in_progress, paused, completed'),
  body('currentIndex')
    .optional()
    .isInt({ min: 0, max: 250 })
    .withMessage('currentIndex must be a non-negative integer'),
  body('completedCardIds')
    .optional()
    .isArray({ max: 250 }),
]);

/**
 * Personalized learning, study plan & diagnostic assessment validators
 */
export const validateGenerateStudyPlan = validate([
  body('durationMinutes')
    .optional()
    .isInt({ min: 20, max: 240 })
    .withMessage('durationMinutes must be between 20 and 240'),
  body('focusSubject').optional().isString().trim(),
  body('preserveCompleted').optional().isBoolean(),
  body('timeZone').optional().isString(),
]);

export const validateStudyPlanTaskUpdate = validate([
  param('taskId')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('taskId is required'),
  body('completed').isBoolean().withMessage('completed must be boolean'),
  body('actualMinutes')
    .optional({ values: 'null' })
    .isInt({ min: 0, max: 300 })
    .withMessage('actualMinutes must be between 0 and 300'),
  body('timeZone').optional().isString(),
]);

export const validateDiagnosticStart = validate([
  body('subjects')
    .optional()
    .isArray({ max: 22 })
    .withMessage('subjects must be an array of canonical subject slugs'),
  body('difficulty')
    .optional()
    .isString()
    .isIn(['all', 'easy', 'medium', 'hard'])
    .withMessage('difficulty must be one of: all, easy, medium, hard'),
  body('questionCount')
    .optional()
    .isInt({ min: 5, max: 20 })
    .withMessage('questionCount must be between 5 and 20'),
  body('submissionId')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 6, max: 128 }),
]);
