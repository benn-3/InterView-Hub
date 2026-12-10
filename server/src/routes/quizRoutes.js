import { Router } from 'express';
import {
  startAssessmentSession,
  saveQuizAttempt,
  getQuizHistory,
  getQuizAttemptById,
  getQuizAnalytics,
} from '../controllers/quizController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  validateStartQuizSession,
  validateQuizAttempt,
  validateQuizAttemptParam,
  validateQuizHistoryQuery,
} from '../validators/index.js';

const router = Router();

router.use(requireAuth);

router.post('/sessions', validateStartQuizSession, startAssessmentSession);
router.get('/history', validateQuizHistoryQuery, getQuizHistory);
router.get('/analytics', getQuizAnalytics);
router.get('/attempts/:attemptId', validateQuizAttemptParam, getQuizAttemptById);
router.post('/attempts', validateQuizAttempt, saveQuizAttempt);

export default router;
