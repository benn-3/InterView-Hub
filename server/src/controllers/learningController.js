import { dataService } from '../services/dataService.js';
import {
  listStudentPublishedContent,
  getStudentPublishedContentItem,
} from '../services/contentManagementService.js';
import { getCalendarDate } from '../services/streakService.js';
import { computeAuthoritativeLearningState } from '../services/learningDataAggregator.js';
import {
  generateDailyStudyPlan,
  evaluateRoleReadiness,
} from '../../../shared/utils/readinessEngine.js';
import {
  CAREER_ROLES,
  normalizeSubjectSlug,
} from '../../../shared/data/curriculumCatalog.js';
import { canonicalMcqsData } from '../../../shared/data/mcqBank.js';
import { getCompanyById } from '../../../client/src/data/companiesData.js';
import { interviewQuestionsData } from '../../../client/src/data/interviewQuestions.js';

function serializePlan(plan) {
  if (!plan) return null;
  return {
    id: plan._id ? plan._id.toString() : null,
    planDate: plan.planDate,
    durationMinutes: plan.durationMinutes,
    focusSubject: plan.focusSubject || 'all',
    tasks: plan.tasks || [],
    completedCount: plan.completedCount || 0,
    totalTasks: plan.totalTasks ?? (plan.tasks || []).length,
    completionPercent: plan.completionPercent || 0,
    estimatedTotalMinutes: plan.estimatedTotalMinutes || 0,
    actualStudyMinutes: plan.actualStudyMinutes || 0,
    regeneratedCount: plan.regeneratedCount || 0,
    updatedAt: plan.updatedAt,
  };
}

/**
 * GET /api/learning/profile
 */
export async function getLearningProfile(req, res, next) {
  try {
    const timeZone = req.query?.timeZone || 'UTC';
    const state = await computeAuthoritativeLearningState(req.user, { timeZone });
    return res.status(200).json({
      success: true,
      profile: state.profile,
      weeklyTargets: state.weeklyTargets,
      learningPrefs: state.learningPrefs,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/learning/readiness
 */
export async function getInterviewReadiness(req, res, next) {
  try {
    const timeZone = req.query?.timeZone || 'UTC';
    const state = await computeAuthoritativeLearningState(req.user, { timeZone });
    return res.status(200).json({
      success: true,
      readiness: state.readiness,
      countsByClassification: state.profile.countsByClassification,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/learning/recommendations
 */
export async function getPersonalizedRecommendations(req, res, next) {
  try {
    const timeZone = req.query?.timeZone || 'UTC';
    const state = await computeAuthoritativeLearningState(req.user, { timeZone });
    return res.status(200).json({
      success: true,
      recommendations: state.recommendations,
      total: state.recommendations.length,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/learning/plan
 */
export async function getDailyPlan(req, res, next) {
  try {
    const user = req.user;
    const timeZone = req.query?.timeZone || 'UTC';
    const todayStr = getCalendarDate(new Date(), timeZone);

    let plan = await dataService.getStudyPlanByDate(user._id, todayStr);
    const state = await computeAuthoritativeLearningState(user, { timeZone });

    if (!plan) {
      const generated = generateDailyStudyPlan({
        durationMinutes: 60,
        profile: state.profile,
        recommendations: state.recommendations,
      });
      plan = await dataService.upsertStudyPlan(user._id, todayStr, {
        ...generated,
        planDate: todayStr,
        focusSubject: 'all',
        regeneratedCount: 0,
      });
    }

    return res.status(200).json({
      success: true,
      plan: serializePlan(plan),
      weeklyTargets: state.weeklyTargets,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/learning/plan
 * Generates or regenerates today's personalized daily study plan while preserving completed tasks.
 */
export async function createOrRegeneratePlan(req, res, next) {
  try {
    const user = req.user;
    const {
      durationMinutes = 60,
      focusSubject = 'all',
      preserveCompleted = true,
      timeZone = 'UTC',
    } = req.body;

    const todayStr = getCalendarDate(new Date(), timeZone);
    const existing = await dataService.getStudyPlanByDate(user._id, todayStr);
    const state = await computeAuthoritativeLearningState(user, { timeZone });

    const generated = generateDailyStudyPlan({
      durationMinutes,
      profile: state.profile,
      recommendations: state.recommendations,
      existingTasks: existing?.tasks || [],
      focusSubject,
      preserveCompleted: Boolean(preserveCompleted),
    });

    const saved = await dataService.upsertStudyPlan(user._id, todayStr, {
      ...generated,
      planDate: todayStr,
      focusSubject: String(focusSubject || 'all'),
      regeneratedCount: (existing?.regeneratedCount || 0) + (existing ? 1 : 0),
    });

    return res.status(existing ? 200 : 201).json({
      success: true,
      plan: serializePlan(saved),
      weeklyTargets: state.weeklyTargets,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/learning/plan/tasks/:taskId
 */
export async function updateDailyPlanTask(req, res, next) {
  try {
    const user = req.user;
    const { taskId } = req.params;
    const { completed = true, actualMinutes = null, timeZone = 'UTC' } = req.body;
    const todayStr = getCalendarDate(new Date(), timeZone);

    const existing = await dataService.getStudyPlanByDate(user._id, todayStr);
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: 'No daily study plan found for today.',
      });
    }

    let foundTask = false;
    const updatedTasks = (existing.tasks || []).map((t) => {
      if (t.taskId !== taskId) return t;
      foundTask = true;
      const nextCompleted = Boolean(completed);
      return {
        ...t,
        completed: nextCompleted,
        completedAt: nextCompleted ? t.completedAt || new Date() : null,
        actualMinutes:
          nextCompleted && actualMinutes !== null && Number.isFinite(Number(actualMinutes))
            ? Math.max(1, Number(actualMinutes))
            : nextCompleted
            ? t.actualMinutes || t.estimatedMinutes || 15
            : 0,
      };
    });

    if (!foundTask) {
      return res.status(404).json({
        success: false,
        error: `Task "${taskId}" not found in today's study plan.`,
      });
    }

    const completedCount = updatedTasks.filter((t) => t.completed).length;
    const estimatedTotalMinutes = updatedTasks.reduce((s, t) => s + (Number(t.estimatedMinutes) || 0), 0);
    const actualStudyMinutes = updatedTasks.reduce(
      (s, t) => s + (t.completed ? Number(t.actualMinutes) || Number(t.estimatedMinutes) || 0 : 0),
      0
    );
    const completionPercent =
      updatedTasks.length > 0 ? Math.round((completedCount / updatedTasks.length) * 100) : 0;

    const updated = await dataService.upsertStudyPlan(user._id, todayStr, {
      tasks: updatedTasks,
      completedCount,
      totalTasks: updatedTasks.length,
      completionPercent,
      estimatedTotalMinutes,
      actualStudyMinutes,
    });

    return res.status(200).json({
      success: true,
      plan: serializePlan(updated),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/learning/analytics
 */
export async function getLearningAnalytics(req, res, next) {
  try {
    const timeZone = req.query?.timeZone || 'UTC';
    const state = await computeAuthoritativeLearningState(req.user, { timeZone });

    return res.status(200).json({
      success: true,
      subjects: state.profile.subjects,
      countsByClassification: state.profile.countsByClassification,
      totals: state.profile.totals,
      readiness: state.readiness,
      trends: state.trends,
      weeklyTargets: state.weeklyTargets,
      recentTopics: state.profile.recentTopics,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/learning/roles/:roleId
 */
export async function getRolePreparation(req, res, next) {
  try {
    const user = req.user;
    const { roleId } = req.params;
    const { companyId = null, saveTarget = 'false', timeZone = 'UTC' } = req.query;

    const matchedRole = CAREER_ROLES.find((r) => r.id === roleId);
    if (!matchedRole) {
      return res.status(400).json({
        success: false,
        error: `Unknown roleId "${roleId}".`,
      });
    }

    const company = companyId && companyId !== 'none' ? getCompanyById(companyId) || null : null;

    if (saveTarget === 'true') {
      if (!user.learningProfile) user.learningProfile = {};
      user.learningProfile.targetRoleId = matchedRole.id;
      user.learningProfile.targetCompanyId = company ? company.id : null;
      if (typeof user.markModified === 'function') user.markModified('learningProfile');
      await user.save();
    }

    const state = await computeAuthoritativeLearningState(user, { timeZone });
    const roleEval = evaluateRoleReadiness({
      roleId: matchedRole.id,
      profile: state.profile,
      company,
    });

    const reqSet = new Set(matchedRole.requiredSubjects);
    const relevantQuestions = interviewQuestionsData
      .filter((q) => reqSet.has(normalizeSubjectSlug(q.subject)))
      .slice(0, 12);

    return res.status(200).json({
      success: true,
      availableRoles: CAREER_ROLES.map((r) => ({ id: r.id, title: r.title, shortTitle: r.shortTitle })),
      rolePreparation: roleEval,
      roleInterviewQuestions: relevantQuestions,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/learning/diagnostic
 * Generates a tracked diagnostic MCQ set from the canonical 180-MCQ bank
 * and registers a tracked QuizSession so submission uses existing server-side grading.
 */
export async function createDiagnosticAssessment(req, res, next) {
  try {
    const user = req.user;
    const {
      subjects = [], // array of slugs, or empty for balanced multi-subject diagnostic
      difficulty = 'all',
      questionCount = 10,
      submissionId = `diag_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    } = req.body;

    const requestedSlugs = new Set(
      (Array.isArray(subjects) ? subjects : []).map(normalizeSubjectSlug).filter(Boolean)
    );

    const { items: publishedPool } = await listStudentPublishedContent('mcqs', { limit: 500 });
    const sourcePool = publishedPool.length > 0 ? publishedPool : canonicalMcqsData;
    const pool = sourcePool.filter((q) => {
      if (requestedSlugs.size > 0 && !requestedSlugs.has(normalizeSubjectSlug(q.subject))) {
        return false;
      }
      if (difficulty !== 'all' && String(q.difficulty || '').toLowerCase() !== difficulty.toLowerCase()) {
        return false;
      }
      return true;
    });

    if (pool.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No canonical MCQs match the chosen diagnostic subjects and difficulty.',
      });
    }

    // Balanced shuffle across selected subjects
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const targetCount = Math.min(20, Math.max(5, Number(questionCount) || 10), shuffled.length);
    const chosen = shuffled.slice(0, targetCount);
    const questionIds = chosen.map((q) => q.id);

    const subjectLabel =
      requestedSlugs.size === 1
        ? chosen[0].subject
        : 'Diagnostic Assessment';

    const session = await dataService.createQuizSession({
      userId: user._id,
      submissionId,
      subject: subjectLabel,
      mode: 'assessment',
      difficultyFilter: difficulty,
      questionIds,
      timeLimitSeconds: 0,
      startedAt: new Date(),
      status: 'in_progress',
    });

    if (!user.learningProfile) user.learningProfile = {};
    user.learningProfile.lastDiagnosticAt = new Date();
    if (typeof user.markModified === 'function') user.markModified('learningProfile');
    await user.save();

    return res.status(201).json({
      success: true,
      diagnostic: {
        submissionId: session.submissionId,
        subject: subjectLabel,
        difficultyFilter: difficulty,
        questionIds,
        totalQuestions: questionIds.length,
        startedAt: session.startedAt,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getPublishedLearningContent(req, res, next) {
  try {
    const { entityType } = req.params;
    const {
      subject = 'all',
      difficulty = 'all',
      search = '',
      page = 1,
      limit = 500,
    } = req.query || {};
    const result = await listStudentPublishedContent(entityType, {
      subject,
      difficulty,
      search,
      page,
      limit,
    });
    return res.status(200).json({
      success: true,
      entityType,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getPublishedLearningContentItem(req, res, next) {
  try {
    const { entityType, itemId } = req.params;
    const item = await getStudentPublishedContentItem(entityType, itemId);
    if (!item) {
      return res.status(404).json({
        success: false,
        error: `Published ${entityType} item not found: ${itemId}`,
      });
    }
    return res.status(200).json({
      success: true,
      entityType,
      item,
    });
  } catch (error) {
    next(error);
  }
}
