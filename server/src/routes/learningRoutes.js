import { Router } from 'express';
import {
  getLearningProfile,
  getInterviewReadiness,
  getPersonalizedRecommendations,
  getDailyPlan,
  createOrRegeneratePlan,
  updateDailyPlanTask,
  getLearningAnalytics,
  getRolePreparation,
  createDiagnosticAssessment,
  getPublishedLearningContent,
  getPublishedLearningContentItem,
} from '../controllers/learningController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  validateGenerateStudyPlan,
  validateStudyPlanTaskUpdate,
  validateDiagnosticStart,
  validateContentEntityParam,
  validateContentItemParam,
} from '../validators/index.js';

const router = Router();

router.use(requireAuth);

router.get('/profile', getLearningProfile);
router.get('/readiness', getInterviewReadiness);
router.get('/recommendations', getPersonalizedRecommendations);
router.get('/plan', getDailyPlan);
router.post('/plan', validateGenerateStudyPlan, createOrRegeneratePlan);
router.patch('/plan/tasks/:taskId', validateStudyPlanTaskUpdate, updateDailyPlanTask);
router.get('/analytics', getLearningAnalytics);
router.get('/roles/:roleId', getRolePreparation);
router.post('/diagnostic', validateDiagnosticStart, createDiagnosticAssessment);
router.get('/published-content/:entityType', validateContentEntityParam, getPublishedLearningContent);
router.get(
  '/published-content/:entityType/:itemId',
  validateContentItemParam,
  getPublishedLearningContentItem
);

export default router;
