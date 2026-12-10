import { Router } from 'express';
import {
  getProgress,
  syncProgress,
  completeLesson,
  uncompleteLesson,
  addBookmark,
  removeBookmark,
  clearAllBookmarks,
  updateFlashcardStatus,
  recordStudyActivity,
  getDashboardStats,
  updateCodingStatus,
  markSqlSolved,
  saveMockInterviewProgress,
  resetUserProgress,
} from '../controllers/progressController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  validateSyncProgress,
  validateLessonParam,
  validateBookmark,
  validateBookmarkParam,
  validateFlashcardStatus,
  validateStudyActivity,
  validateCodingStatus,
  validateSqlSolved,
} from '../validators/index.js';

const router = Router();

router.use(requireAuth);

router.get('/', getProgress);
router.put('/', validateSyncProgress, syncProgress);
router.delete('/', resetUserProgress);

router.get('/dashboard', getDashboardStats);
router.post('/activity', validateStudyActivity, recordStudyActivity);

router.post('/lessons/:lessonId/complete', validateLessonParam, completeLesson);
router.post('/lessons/:lessonId/uncomplete', validateLessonParam, uncompleteLesson);

router.post('/bookmarks', validateBookmark, addBookmark);
router.delete('/bookmarks', clearAllBookmarks);
router.delete('/bookmarks/:contentId', validateBookmarkParam, removeBookmark);

router.put('/flashcards/:flashcardId', validateFlashcardStatus, updateFlashcardStatus);
router.put('/coding/:problemId', validateCodingStatus, updateCodingStatus);
router.put('/sql/:problemId', validateSqlSolved, markSqlSolved);
router.post('/mock', saveMockInterviewProgress);

export default router;