import express from 'express';
import {
  startInterviewSession,
  listInterviewSessions,
  getInterviewSession,
  submitInterviewAnswer,
  evaluateOrSkipQuestion,
  submitFollowUpAnswer,
  updateInterviewStatus,
  getInterviewAnalytics,
} from '../controllers/interviewController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  validateCreateInterviewSession,
  validateInterviewSessionParam,
  validateSubmitInterviewAnswer,
  validateSubmitInterviewFollowUp,
  validateUpdateInterviewStatus,
  validatePagination,
} from '../validators/index.js';

const router = express.Router();

// All AI mock interview endpoints require authentication and enforce user ownership
router.use(requireAuth);

router.get('/analytics', getInterviewAnalytics);
router.post('/sessions', validateCreateInterviewSession, startInterviewSession);
router.get('/sessions', validatePagination, listInterviewSessions);
router.get(
  '/sessions/:sessionId',
  validateInterviewSessionParam,
  getInterviewSession
);
router.post(
  '/sessions/:sessionId/answers',
  validateSubmitInterviewAnswer,
  submitInterviewAnswer
);
router.post(
  '/sessions/:sessionId/evaluate',
  validateSubmitInterviewAnswer,
  evaluateOrSkipQuestion
);
router.post(
  '/sessions/:sessionId/follow-up',
  validateSubmitInterviewFollowUp,
  submitFollowUpAnswer
);
router.patch(
  '/sessions/:sessionId/status',
  validateUpdateInterviewStatus,
  updateInterviewStatus
);

export default router;
