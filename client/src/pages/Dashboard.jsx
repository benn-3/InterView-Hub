import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useProgress } from '../hooks/useProgress';
import {
  progressApi,
  learningApi,
  quizApi,
  flashcardApi,
  interviewApi,
  codingApi,
} from '../services/api';
import {
  getCompletedTopics,
  getFlashcardSrsMap,
  getFlashcardLocalLogs,
  getCodingProgress,
  getSQLProgress,
  getMockInterviewProgress,
  getMCQProgress,
  getStreakData,
  getLastStudiedTopic,
  getRecentTopics,
  getTodayGoals,
  getLocalDailyPlan,
  saveLocalDailyPlan,
  getLocalCareerTarget,
  getLocalInterviewHistory,
} from '../utils/storage';
import { getAllSubjects, allMarkdownTopics } from '../contentRegistry';
import { CAREER_ROLES } from '../../../shared/data/curriculumCatalog';
import {
  buildLearningProfile,
  calculateInterviewReadiness,
  generateRecommendations,
  generateDailyStudyPlan,
} from '../../../shared/utils/readinessEngine';
import { mcqsData } from '../data/mcqs';
import { codingProblemsData } from '../data/codingProblems';
import { sqlProblemsData } from '../data/sqlProblems';
import { flashcardsData } from '../data/flashcards';
import WelcomeSection from '../components/dashboard/WelcomeSection';
import DashboardStats from '../components/dashboard/DashboardStats';
import DailyPlanWidget from '../components/dashboard/DailyPlanWidget';
import ContinueLearningWidget from '../components/dashboard/ContinueLearningWidget';
import QuickPracticeGrid from '../components/dashboard/QuickPracticeGrid';
import SubjectProgressWidget from '../components/dashboard/SubjectProgressWidget';
import RecentActivityWidget from '../components/dashboard/RecentActivityWidget';
import './Dashboard.css';

function formatRoleFocus(planFocusSubject, targetRoleId, subjects) {
  if (planFocusSubject && planFocusSubject !== 'all') {
    const matchedSubj = subjects.find((s) => s.slug === planFocusSubject);
    if (matchedSubj) return matchedSubj.shortTitle || matchedSubj.title;
  }
  const matchedRole = CAREER_ROLES.find((r) => r.id === targetRoleId);
  return matchedRole ? matchedRole.title : 'Technical Interview Prep';
}

export default function Dashboard() {
  const { user, isAuthenticated } = useAuth();
  const progress = useProgress();
  const subjects = useMemo(() => getAllSubjects(), []);

  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState('');
  const [isServerSynced, setIsServerSynced] = useState(false);

  const [cloudStats, setCloudStats] = useState(null);
  const [readiness, setReadiness] = useState(null);
  const [profileSubjects, setProfileSubjects] = useState([]);
  const [profileTotals, setProfileTotals] = useState(null);
  const [serverRecentTopics, setServerRecentTopics] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [plan, setPlan] = useState(null);
  const [togglingTaskId, setTogglingTaskId] = useState(null);
  const [recentFeed, setRecentFeed] = useState([]);

  const loadLocalState = useCallback(() => {
    const careerTarget = getLocalCareerTarget();
    const localMcq = getMCQProgress();
    const localProfile = buildLearningProfile({
      completedLessonIds: getCompletedTopics(),
      quizAttempts: [],
      flashcardSchedules: getFlashcardSrsMap(),
      codingProgress: getCodingProgress(),
      sqlProgress: getSQLProgress(),
      mockProgress: getMockInterviewProgress(),
      streak: getStreakData(),
      activities: [],
      targetRoleId: careerTarget?.roleId || user?.learningProfile?.targetRoleId || 'swe',
      localMcqAttempted: localMcq?.attempted || {},
    });
    const localReadiness = calculateInterviewReadiness(localProfile);
    const localRecs = generateRecommendations({ profile: localProfile, readiness: localReadiness });
    const savedPlan = getLocalDailyPlan();
    const todayStr = new Date().toISOString().slice(0, 10);
    const activePlan =
      savedPlan && savedPlan.planDate === todayStr
        ? savedPlan
        : generateDailyStudyPlan({
            durationMinutes: 60,
            profile: localProfile,
            recommendations: localRecs,
          });

    setReadiness(localReadiness);
    setProfileSubjects(localProfile.subjects || []);
    setProfileTotals(localProfile.totals || null);
    setRecommendations(localRecs);
    setPlan(activePlan);
  }, [user?.learningProfile?.targetRoleId]);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setSyncError('');

    if (!isAuthenticated) {
      setCloudStats(null);
      setServerRecentTopics([]);
      setRecentFeed([]);
      setIsServerSynced(false);
      loadLocalState();
      setLoading(false);
      return;
    }

    try {
      const [statsRes, analyticsRes, planRes, recsRes, quizHistRes, fcHistRes, interviewRes, codingIntRes] =
        await Promise.allSettled([
          progressApi.getDashboardStats(),
          learningApi.getAnalytics(),
          learningApi.getPlan(),
          learningApi.getRecommendations(),
          quizApi.getHistory(1, 'all', 3),
          flashcardApi.getHistory(1, 'all', 3),
          interviewApi.listSessions(3, 0),
          codingApi.listInterviews(3, 0),
        ]);

      let anyServerSuccess = false;

      if (statsRes.status === 'fulfilled' && statsRes.value?.success) {
        setCloudStats(statsRes.value);
        anyServerSuccess = true;
      }

      const analyticsOk = analyticsRes.status === 'fulfilled' && analyticsRes.value?.success;
      const planOk = planRes.status === 'fulfilled' && planRes.value?.success && planRes.value.plan;
      const recsOk = recsRes.status === 'fulfilled' && recsRes.value?.success;

      if (!analyticsOk || !planOk || !recsOk) {
        loadLocalState();
      }

      if (analyticsOk) {
        const val = analyticsRes.value;
        setReadiness(val.readiness || null);
        setProfileSubjects(val.subjects || []);
        setProfileTotals(val.totals || null);
        setServerRecentTopics(val.recentTopics || []);
        anyServerSuccess = true;
      }

      if (planOk) {
        setPlan(planRes.value.plan);
        saveLocalDailyPlan(planRes.value.plan);
        anyServerSuccess = true;
      }

      if (recsOk) {
        setRecommendations(recsRes.value.recommendations || []);
        anyServerSuccess = true;
      }

      // Build unified server-backed recent activity feed without inventing timestamps or scores
      const feedItems = [];
      if (analyticsRes.status === 'fulfilled' && Array.isArray(analyticsRes.value?.recentTopics)) {
        for (const rt of analyticsRes.value.recentTopics.slice(0, 3)) {
          if (!rt?.studiedAt) continue;
          feedItems.push({
            id: `guide-${rt.topicId}-${rt.studiedAt}`,
            type: 'guide',
            title: rt.title,
            subtitle: 'Completed study guide',
            badge: 'Completed',
            timestamp: rt.studiedAt,
            to: `/topic/${rt.topicId}`,
          });
        }
      }
      if (quizHistRes.status === 'fulfilled' && Array.isArray(quizHistRes.value?.attempts)) {
        for (const q of quizHistRes.value.attempts) {
          if (!q?.completedAt) continue;
          feedItems.push({
            id: `quiz-${q.id}`,
            type: 'quiz',
            title: `${q.subject || 'Mixed'} ${q.isTimed ? 'Timed Quiz' : 'Assessment'}`,
            subtitle: q.gradingStatus === 'verified' ? 'Server-verified assessment' : 'MCQ quiz attempt',
            badge: `${Math.round(Number(q.scorePercentage) || 0)}%`,
            timestamp: q.completedAt,
            to: '/practice/mcqs?mode=history',
          });
        }
      }
      if (fcHistRes.status === 'fulfilled' && Array.isArray(fcHistRes.value?.logs)) {
        for (const fc of fcHistRes.value.logs) {
          if (!fc?.reviewedAt) continue;
          feedItems.push({
            id: `fc-${fc.id || fc.flashcardId}-${fc.reviewedAt}`,
            type: 'flashcard',
            title: `${fc.subject || 'General'} Flashcard Review`,
            subtitle: `Card ${fc.flashcardId}`,
            badge: String(fc.rating || '').toUpperCase(),
            timestamp: fc.reviewedAt,
            to: '/flashcards',
          });
        }
      }
      if (interviewRes.status === 'fulfilled' && Array.isArray(interviewRes.value?.sessions)) {
        for (const s of interviewRes.value.sessions) {
          const ts = s.completedAt || s.updatedAt || s.startedAt;
          if (!ts) continue;
          feedItems.push({
            id: `int-${s.sessionId}`,
            type: 'interview',
            title: `${String(s.interviewType || 'technical').replace(/_/g, ' ')} Mock Interview`,
            subtitle: `Role: ${(s.targetRoleId || 'swe').toUpperCase()} • ${s.status}`,
            badge: s.status === 'completed' ? `${(Number(s.finalScore) || 0).toFixed(1)}/10` : s.status,
            timestamp: ts,
            to: '/mock-interview',
          });
        }
      }
      if (codingIntRes.status === 'fulfilled' && Array.isArray(codingIntRes.value?.sessions)) {
        for (const cs of codingIntRes.value.sessions) {
          const ts = cs.completedAt || cs.updatedAt || cs.startedAt;
          if (!ts) continue;
          feedItems.push({
            id: `code-${cs.sessionId}`,
            type: 'coding',
            title: `Timed Coding Interview (${cs.difficulty || 'mixed'})`,
            subtitle: `Status: ${cs.status}`,
            badge: cs.status === 'completed' ? `${Math.round(Number(cs.finalScore) || 0)}%` : cs.status,
            timestamp: ts,
            to: '/coding',
          });
        }
      }

      setRecentFeed(feedItems);

      if (!anyServerSuccess) {
        setIsServerSynced(false);
        setSyncError('Cloud analytics are currently unreachable. Showing local browser progress.');
      } else if (!analyticsOk || !planOk) {
        setIsServerSynced(false);
        setSyncError('Some cloud modules failed to load. Displaying local fallback where needed.');
      } else {
        setIsServerSynced(true);
      }
    } catch {
      loadLocalState();
      setIsServerSynced(false);
      setSyncError('Cloud analytics are currently unreachable. Showing local browser progress.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, loadLocalState]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleToggleTask = async (taskId, currentCompleted) => {
    const nextCompleted = !currentCompleted;
    setTogglingTaskId(taskId);

    if (isAuthenticated) {
      try {
        const res = await learningApi.updatePlanTask(taskId, nextCompleted);
        if (res?.success && res.plan) {
          setPlan(res.plan);
          saveLocalDailyPlan(res.plan);
          setTogglingTaskId(null);
          return;
        }
      } catch {
        // Local optimistic update fallback below
      }
    }

    if (plan) {
      const updatedTasks = (plan.tasks || []).map((t) =>
        t.taskId === taskId
          ? {
              ...t,
              completed: nextCompleted,
              completedAt: nextCompleted ? new Date().toISOString() : null,
              actualMinutes: nextCompleted ? t.estimatedMinutes || 15 : 0,
            }
          : t
      );
      const completedCount = updatedTasks.filter((t) => t.completed).length;
      const actualStudyMinutes = updatedTasks.reduce(
        (sum, t) => sum + (t.completed ? Number(t.actualMinutes) || Number(t.estimatedMinutes) || 0 : 0),
        0
      );
      const updated = {
        ...plan,
        tasks: updatedTasks,
        completedCount,
        completionPercent: updatedTasks.length > 0 ? Math.round((completedCount / updatedTasks.length) * 100) : 0,
        actualStudyMinutes,
      };
      setPlan(updated);
      saveLocalDailyPlan(updated);
    }
    setTogglingTaskId(null);
  };

  // Greeting & date
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Good morning';
    if (hour >= 12 && hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const formattedDate = useMemo(
    () =>
      new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }),
    []
  );

  const displayName = useMemo(() => {
    if (!user?.name) return '';
    return user.name.split(' ')[0] || user.name;
  }, [user?.name]);

  const targetRoleId =
    user?.learningProfile?.targetRoleId || getLocalCareerTarget()?.roleId || 'swe';
  const focusLabel = formatRoleFocus(plan?.focusSubject, targetRoleId, subjects);

  // Metrics derived from authoritative server state with safe local fallback
  const completedIds = getCompletedTopics();
  const totalTopics = profileTotals?.totalTopics ?? allMarkdownTopics.length;
  const completedTopicsCount = profileTotals?.completedTopicsCount ?? completedIds.length;
  const overallPercentage =
    totalTopics > 0 ? Math.round((completedTopicsCount / totalTopics) * 100) : 0;

  const currentStreak =
    cloudStats?.streak?.currentStreak ??
    user?.streak?.currentStreak ??
    progress.streak?.currentStreak ??
    0;
  const longestStreak =
    cloudStats?.streak?.longestStreak ??
    user?.streak?.longestStreak ??
    progress.streak?.longestStreak ??
    0;

  const todayGoals = getTodayGoals(user?.preferences);
  const todayActivitiesCount =
    cloudStats?.todayActivities ??
    todayGoals.topicsStudied + todayGoals.questionsSolved + todayGoals.mcqsCompleted;

  const verifiedMcqs = profileTotals?.totalVerifiedMcqsAttempted || 0;
  const verifiedAccuracy = profileTotals?.overallVerifiedMcqAccuracy;
  const verifiedAttempts = profileTotals?.totalVerifiedAttempts || 0;
  const assessmentsValue =
    verifiedAccuracy !== null && verifiedAccuracy !== undefined
      ? `${verifiedAccuracy}%`
      : progress.practice.totalMCQsAttempted > 0
      ? `${progress.practice.mcqAccuracy}%`
      : '0%';
  const assessmentsSub =
    verifiedMcqs > 0
      ? `${verifiedMcqs} verified MCQs (${verifiedAttempts} quiz${verifiedAttempts === 1 ? '' : 'zes'})`
      : `${progress.practice.totalMCQsAttempted} local MCQs attempted`;

  const lastTopic = getLastStudiedTopic();
  const primaryAction = useMemo(() => {
    if (lastTopic?.id) {
      return {
        label: `Resume ${lastTopic.title.slice(0, 26)}${lastTopic.title.length > 26 ? '...' : ''}`,
        to: `/topic/${lastTopic.id}`,
      };
    }
    const firstPendingTask = (plan?.tasks || []).find((t) => !t.completed);
    if (firstPendingTask?.link) {
      return { label: 'Start Next Plan Task', to: firstPendingTask.link };
    }
    return { label: 'Explore Subjects', to: '/subjects' };
  }, [lastTopic, plan?.tasks]);

  // Continue Learning list (recent topics + top incomplete recommendations, deduplicated)
  const continueItems = useMemo(() => {
    const list = [];
    const seenIds = new Set();
    const localRecents = getRecentTopics();

    for (const rt of localRecents.slice(0, 2)) {
      seenIds.add(rt.id);
      const isDone = completedIds.includes(rt.id);
      list.push({
        key: `recent-${rt.id}`,
        kind: 'recent',
        title: rt.title,
        subject: rt.subject,
        badge: isDone ? 'Completed' : 'In Progress',
        meta: 'Recently opened guide',
        to: `/topic/${rt.id}`,
      });
    }

    for (const rec of recommendations) {
      if (list.length >= 4) break;
      if (rec.relatedTopicId && seenIds.has(rec.relatedTopicId)) continue;
      if (rec.relatedTopicId) seenIds.add(rec.relatedTopicId);
      list.push({
        key: `rec-${rec.id}`,
        kind: 'recommended',
        title: rec.title,
        subject: rec.subject || 'Recommended',
        badge: rec.estimatedMinutes ? `${rec.estimatedMinutes} min` : 'Recommended',
        meta: rec.reason || rec.explanation,
        to: rec.link || '/learning',
      });
    }

    return list.slice(0, 4);
  }, [completedIds, recommendations]);

  // Subject Progress summary (top 6 active / relevant subjects out of all 22)
  const topSubjects = useMemo(() => {
    const source =
      profileSubjects.length > 0
        ? profileSubjects.map((s) => ({
            slug: s.slug,
            title: s.shortTitle || s.title,
            completed: s.completedTopics,
            total: s.totalTopics,
            percent: s.guideCompletionPercent,
            lastStudiedAt: s.lastStudiedAt ? new Date(s.lastStudiedAt).getTime() : 0,
          }))
        : subjects.map((subj) => {
            const done = subj.topics.filter((t) => completedIds.includes(t.id)).length;
            const total = subj.topics.length;
            return {
              slug: subj.slug,
              title: subj.shortTitle || subj.title,
              completed: done,
              total,
              percent: total > 0 ? Math.round((done / total) * 100) : 0,
              lastStudiedAt: 0,
            };
          });

    return [...source]
      .sort((a, b) => {
        const aActive = a.completed > 0 && a.percent < 100 ? 0 : 1;
        const bActive = b.completed > 0 && b.percent < 100 ? 0 : 1;
        if (aActive !== bActive) return aActive - bActive;
        if (b.lastStudiedAt !== a.lastStudiedAt) return b.lastStudiedAt - a.lastStudiedAt;
        return b.percent - a.percent;
      })
      .slice(0, 6);
  }, [profileSubjects, subjects, completedIds]);

  // Merged Recent Activity (strictly real timestamps, never fabricated)
  const mergedRecentActivity = useMemo(() => {
    const map = new Map();

    for (const item of recentFeed) {
      map.set(item.id, item);
    }

    // Include local browser timestamps (always valid for guests or immediate local feedback)
    for (const rt of getRecentTopics().slice(0, 3)) {
      if (!rt?.timestamp) continue;
      const isDone = completedIds.includes(rt.id);
      const id = `local-topic-${rt.id}`;
      if (!serverRecentTopics.some((srt) => srt.topicId === rt.id)) {
        map.set(id, {
          id,
          type: 'guide',
          title: rt.title,
          subtitle: isDone ? 'Completed study guide' : 'Viewed study guide',
          badge: isDone ? 'Done' : null,
          timestamp: rt.timestamp,
          to: `/topic/${rt.id}`,
        });
      }
    }

    for (const log of getFlashcardLocalLogs().slice(0, 3)) {
      if (!log?.reviewedAt) continue;
      const id = `local-fc-${log.flashcardId}-${log.reviewedAt}`;
      map.set(id, {
        id,
        type: 'flashcard',
        title: `${log.subject || 'General'} Flashcard Review`,
        subtitle: `Card ${log.flashcardId}`,
        badge: String(log.rating || '').toUpperCase(),
        timestamp: log.reviewedAt,
        to: '/flashcards',
      });
    }

    for (const s of getLocalInterviewHistory().slice(0, 2)) {
      const ts = s.completedAt || s.updatedAt || s.startedAt;
      if (!ts) continue;
      const id = `int-${s.sessionId}`;
      if (!map.has(id)) {
        map.set(id, {
          id,
          type: 'interview',
          title: `${String(s.interviewType || 'technical').replace(/_/g, ' ')} Mock Interview`,
          subtitle: `Local session • ${s.status || 'saved'}`,
          badge: s.status === 'completed' ? `${(Number(s.finalScore) || 0).toFixed(1)}/10` : s.status,
          timestamp: ts,
          to: '/mock-interview',
        });
      }
    }

    return Array.from(map.values())
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 6);
  }, [recentFeed, completedIds, serverRecentTopics]);

  return (
    <div className="page-stack">
      <WelcomeSection
        greeting={greeting}
        displayName={displayName}
        formattedDate={formattedDate}
        focusLabel={focusLabel}
        subjectCount={subjects.length}
        isServerSynced={isServerSynced}
        primaryAction={primaryAction}
        readiness={readiness}
        currentStreak={currentStreak}
        longestStreak={longestStreak}
      />

      {syncError && (
        <div className="status-banner status-banner--warning" role="status">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          <span style={{ flex: 1 }}>{syncError}</span>
          <button
            type="button"
            className="btn-secondary"
            onClick={loadDashboardData}
            style={{ minHeight: '30px', padding: '0.25rem 0.65rem', fontSize: '0.78rem' }}
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <DashboardStats
        loading={loading}
        readiness={readiness}
        completedTopicsCount={completedTopicsCount}
        totalTopics={totalTopics}
        overallPercentage={overallPercentage}
        currentStreak={currentStreak}
        longestStreak={longestStreak}
        assessmentsValue={assessmentsValue}
        assessmentsSub={assessmentsSub}
        todayActivitiesCount={todayActivitiesCount}
        todayTopicsCount={todayGoals.topicsStudied}
        targetTopics={todayGoals.targetTopics}
      />

      <div className="dash-split-main">
        <DailyPlanWidget
          loading={loading}
          plan={plan}
          togglingTaskId={togglingTaskId}
          onToggleTask={handleToggleTask}
        />

        <ContinueLearningWidget
          items={continueItems}
          loading={loading}
        />
      </div>

      <QuickPracticeGrid
        mcqsCount={mcqsData.length}
        flashcardsCount={flashcardsData.length}
        codingCount={codingProblemsData.length}
        sqlCount={sqlProblemsData.length}
      />

      <div className="dash-split-equal">
        <SubjectProgressWidget
          subjects={topSubjects}
          totalSubjectsCount={subjects.length}
          loading={loading}
        />

        <RecentActivityWidget
          activities={mergedRecentActivity}
          loading={loading}
        />
      </div>
    </div>
  );
}
