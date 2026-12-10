import { Router } from 'express';
import {
  getDueFlashcards,
  getFlashcardStats,
  getFlashcardSubjectPerformance,
  submitFlashcardReview,
  syncFlashcardReviews,
  getFlashcardHistory,
  getActiveSession,
  startFlashcardSession,
  updateFlashcardSessionState,
} from '../controllers/flashcardController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  validateFlashcardReviewSubmission,
  validateFlashcardSync,
  validateFlashcardSessionCreate,
  validateFlashcardSessionUpdate,
} from '../validators/index.js';

const router = Router();

router.use(requireAuth);

router.get('/due', getDueFlashcards);
router.get('/stats', getFlashcardStats);
router.get('/subjects', getFlashcardSubjectPerformance);
router.get('/history', getFlashcardHistory);
router.post('/reviews', validateFlashcardReviewSubmission, submitFlashcardReview);
router.post('/sync', validateFlashcardSync, syncFlashcardReviews);

router.get('/sessions/active', getActiveSession);
router.post('/sessions', validateFlashcardSessionCreate, startFlashcardSession);
router.patch('/sessions/:sessionId', validateFlashcardSessionUpdate, updateFlashcardSessionState);

export default router;
