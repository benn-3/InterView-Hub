import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { QuizAttempt } from '../models/QuizAttempt.js';
import { QuizSession } from '../models/QuizSession.js';
import { FlashcardReview } from '../models/FlashcardReview.js';
import { FlashcardReviewLog } from '../models/FlashcardReviewLog.js';
import { FlashcardSession } from '../models/FlashcardSession.js';
import { StudyPlan } from '../models/StudyPlan.js';
import { InterviewSession } from '../models/InterviewSession.js';
import { CodingSubmission } from '../models/CodingSubmission.js';
import { CodingInterviewSession } from '../models/CodingInterviewSession.js';
import { StudyActivity } from '../models/StudyActivity.js';
import { isDbConnected } from '../config/database.js';
import { getMcqAnswerKey } from './mcqBankService.js';
import {
  computeActiveStreak,
  recordUserActivityStreak,
  getCalendarDate,
} from './streakService.js';

// In-memory fallback stores for development/evaluation when MongoDB Atlas is not yet configured
const memUsersById = new Map();
const memUsersBySub = new Map();
const memQuizAttempts = [];
const memQuizSessions = new Map();
const memFlashcardReviews = new Map(); // key: `${userId}:${flashcardId}`
const memFlashcardLogs = [];
const memFlashcardSessions = new Map(); // key: sessionId
const memStudyPlans = new Map(); // key: `${userId}:${planDate}`
const memInterviewSessions = new Map(); // key: sessionId
const memCodingSubmissions = [];
const memCodingInterviews = new Map(); // key: sessionId
const memActivities = [];
let memSeq = 0;

class MemoryUser {
  constructor(data) {
    this._id = data._id || `dev_user_${Date.now()}_${++memSeq}`;
    this.googleSub = data.googleSub;
    this.email = data.email;
    this.name = data.name;
    this.picture = data.picture || '';
    this.preferences = {
      theme: 'dark',
      dailyGoalTopics: 5,
      dailyGoalQuestions: 8,
      ...(data.preferences || {}),
    };
    this.bookmarkedQuestionIds = data.bookmarkedQuestionIds || [];
    this.bookmarkedLessonIds = data.bookmarkedLessonIds || [];
    this.completedLessonIds = data.completedLessonIds || [];
    this.flashcardProgress = {
      known: data.flashcardProgress?.known || [],
      needsRevision: data.flashcardProgress?.needsRevision || [],
    };
    this.codingProgress = {
      solved: data.codingProgress?.solved || [],
      forReview: data.codingProgress?.forReview || [],
      notes: data.codingProgress?.notes || {},
    };
    this.sqlProgress = {
      solved: data.sqlProgress?.solved || [],
      savedQueries: data.sqlProgress?.savedQueries || {},
    };
    this.streak = {
      currentStreak: data.streak?.currentStreak || 0,
      longestStreak: data.streak?.longestStreak || 0,
      lastActivityDate: data.streak?.lastActivityDate || null,
      totalActivities: data.streak?.totalActivities || 0,
    };
    this.lastVisitedLessonId = data.lastVisitedLessonId || null;
    this.mockProgress = {
      completedSessions: data.mockProgress?.completedSessions || 0,
      averageScore: data.mockProgress?.averageScore || 0,
      sessions: data.mockProgress?.sessions || [],
    };
    this.learningProfile = {
      targetRoleId: data.learningProfile?.targetRoleId || 'swe',
      targetCompanyId: data.learningProfile?.targetCompanyId || null,
      weeklyTargetTopics: data.learningProfile?.weeklyTargetTopics || 10,
      weeklyTargetQuestions: data.learningProfile?.weeklyTargetQuestions || 25,
      weeklyTargetFlashcards: data.learningProfile?.weeklyTargetFlashcards || 40,
      lastDiagnosticAt: data.learningProfile?.lastDiagnosticAt || null,
    };
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = new Date();
    this.lastLoginAt = data.lastLoginAt || new Date();
  }

  async save() {
    this.updatedAt = new Date();
    memUsersById.set(this._id.toString(), this);
    memUsersBySub.set(this.googleSub, this);
    return this;
  }

  toPublicProfile(timeZone = 'UTC') {
    const activeStreak = computeActiveStreak(this.streak, timeZone);
    return {
      id: this._id.toString(),
      googleSub: this.googleSub,
      email: this.email,
      name: this.name,
      picture: this.picture,
      preferences: this.preferences,
      streak: activeStreak,
      createdAt: this.createdAt,
      lastLoginAt: this.lastLoginAt,
      studyStats: {
        completedLessonsCount: (this.completedLessonIds || []).length,
        bookmarkedQuestionsCount: (this.bookmarkedQuestionIds || []).length,
        bookmarkedLessonsCount: (this.bookmarkedLessonIds || []).length,
        flashcardsMasteredCount: (this.flashcardProgress?.known || []).length,
        codingSolvedCount: (this.codingProgress?.solved || []).length,
        sqlSolvedCount: (this.sqlProgress?.solved || []).length,
      },
    };
  }
}

export const dataService = {
  async findUserBySub(googleSub) {
    if (isDbConnected()) {
      return await User.findOne({ googleSub });
    }
    return memUsersBySub.get(googleSub) || null;
  },

  async findUserById(userId) {
    if (isDbConnected()) {
      return await User.findById(userId);
    }
    return memUsersById.get(userId.toString()) || null;
  },

  async createUser(userData) {
    if (isDbConnected()) {
      return await User.create(userData);
    }
    const memUser = new MemoryUser(userData);
    await memUser.save();
    return memUser;
  },

  async createQuizSession(sessionData) {
    if (isDbConnected()) {
      const existing = await QuizSession.findOne({ submissionId: sessionData.submissionId }).lean();
      if (existing) return existing;
      return await QuizSession.create(sessionData);
    }
    const existing = memQuizSessions.get(sessionData.submissionId);
    if (existing) return existing;
    const record = {
      _id: `qsession_${Date.now()}_${++memSeq}`,
      status: 'in_progress',
      attemptId: null,
      ...sessionData,
      createdAt: new Date(),
    };
    memQuizSessions.set(sessionData.submissionId, record);
    return record;
  },

  async findQuizSessionBySubmissionId(submissionId) {
    if (!submissionId) return null;
    if (isDbConnected()) {
      return await QuizSession.findOne({ submissionId }).lean();
    }
    return memQuizSessions.get(submissionId) || null;
  },

  async markQuizSessionSubmitted(submissionId, attemptId) {
    if (!submissionId) return;
    if (isDbConnected()) {
      await QuizSession.updateOne(
        { submissionId },
        { $set: { status: 'submitted', attemptId } }
      );
      return;
    }
    const existing = memQuizSessions.get(submissionId);
    if (existing) {
      existing.status = 'submitted';
      existing.attemptId = attemptId;
    }
  },

  async findQuizAttemptBySubmissionId(submissionId) {
    if (!submissionId) return null;
    if (isDbConnected()) {
      return await QuizAttempt.findOne({ submissionId }).lean();
    }
    return memQuizAttempts.find((a) => a.submissionId === submissionId) || null;
  },

  async recordQuizAttempt(attemptData) {
    if (isDbConnected()) {
      return await QuizAttempt.create(attemptData);
    }
    const record = {
      _id: `attempt_${Date.now()}_${++memSeq}`,
      ...attemptData,
      createdAt: new Date(),
    };
    memQuizAttempts.unshift(record);
    return record;
  },

  async getQuizHistory(userId, { limit = 20, skip = 0, subject = null } = {}) {
    if (isDbConnected()) {
      const query = { userId };
      if (subject && subject !== 'all') {
        const escaped = String(subject).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        query.subject = new RegExp(`^${escaped}$`, 'i');
      }
      const [attempts, total] = await Promise.all([
        QuizAttempt.find(query)
          .sort({ completedAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        QuizAttempt.countDocuments(query),
      ]);
      return { attempts, total };
    }

    let userAttempts = memQuizAttempts.filter((a) => a.userId.toString() === userId.toString());
    if (subject && subject !== 'all') {
      const target = String(subject).trim().toLowerCase();
      userAttempts = userAttempts.filter((a) => String(a.subject || '').trim().toLowerCase() === target);
    }
    const total = userAttempts.length;
    const attempts = userAttempts.slice(skip, skip + limit);
    return { attempts, total };
  },

  async getQuizAttemptById(userId, attemptId) {
    if (!attemptId) return null;

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(attemptId)) {
        return null;
      }
      return await QuizAttempt.findOne({ _id: attemptId, userId }).lean();
    }

    return (
      memQuizAttempts.find(
        (a) => a._id.toString() === String(attemptId) && a.userId.toString() === userId.toString()
      ) || null
    );
  },

  async getQuizAnalytics(userId) {
    let attempts = [];
    if (isDbConnected()) {
      attempts = await QuizAttempt.find({ userId }).sort({ completedAt: -1 }).lean();
    } else {
      attempts = memQuizAttempts.filter((a) => a.userId.toString() === userId.toString());
    }

    const totalAttempts = attempts.length;
    const emptyAnalytics = {
      totalAttempts: 0,
      verifiedAttempts: 0,
      partialAttempts: 0,
      unverifiedAttempts: 0,
      averageScore: 0,
      bestScore: 0,
      totalQuestionsAnswered: 0,
      totalCorrectAnswers: 0,
      overallAccuracy: 0,
      subjectBreakdown: [],
      difficultyBreakdown: {
        easy: { attempted: 0, correct: 0, accuracy: 0 },
        medium: { attempted: 0, correct: 0, accuracy: 0 },
        hard: { attempted: 0, correct: 0, accuracy: 0 },
      },
    };

    if (totalAttempts === 0) {
      return emptyAnalytics;
    }

    let scoreSum = 0;
    let scoredAttemptCount = 0;
    let bestScore = 0;
    let totalQuestionsAnswered = 0;
    let totalCorrectAnswers = 0;
    let verifiedAttempts = 0;
    let partialAttempts = 0;
    let unverifiedAttempts = 0;

    const subjectMap = new Map();
    const difficultyMap = {
      easy: { attempted: 0, correct: 0 },
      medium: { attempted: 0, correct: 0 },
      hard: { attempted: 0, correct: 0 },
    };

    const addSubjectStat = (subj, count = 1, correctCount = 0) => {
      const key = String(subj || 'General').trim() || 'General';
      if (!subjectMap.has(key)) {
        subjectMap.set(key, { subject: key, attempted: 0, correct: 0, accuracy: 0 });
      }
      const entry = subjectMap.get(key);
      entry.attempted += count;
      entry.correct += correctCount;
    };

    for (const attempt of attempts) {
      const status = attempt.gradingStatus || 'verified';

      if (status === 'unverified') {
        unverifiedAttempts += 1;
        // Never allow completely unverified/unknown submissions to distort score or topic analytics
        continue;
      }

      if (status === 'partial') {
        partialAttempts += 1;
      } else {
        verifiedAttempts += 1;
      }

      const answers = Array.isArray(attempt.answers) ? attempt.answers : [];
      if (answers.length > 0) {
        let verifiedInAttempt = 0;
        let verifiedCorrectInAttempt = 0;

        for (const ans of answers) {
          const keyMeta = getMcqAnswerKey(ans.questionId);
          // Skip unverified/unknown question items so they never distort subject or difficulty accuracy
          const isVerifiedAnswer = ans.verified !== false && Boolean(keyMeta || !attempt.gradingStatus);
          if (!isVerifiedAnswer) {
            continue;
          }

          const subj = ans.subject || keyMeta?.subject || attempt.subject || 'General';
          const diff = String(ans.difficulty || keyMeta?.difficulty || '').toLowerCase();
          const correct = Boolean(ans.isCorrect);

          verifiedInAttempt += 1;
          if (correct) verifiedCorrectInAttempt += 1;

          addSubjectStat(subj, 1, correct ? 1 : 0);

          if (diff === 'easy' || diff === 'medium' || diff === 'hard') {
            difficultyMap[diff].attempted += 1;
            if (correct) difficultyMap[diff].correct += 1;
          }
        }

        if (verifiedInAttempt > 0) {
          // Compute attempt score over verified denominator (accounting for unanswered verified slots)
          const unverifiedCount = answers.length - verifiedInAttempt;
          const verifiedDenominator = Math.max(
            verifiedInAttempt,
            (Number(attempt.totalQuestions) || verifiedInAttempt) - unverifiedCount
          );
          const attemptScore = Math.round((verifiedCorrectInAttempt / verifiedDenominator) * 100);
          scoreSum += attemptScore;
          scoredAttemptCount += 1;
          if (attemptScore > bestScore) bestScore = attemptScore;
          totalQuestionsAnswered += verifiedDenominator;
          totalCorrectAnswers += verifiedCorrectInAttempt;
        }
      } else {
        // Legacy QuizAttempt stored without per-answer rows
        const score = Number(attempt.scorePercentage) || 0;
        const tq = Number(attempt.totalQuestions) || 0;
        const ca = Number(attempt.correctAnswers) || 0;
        scoreSum += score;
        scoredAttemptCount += 1;
        if (score > bestScore) bestScore = score;
        totalQuestionsAnswered += tq;
        totalCorrectAnswers += ca;
        addSubjectStat(attempt.subject || 'General', tq, ca);
      }
    }

    const subjectBreakdown = Array.from(subjectMap.values())
      .map((s) => ({
        ...s,
        accuracy: s.attempted > 0 ? Math.round((s.correct / s.attempted) * 100) : 0,
      }))
      .sort((a, b) => a.accuracy - b.accuracy || b.attempted - a.attempted);

    const difficultyBreakdown = {};
    for (const level of ['easy', 'medium', 'hard']) {
      const d = difficultyMap[level];
      difficultyBreakdown[level] = {
        attempted: d.attempted,
        correct: d.correct,
        accuracy: d.attempted > 0 ? Math.round((d.correct / d.attempted) * 100) : 0,
      };
    }

    return {
      totalAttempts,
      verifiedAttempts,
      partialAttempts,
      unverifiedAttempts,
      averageScore: scoredAttemptCount > 0 ? Math.round(scoreSum / scoredAttemptCount) : 0,
      bestScore,
      totalQuestionsAnswered,
      totalCorrectAnswers,
      overallAccuracy:
        totalQuestionsAnswered > 0
          ? Math.round((totalCorrectAnswers / totalQuestionsAnswered) * 100)
          : 0,
      subjectBreakdown,
      difficultyBreakdown,
    };
  },

  /**
   * Record a qualifying study activity (lesson, quiz, code, sql, flashcard)
   * and automatically update the user's streak in MongoDB.
   */
  async recordActivity(user, { activityType, contentId, subject = '', metadata = {}, timeZone = 'UTC' }) {
    const activityDate = getCalendarDate(new Date(), timeZone);
    let savedActivity = null;

    if (isDbConnected()) {
      try {
        savedActivity = await StudyActivity.create({
          userId: user._id,
          activityType,
          contentId: String(contentId),
          subject: String(subject),
          activityDate,
          metadata,
        });
      } catch (err) {
        // Safe deduplication: duplicate key (11000) for same content on same day is expected
        if (err.code !== 11000) {
          console.warn('[Activity] Non-fatal creation notice:', err.message);
        }
      }
    } else {
      const existing = memActivities.find(
        (a) =>
          a.userId === user._id.toString() &&
          a.activityDate === activityDate &&
          a.activityType === activityType &&
          a.contentId === contentId
      );
      if (!existing) {
        savedActivity = {
          _id: 'act_' + Date.now(),
          userId: user._id.toString(),
          activityType,
          contentId,
          subject,
          activityDate,
          createdAt: new Date(),
        };
        memActivities.push(savedActivity);
      }
    }

    // Update streak on user document
    const updatedStreak = recordUserActivityStreak(user, timeZone);
    await user.save();

    return { activity: savedActivity, streak: updatedStreak };
  },

  /**
   * Get dynamic dashboard statistics for authenticated user
   */
  async getDashboardStats(user, timeZone = 'UTC') {
    const todayStr = getCalendarDate(new Date(), timeZone);
    const activeStreak = computeActiveStreak(user.streak, timeZone);

    let todayActivityCount = 0;
    if (isDbConnected()) {
      todayActivityCount = await StudyActivity.countDocuments({
        userId: user._id,
        activityDate: todayStr,
      });
    } else {
      todayActivityCount = memActivities.filter(
        (a) => a.userId === user._id.toString() && a.activityDate === todayStr
      ).length;
    }

    return {
      user: user.toPublicProfile(timeZone),
      streak: activeStreak,
      todayActivities: todayActivityCount,
    };
  },

  // ==================== FLASHCARD SPACED REPETITION ====================

  async getUserFlashcardReviews(userId) {
    if (isDbConnected()) {
      return await FlashcardReview.find({ userId }).lean();
    }
    const uid = userId.toString();
    const list = [];
    for (const rev of memFlashcardReviews.values()) {
      if (rev.userId.toString() === uid) list.push(rev);
    }
    return list;
  },

  async getUserFlashcardReviewMap(userId) {
    const list = await this.getUserFlashcardReviews(userId);
    const map = {};
    for (const r of list) {
      map[r.flashcardId] = r;
    }
    return map;
  },

  async getFlashcardReview(userId, flashcardId) {
    if (isDbConnected()) {
      return await FlashcardReview.findOne({ userId, flashcardId }).lean();
    }
    return memFlashcardReviews.get(`${userId.toString()}:${flashcardId}`) || null;
  },

  async upsertFlashcardReview(userId, flashcardId, fields) {
    if (isDbConnected()) {
      return await FlashcardReview.findOneAndUpdate(
        { userId, flashcardId },
        { $set: { ...fields, userId, flashcardId } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      ).lean();
    }
    const key = `${userId.toString()}:${flashcardId}`;
    const existing = memFlashcardReviews.get(key);
    const record = {
      _id: existing?._id || `fcrev_${Date.now()}_${++memSeq}`,
      userId: userId.toString(),
      flashcardId,
      createdAt: existing?.createdAt || new Date(),
      ...existing,
      ...fields,
      updatedAt: new Date(),
    };
    memFlashcardReviews.set(key, record);
    return record;
  },

  async findFlashcardReviewLogByEventId(userId, clientEventId) {
    if (!clientEventId) return null;
    if (isDbConnected()) {
      return await FlashcardReviewLog.findOne({ userId, clientEventId }).lean();
    }
    const uid = userId.toString();
    return (
      memFlashcardLogs.find(
        (l) => l.userId.toString() === uid && l.clientEventId === clientEventId
      ) || null
    );
  },

  async recordFlashcardReviewLog(logData) {
    if (isDbConnected()) {
      try {
        return await FlashcardReviewLog.create(logData);
      } catch (err) {
        if (err?.code === 11000 && logData.clientEventId) {
          return await FlashcardReviewLog.findOne({
            userId: logData.userId,
            clientEventId: logData.clientEventId,
          }).lean();
        }
        throw err;
      }
    }
    if (logData.clientEventId) {
      const existing = await this.findFlashcardReviewLogByEventId(logData.userId, logData.clientEventId);
      if (existing) return existing;
    }
    const record = {
      _id: `fclog_${Date.now()}_${++memSeq}`,
      ...logData,
      createdAt: new Date(),
    };
    memFlashcardLogs.unshift(record);
    return record;
  },

  async getFlashcardReviewHistory(userId, { limit = 30, skip = 0, subject = null } = {}) {
    if (isDbConnected()) {
      const query = { userId };
      if (subject && subject !== 'all') {
        const escaped = String(subject).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        query.subject = new RegExp(`^${escaped}$`, 'i');
      }
      const [logs, total] = await Promise.all([
        FlashcardReviewLog.find(query)
          .sort({ reviewedAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        FlashcardReviewLog.countDocuments(query),
      ]);
      return { logs, total };
    }

    const uid = userId.toString();
    let userLogs = memFlashcardLogs.filter((l) => l.userId.toString() === uid);
    if (subject && subject !== 'all') {
      const target = String(subject).trim().toLowerCase();
      userLogs = userLogs.filter((l) => String(l.subject || '').trim().toLowerCase() === target);
    }
    userLogs.sort((a, b) => new Date(b.reviewedAt) - new Date(a.reviewedAt));
    return { logs: userLogs.slice(skip, skip + limit), total: userLogs.length };
  },

  async createFlashcardSession(sessionData) {
    if (isDbConnected()) {
      // Mark any previous unfinished sessions as paused cleanly if needed, keep one active
      return await FlashcardSession.create(sessionData);
    }
    const record = {
      _id: `fcsess_${Date.now()}_${++memSeq}`,
      completedCardIds: [],
      currentIndex: 0,
      ratingsSummary: { again: 0, hard: 0, good: 0, easy: 0 },
      status: 'in_progress',
      startedAt: new Date(),
      pausedAt: null,
      completedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...sessionData,
    };
    memFlashcardSessions.set(sessionData.sessionId, record);
    return record;
  },

  async getActiveFlashcardSession(userId) {
    if (isDbConnected()) {
      return await FlashcardSession.findOne({
        userId,
        status: { $in: ['in_progress', 'paused'] },
      })
        .sort({ updatedAt: -1 })
        .lean();
    }
    const uid = userId.toString();
    const candidates = [];
    for (const s of memFlashcardSessions.values()) {
      if (s.userId.toString() === uid && (s.status === 'in_progress' || s.status === 'paused')) {
        candidates.push(s);
      }
    }
    candidates.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    return candidates[0] || null;
  },

  async getFlashcardSessionById(userId, sessionId) {
    if (!sessionId) return null;
    if (isDbConnected()) {
      return await FlashcardSession.findOne({ sessionId, userId }).lean();
    }
    const existing = memFlashcardSessions.get(sessionId);
    if (!existing || existing.userId.toString() !== userId.toString()) return null;
    return existing;
  },

  async updateFlashcardSession(userId, sessionId, updates) {
    if (!sessionId) return null;
    if (isDbConnected()) {
      return await FlashcardSession.findOneAndUpdate(
        { sessionId, userId },
        { $set: updates },
        { new: true }
      ).lean();
    }
    const existing = memFlashcardSessions.get(sessionId);
    if (!existing || existing.userId.toString() !== userId.toString()) return null;
    Object.assign(existing, updates, { updatedAt: new Date() });
    return existing;
  },

  async resetFlashcardReviews(userId) {
    const uid = userId.toString();
    if (isDbConnected()) {
      await Promise.all([
        FlashcardReview.deleteMany({ userId }),
        FlashcardReviewLog.deleteMany({ userId }),
        FlashcardSession.deleteMany({ userId }),
      ]);
      return;
    }
    for (const [k, v] of memFlashcardReviews.entries()) {
      if (v.userId.toString() === uid) memFlashcardReviews.delete(k);
    }
    for (let i = memFlashcardLogs.length - 1; i >= 0; i -= 1) {
      if (memFlashcardLogs[i].userId.toString() === uid) memFlashcardLogs.splice(i, 1);
    }
    for (const [k, v] of memFlashcardSessions.entries()) {
      if (v.userId.toString() === uid) memFlashcardSessions.delete(k);
    }
  },

  // ==================== LEARNING PROFILE, PLANS & AGGREGATIONS ====================

  async getAllUserQuizAttempts(userId) {
    if (isDbConnected()) {
      return await QuizAttempt.find({ userId }).sort({ completedAt: -1 }).lean();
    }
    return memQuizAttempts.filter((a) => a.userId.toString() === userId.toString());
  },

  async getUserActivities(userId, limit = 500) {
    if (isDbConnected()) {
      return await StudyActivity.find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
    }
    const uid = userId.toString();
    return memActivities
      .filter((a) => a.userId.toString() === uid)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit);
  },

  async getStudyPlanByDate(userId, planDate) {
    if (isDbConnected()) {
      return await StudyPlan.findOne({ userId, planDate }).lean();
    }
    return memStudyPlans.get(`${userId.toString()}:${planDate}`) || null;
  },

  async upsertStudyPlan(userId, planDate, planData) {
    if (isDbConnected()) {
      return await StudyPlan.findOneAndUpdate(
        { userId, planDate },
        { $set: { ...planData, userId, planDate } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      ).lean();
    }
    const key = `${userId.toString()}:${planDate}`;
    const existing = memStudyPlans.get(key);
    const record = {
      _id: existing?._id || `splan_${Date.now()}_${++memSeq}`,
      userId: userId.toString(),
      planDate,
      createdAt: existing?.createdAt || new Date(),
      ...existing,
      ...planData,
      updatedAt: new Date(),
    };
    memStudyPlans.set(key, record);
    return record;
  },

  async resetLearningPlans(userId) {
    if (isDbConnected()) {
      await StudyPlan.deleteMany({ userId });
      return;
    }
    const uid = userId.toString();
    for (const [k, v] of memStudyPlans.entries()) {
      if (v.userId.toString() === uid) memStudyPlans.delete(k);
    }
  },

  // ==================== AI MOCK INTERVIEW SESSIONS ====================

  async createInterviewSession(sessionData) {
    if (isDbConnected()) {
      const created = await InterviewSession.create(sessionData);
      return created.toObject();
    }
    const record = {
      _id: `isess_${Date.now()}_${++memSeq}`,
      ...sessionData,
      userId: sessionData.userId.toString(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    memInterviewSessions.set(record.sessionId, record);
    return JSON.parse(JSON.stringify(record));
  },

  async getInterviewSessionById(userId, sessionId) {
    if (isDbConnected()) {
      return await InterviewSession.findOne({ sessionId, userId }).lean();
    }
    const record = memInterviewSessions.get(sessionId);
    if (!record || record.userId.toString() !== userId.toString()) {
      return null;
    }
    return JSON.parse(JSON.stringify(record));
  },

  async listUserInterviewSessions(userId, { limit = 20, skip = 0, status = null } = {}) {
    if (isDbConnected()) {
      const filter = { userId };
      if (status) filter.status = status;
      const [sessions, total] = await Promise.all([
        InterviewSession.find(filter)
          .sort({ updatedAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        InterviewSession.countDocuments(filter),
      ]);
      return { sessions, total };
    }
    const uid = userId.toString();
    const filtered = Array.from(memInterviewSessions.values())
      .filter((s) => s.userId.toString() === uid && (!status || s.status === status))
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    return {
      sessions: filtered.slice(skip, skip + limit).map((s) => JSON.parse(JSON.stringify(s))),
      total: filtered.length,
    };
  },

  async getAllUserInterviewSessions(userId) {
    if (isDbConnected()) {
      return await InterviewSession.find({ userId }).sort({ updatedAt: -1 }).lean();
    }
    const uid = userId.toString();
    return Array.from(memInterviewSessions.values())
      .filter((s) => s.userId.toString() === uid)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .map((s) => JSON.parse(JSON.stringify(s)));
  },

  async updateInterviewSession(userId, sessionId, updates) {
    if (isDbConnected()) {
      return await InterviewSession.findOneAndUpdate(
        { sessionId, userId },
        { $set: updates },
        { new: true }
      ).lean();
    }
    const existing = memInterviewSessions.get(sessionId);
    if (!existing || existing.userId.toString() !== userId.toString()) {
      return null;
    }
    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    memInterviewSessions.set(sessionId, updated);
    return JSON.parse(JSON.stringify(updated));
  },

  async claimInterviewAnswerSlot(userId, sessionId, questionId, updates) {
    if (isDbConnected()) {
      return await InterviewSession.findOneAndUpdate(
        {
          sessionId,
          userId,
          status: { $ne: 'completed' },
          'answers.questionId': { $ne: questionId },
        },
        { $set: updates },
        { new: true }
      ).lean();
    }
    const existing = memInterviewSessions.get(sessionId);
    if (
      !existing ||
      existing.userId.toString() !== userId.toString() ||
      existing.status === 'completed' ||
      (existing.answers || []).some((a) => a.questionId === questionId)
    ) {
      return null;
    }
    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    memInterviewSessions.set(sessionId, updated);
    return JSON.parse(JSON.stringify(updated));
  },

  async claimInterviewCompletion(userId, sessionId, completionUpdates) {
    if (isDbConnected()) {
      return await InterviewSession.findOneAndUpdate(
        { sessionId, userId, status: { $ne: 'completed' } },
        { $set: completionUpdates },
        { new: true }
      ).lean();
    }
    const existing = memInterviewSessions.get(sessionId);
    if (
      !existing ||
      existing.userId.toString() !== userId.toString() ||
      existing.status === 'completed'
    ) {
      return null;
    }
    const updated = {
      ...existing,
      ...completionUpdates,
      updatedAt: new Date(),
    };
    memInterviewSessions.set(sessionId, updated);
    return JSON.parse(JSON.stringify(updated));
  },

  async resetInterviewSessions(userId) {
    if (isDbConnected()) {
      await InterviewSession.deleteMany({ userId });
      return;
    }
    const uid = userId.toString();
    for (const [k, v] of memInterviewSessions.entries()) {
      if (v.userId.toString() === uid) memInterviewSessions.delete(k);
    }
  },

  // ==================== CODING SUBMISSIONS & INTERVIEWS ====================

  async getCodingSubmissionByEventId(userId, submissionEventId) {
    if (!submissionEventId) return null;
    if (isDbConnected()) {
      return await CodingSubmission.findOne({ userId, submissionEventId }).lean();
    }
    const uid = userId.toString();
    const found = memCodingSubmissions.find(
      (s) => s.userId.toString() === uid && s.submissionEventId === submissionEventId
    );
    return found ? JSON.parse(JSON.stringify(found)) : null;
  },

  async createCodingSubmission(submissionData) {
    if (isDbConnected()) {
      const doc = await CodingSubmission.create(submissionData);
      return doc.toObject();
    }
    if (submissionData.submissionEventId) {
      const uid = submissionData.userId.toString();
      const dup = memCodingSubmissions.find(
        (s) => s.userId.toString() === uid && s.submissionEventId === submissionData.submissionEventId
      );
      if (dup) {
        const err = new Error('Duplicate submissionEventId');
        err.code = 11000;
        throw err;
      }
    }
    const rec = {
      _id: `csub_${Date.now()}_${++memSeq}`,
      ...submissionData,
      userId: submissionData.userId.toString(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    memCodingSubmissions.unshift(rec);
    return JSON.parse(JSON.stringify(rec));
  },

  async listUserCodingSubmissions(userId, { problemId = null, limit = 25 } = {}) {
    if (isDbConnected()) {
      const filter = { userId };
      if (problemId) filter.problemId = problemId;
      return await CodingSubmission.find(filter)
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
    }
    const uid = userId.toString();
    return memCodingSubmissions
      .filter((s) => s.userId.toString() === uid && (!problemId || s.problemId === problemId))
      .slice(0, limit)
      .map((s) => JSON.parse(JSON.stringify(s)));
  },

  async createCodingInterviewSession(sessionData) {
    if (isDbConnected()) {
      const doc = await CodingInterviewSession.create(sessionData);
      return doc.toObject();
    }
    const rec = {
      _id: `civ_${Date.now()}_${++memSeq}`,
      ...sessionData,
      userId: sessionData.userId.toString(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    memCodingInterviews.set(rec.sessionId, rec);
    return JSON.parse(JSON.stringify(rec));
  },

  async getCodingInterviewSessionById(userId, sessionId) {
    if (isDbConnected()) {
      return await CodingInterviewSession.findOne({ sessionId, userId }).lean();
    }
    const found = memCodingInterviews.get(sessionId);
    if (!found || found.userId.toString() !== userId.toString()) return null;
    return JSON.parse(JSON.stringify(found));
  },

  async listUserCodingInterviewSessions(userId, { limit = 20, skip = 0 } = {}) {
    if (isDbConnected()) {
      const [sessions, total] = await Promise.all([
        CodingInterviewSession.find({ userId })
          .sort({ updatedAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        CodingInterviewSession.countDocuments({ userId }),
      ]);
      return { sessions, total };
    }
    const uid = userId.toString();
    const list = Array.from(memCodingInterviews.values())
      .filter((s) => s.userId.toString() === uid)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    return {
      sessions: list.slice(skip, skip + limit).map((s) => JSON.parse(JSON.stringify(s))),
      total: list.length,
    };
  },

  async updateCodingInterviewSession(userId, sessionId, updates) {
    if (isDbConnected()) {
      return await CodingInterviewSession.findOneAndUpdate(
        { sessionId, userId },
        { $set: updates },
        { new: true }
      ).lean();
    }
    const existing = memCodingInterviews.get(sessionId);
    if (!existing || existing.userId.toString() !== userId.toString()) return null;
    const updated = { ...existing, ...updates, updatedAt: new Date() };
    memCodingInterviews.set(sessionId, updated);
    return JSON.parse(JSON.stringify(updated));
  },

  async claimCodingInterviewCompletion(userId, sessionId, updates) {
    if (isDbConnected()) {
      return await CodingInterviewSession.findOneAndUpdate(
        { sessionId, userId, status: { $ne: 'completed' } },
        { $set: updates },
        { new: true }
      ).lean();
    }
    const existing = memCodingInterviews.get(sessionId);
    if (!existing || existing.userId.toString() !== userId.toString() || existing.status === 'completed') {
      return null;
    }
    const updated = { ...existing, ...updates, updatedAt: new Date() };
    memCodingInterviews.set(sessionId, updated);
    return JSON.parse(JSON.stringify(updated));
  },

  async resetCodingWorkspaceData(userId) {
    if (isDbConnected()) {
      await Promise.all([
        CodingSubmission.deleteMany({ userId }),
        CodingInterviewSession.deleteMany({ userId }),
      ]);
      return;
    }
    const uid = userId.toString();
    for (let i = memCodingSubmissions.length - 1; i >= 0; i -= 1) {
      if (memCodingSubmissions[i].userId.toString() === uid) memCodingSubmissions.splice(i, 1);
    }
    for (const [k, v] of memCodingInterviews.entries()) {
      if (v.userId.toString() === uid) memCodingInterviews.delete(k);
    }
  },
};
