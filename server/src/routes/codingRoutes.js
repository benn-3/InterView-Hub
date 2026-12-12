import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  listCodingProblems,
  getCodingProblemDetail,
  executeCodingSample,
  submitCodingSolution,
  startCodingInterview,
  listCodingInterviews,
  getCodingInterview,
  updateCodingInterview,
  getCodingAnalytics,
} from '../controllers/codingController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  validateCodingExecuteOrSubmit,
  validateStartCodingInterview,
  validateUpdateCodingInterview,
  validateCodingSessionParam,
  validatePagination,
} from '../validators/index.js';

const router = express.Router();

// Dedicated rate limiter specifically for code execution/submission endpoints
const codingExecuteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  message: {
    success: false,
    error: 'Too many code execution requests. Please wait before running more tests.',
  },
});

router.use(requireAuth);

router.get('/problems', listCodingProblems);
router.get('/problems/:problemId', getCodingProblemDetail);
router.post('/execute', codingExecuteLimiter, validateCodingExecuteOrSubmit, executeCodingSample);
router.post('/submit', codingExecuteLimiter, validateCodingExecuteOrSubmit, submitCodingSolution);

router.post('/interviews', validateStartCodingInterview, startCodingInterview);
router.get('/interviews', validatePagination, listCodingInterviews);
router.get('/interviews/:sessionId', validateCodingSessionParam, getCodingInterview);
router.patch('/interviews/:sessionId', validateUpdateCodingInterview, updateCodingInterview);

router.get('/analytics', getCodingAnalytics);

export default router;
