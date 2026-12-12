import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Compass,
  Award,
  TrendingUp,
  Calendar,
  Briefcase,
  Target,
  CheckCircle2,
  Circle,
  Clock,
  RefreshCw,
  ArrowRight,
  BookOpen,
  Flame,
  AlertCircle,
  ShieldCheck,
  WifiOff,
  Building2,
  Play,
  Info,
  BarChart3
} from 'lucide-react';
import { learningApi } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useProgress } from '../hooks/useProgress';
import {
  getCompletedTopics,
  getFlashcardSrsMap,
  getCodingProgress,
  getSQLProgress,
  getMockInterviewProgress,
  getMCQProgress,
  getStreakData,
  getLocalDailyPlan,
  saveLocalDailyPlan,
  getLocalCareerTarget,
  saveLocalCareerTarget
} from '../utils/storage';
import {
  buildLearningProfile,
  calculateInterviewReadiness,
  generateRecommendations,
  generateDailyStudyPlan,
  computeActivityAndQuizTrends,
  evaluateRoleReadiness
} from '../../../shared/utils/readinessEngine';
import { CANONICAL_SUBJECTS, CAREER_ROLES, normalizeSubjectSlug } from '../../../shared/data/curriculumCatalog';
import { canonicalMcqsData } from '../../../shared/data/mcqBank';
import { companiesData, getCompanyById } from '../data/companiesData';
import { interviewQuestionsData } from '../data/interviewQuestions';
import ProgressBar from '../components/common/ProgressBar';
import DifficultyBadge from '../components/common/DifficultyBadge';
import QuizAssessmentRunner from '../components/practice/QuizAssessmentRunner';

const DURATION_PRESETS = [
  { minutes: 30, label: '30 mins' },
  { minutes: 60, label: '1 hour' },
  { minutes: 120, label: '2 hours' },
  { minutes: 180, label: '3 hours' }
];

const CLASSIFICATION_STYLES = {
  Strong: { bg: 'var(--accent-success-light)', color: 'var(--accent-success)', border: 'rgba(16, 185, 129, 0.4)' },
  Improving: { bg: 'var(--accent-primary-light)', color: 'var(--accent-primary)', border: 'rgba(99, 102, 241, 0.4)' },
  'Needs Improvement': { bg: 'rgba(239, 68, 68, 0.14)', color: 'var(--accent-danger)', border: 'rgba(239, 68, 68, 0.4)' },
  'Not Started': { bg: 'var(--bg-tertiary)', color: 'var(--text-muted)', border: 'var(--border-color)' }
};

export default function LearningHub() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    ['overview', 'performance', 'plan', 'career', 'diagnostic'].includes(initialTab) ? initialTab : 'overview'
  );

  const { isAuthenticated } = useAuth();
  const progress = useProgress();

  const [loading, setLoading] = useState(true);
  const [isServerSynced, setIsServerSynced] = useState(false);

  // Authoritative state (from backend when signed in, or shared engine fallback locally)
  const [profile, setProfile] = useState(null);
  const [readiness, setReadiness] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [trends, setTrends] = useState({ dailyActivitySeries: [], verifiedQuizTrend: [] });
  const [weeklyTargets, setWeeklyTargets] = useState(null);
  const [plan, setPlan] = useState(null);

  // Planner controls
  const [planDuration, setPlanDuration] = useState(60);
  const [planFocusSubject, setPlanFocusSubject] = useState('all');
  const [planLoading, setPlanLoading] = useState(false);

  // Performance tab filter
  const [perfFilter, setPerfFilter] = useState('all');

  // Career preparation state
  const [selectedRoleId, setSelectedRoleId] = useState(() => getLocalCareerTarget().roleId || 'swe');
  const [selectedCompanyId, setSelectedCompanyId] = useState(() => getLocalCareerTarget().companyId || 'none');
  const [rolePrepData, setRolePrepData] = useState(null);
  const [roleQuestions, setRoleQuestions] = useState([]);

  // Diagnostic state
  const [diagSubjects, setDiagSubjects] = useState([]);
  const [diagDifficulty, setDiagDifficulty] = useState('all');
  const [diagCount, setDiagCount] = useState(10);
  const [diagPresetSession, setDiagPresetSession] = useState(null);
  const [diagLastResult, setDiagLastResult] = useState(null);
  const [diagError, setDiagError] = useState('');

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };

  const buildLocalFallback = useCallback((roleIdOverride = selectedRoleId) => {
    const localMcq = getMCQProgress();
    const localProf = buildLearningProfile({
      completedLessonIds: getCompletedTopics(),
      quizAttempts: [],
      flashcardSchedules: getFlashcardSrsMap(),
      codingProgress: getCodingProgress(),
      sqlProgress: getSQLProgress(),
      mockProgress: getMockInterviewProgress(),
      streak: getStreakData(),
      activities: [],
      targetRoleId: roleIdOverride || 'swe',
      localMcqAttempted: localMcq?.attempted || {}
    });
    const localReadiness = calculateInterviewReadiness(localProf);
    const localRecs = generateRecommendations({ profile: localProf, readiness: localReadiness });
    const localTrends = computeActivityAndQuizTrends({ profile: localProf, activities: [], days: 14 });
    const savedPlan = getLocalDailyPlan();
    const todayStr = new Date().toISOString().slice(0, 10);
    const activePlan =
      savedPlan && savedPlan.planDate === todayStr
        ? savedPlan
        : generateDailyStudyPlan({
            durationMinutes: 60,
            profile: localProf,
            recommendations: localRecs
          });

    return {
      profile: localProf,
      readiness: localReadiness,
      recommendations: localRecs,
      trends: localTrends,
      plan: activePlan,
      weeklyTargets: {
        topics: { completed: localProf.totals.completedTopicsCount, target: 10 },
        questions: { completed: localProf.totals.totalVerifiedMcqsAttempted, target: 25 },
        flashcards: { completed: localProf.totals.flashcardsReviewedCount, target: 40 },
        codingAndSql: {
          completed: localProf.totals.codingSolvedCount + localProf.totals.sqlSolvedCount,
          target: 5
        }
      }
    };
  }, []);

  const loadAllLearningData = useCallback(async () => {
    setLoading(true);
    if (isAuthenticated) {
      try {
        const [analyticsRes, recsRes, planRes, roleRes] = await Promise.all([
          learningApi.getAnalytics(),
          learningApi.getRecommendations(),
          learningApi.getPlan(),
          learningApi.getRolePreparation(selectedRoleId, {
            companyId: selectedCompanyId !== 'none' ? selectedCompanyId : null,
            saveTarget: false
          })
        ]);

        if (analyticsRes?.success) {
          setProfile({
            subjects: analyticsRes.subjects,
            countsByClassification: analyticsRes.countsByClassification,
            totals: analyticsRes.totals,
            recentTopics: analyticsRes.recentTopics || []
          });
          setReadiness(analyticsRes.readiness);
          setTrends(analyticsRes.trends || { dailyActivitySeries: [], verifiedQuizTrend: [] });
          setWeeklyTargets(analyticsRes.weeklyTargets);
        }
        if (recsRes?.success) {
          setRecommendations(recsRes.recommendations || []);
        }
        if (planRes?.success && planRes.plan) {
          setPlan(planRes.plan);
          setPlanDuration(planRes.plan.durationMinutes || 60);
          setPlanFocusSubject(planRes.plan.focusSubject || 'all');
          saveLocalDailyPlan(planRes.plan);
        }
        if (roleRes?.success) {
          setRolePrepData(roleRes.rolePreparation);
          setRoleQuestions(roleRes.roleInterviewQuestions || []);
        }
        setIsServerSynced(true);
        setLoading(false);
        return;
      } catch {
        // Graceful fallback to local computation if offline
      }
    }

    const fb = buildLocalFallback();
    setProfile(fb.profile);
    setReadiness(fb.readiness);
    setRecommendations(fb.recommendations);
    setTrends(fb.trends);
    setWeeklyTargets(fb.weeklyTargets);
    setPlan(fb.plan);
    setPlanDuration(fb.plan?.durationMinutes || 60);

    const companyObj = selectedCompanyId !== 'none' ? getCompanyById(selectedCompanyId) : null;
    const roleEval = evaluateRoleReadiness({
      roleId: selectedRoleId,
      profile: fb.profile,
      company: companyObj
    });
    const reqSet = new Set(roleEval.role.requiredSubjects);
    setRolePrepData(roleEval);
    setRoleQuestions(
      interviewQuestionsData.filter((q) => reqSet.has(normalizeSubjectSlug(q.subject))).slice(0, 12)
    );
    setIsServerSynced(false);
    setLoading(false);
  }, [isAuthenticated, selectedRoleId, selectedCompanyId, buildLocalFallback]);

  useEffect(() => {
    loadAllLearningData();
  }, [loadAllLearningData]);

  // Role & company target switcher
  const handleRoleChange = async (newRoleId, newCompanyId = selectedCompanyId, save = true) => {
    setSelectedRoleId(newRoleId);
    setSelectedCompanyId(newCompanyId);
    saveLocalCareerTarget({ roleId: newRoleId, companyId: newCompanyId !== 'none' ? newCompanyId : null });

    if (isAuthenticated) {
      try {
        const res = await learningApi.getRolePreparation(newRoleId, {
          companyId: newCompanyId !== 'none' ? newCompanyId : null,
          saveTarget: save
        });
        if (res?.success) {
          setRolePrepData(res.rolePreparation);
          setRoleQuestions(res.roleInterviewQuestions || []);
          if (save) {
            loadAllLearningData();
          }
          return;
        }
      } catch {
        // Fallback below
      }
    }
    if (profile) {
      const companyObj = newCompanyId !== 'none' ? getCompanyById(newCompanyId) : null;
      const roleEval = evaluateRoleReadiness({
        roleId: newRoleId,
        profile,
        company: companyObj
      });
      const reqSet = new Set(roleEval.role.requiredSubjects);
      setRolePrepData(roleEval);
      setRoleQuestions(
        interviewQuestionsData.filter((q) => reqSet.has(normalizeSubjectSlug(q.subject))).slice(0, 12)
      );
    }
  };

  // Generate or regenerate Daily Study Plan
  const handleGeneratePlan = async (duration = planDuration, focus = planFocusSubject) => {
    setPlanLoading(true);
    setPlanDuration(duration);
    setPlanFocusSubject(focus);

    if (isAuthenticated) {
      try {
        const res = await learningApi.generatePlan({
          durationMinutes: duration,
          focusSubject: focus,
          preserveCompleted: true
        });
        if (res?.success && res.plan) {
          setPlan(res.plan);
          saveLocalDailyPlan(res.plan);
          setPlanLoading(false);
          return;
        }
      } catch {
        // Fallback locally
      }
    }

    if (profile) {
      const nextPlan = generateDailyStudyPlan({
        durationMinutes: duration,
        profile,
        recommendations,
        existingTasks: plan?.tasks || [],
        focusSubject: focus,
        preserveCompleted: true
      });
      setPlan(nextPlan);
      saveLocalDailyPlan(nextPlan);
    }
    setPlanLoading(false);
  };

  const handleTogglePlanTask = async (taskId, currentCompleted) => {
    const nextCompleted = !currentCompleted;

    if (isAuthenticated) {
      try {
        const res = await learningApi.updatePlanTask(taskId, nextCompleted);
        if (res?.success && res.plan) {
          setPlan(res.plan);
          saveLocalDailyPlan(res.plan);
          return;
        }
      } catch {
        // Local optimistic update below
      }
    }

    if (!plan) return;
    const updatedTasks = (plan.tasks || []).map((t) =>
      t.taskId === taskId
        ? {
            ...t,
            completed: nextCompleted,
            completedAt: nextCompleted ? new Date().toISOString() : null,
            actualMinutes: nextCompleted ? t.estimatedMinutes || 15 : 0
          }
        : t
    );
    const completedCount = updatedTasks.filter((t) => t.completed).length;
    const actualStudyMinutes = updatedTasks.reduce(
      (s, t) => s + (t.completed ? Number(t.actualMinutes) || Number(t.estimatedMinutes) || 0 : 0),
      0
    );
    const updated = {
      ...plan,
      tasks: updatedTasks,
      completedCount,
      completionPercent: updatedTasks.length > 0 ? Math.round((completedCount / updatedTasks.length) * 100) : 0,
      actualStudyMinutes
    };
    setPlan(updated);
    saveLocalDailyPlan(updated);
  };

  // Start Diagnostic Assessment
  const handleStartDiagnostic = async () => {
    setDiagError('');
    setDiagLastResult(null);

    if (isAuthenticated) {
      try {
        const res = await learningApi.startDiagnostic({
          subjects: diagSubjects,
          difficulty: diagDifficulty,
          questionCount: diagCount
        });
        if (res?.success && res.diagnostic) {
          setDiagPresetSession({
            submissionId: res.diagnostic.submissionId,
            questionIds: res.diagnostic.questionIds,
            subject: res.diagnostic.subject,
            difficultyFilter: res.diagnostic.difficultyFilter,
            startedAt: res.diagnostic.startedAt
          });
          return;
        }
      } catch (err) {
        setDiagError(err?.message || 'Unable to start server diagnostic; running offline canonical diagnostic.');
      }
    }

    // Offline/guest canonical subset fallback
    const slugSet = new Set(diagSubjects);
    const pool = canonicalMcqsData.filter((q) => {
      if (slugSet.size > 0 && !slugSet.has(normalizeSubjectSlug(q.subject))) return false;
      if (diagDifficulty !== 'all' && q.difficulty !== diagDifficulty) return false;
      return true;
    });
    if (pool.length === 0) {
      setDiagError('No canonical MCQs match the chosen subjects and difficulty.');
      return;
    }
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, diagCount);
    setDiagPresetSession({
      submissionId: `diag_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      questionIds: shuffled.map((q) => q.id),
      subject: diagSubjects.length === 1 ? shuffled[0].subject : 'Diagnostic Assessment',
      difficultyFilter: diagDifficulty,
      startedAt: new Date().toISOString()
    });
  };

  const handleDiagnosticComplete = (resultObj) => {
    setDiagLastResult(resultObj);
    progress.refresh();
    loadAllLearningData();
  };

  const filteredAnalyticsSubjects = useMemo(() => {
    if (!profile?.subjects) return [];
    if (perfFilter === 'all') return profile.subjects;
    return profile.subjects.filter((s) => s.classification === perfFilter);
  }, [profile?.subjects, perfFilter]);

  if (loading && !profile) {
    return (
      <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        Calculating your personalized Interview Readiness Profile...
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Top Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.35rem', fontSize: '0.78rem', fontWeight: 700, padding: '0.2rem 0.65rem', borderRadius: 'var(--radius-full)', background: isServerSynced ? 'var(--accent-success-light)' : 'var(--accent-warning-light)', color: isServerSynced ? 'var(--accent-success)' : 'var(--accent-warning)' }}>
            {isServerSynced ? <ShieldCheck size={14} /> : <WifiOff size={14} />}
            <span>{isServerSynced ? 'Server-Verified Analytics & Readiness' : 'Local Preview Mode'}</span>
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: 0 }}>
            Personalized Learning &amp; Readiness Hub
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: '0.25rem 0 0 0' }}>
            Data-driven readiness scoring, subject diagnostics, adaptive daily study plans, and role preparation
          </p>
        </div>

        <button
          type="button"
          onClick={loadAllLearningData}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.55rem 1rem',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-primary)',
            fontSize: '0.84rem',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          <RefreshCw size={14} />
          <span>Refresh Insights</span>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
        {[
          { id: 'overview', label: 'A. Overview', icon: Compass },
          { id: 'performance', label: 'B. Subject Analytics', icon: BarChart3 },
          { id: 'plan', label: 'C. My Learning Plan', icon: Calendar },
          { id: 'career', label: 'D. Career Preparation', icon: Briefcase },
          { id: 'diagnostic', label: 'E. Diagnostic Assessment', icon: Target }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchTab(tab.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.6rem 1.05rem',
                borderRadius: 'var(--radius-md)',
                background: active ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                color: active ? '#ffffff' : 'var(--text-secondary)',
                border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer'
              }}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== TAB A: OVERVIEW ==================== */}
      {activeTab === 'overview' && readiness && profile && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          {/* Interview Readiness Hero + Classification Summary */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '1.25rem' }}>
            <div className="glass-panel" style={{ padding: '1.75rem', borderTop: '4px solid var(--accent-primary)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent-primary)', textTransform: 'uppercase' }}>
                    Interview Readiness Score
                  </div>
                  <div style={{ fontSize: '3rem', fontWeight: 900, lineHeight: 1.05, marginTop: '0.25rem' }}>
                    {readiness.overallScore}
                    <span style={{ fontSize: '1.15rem', color: 'var(--text-muted)', fontWeight: 600 }}> / 100</span>
                  </div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--accent-success)', marginTop: '0.2rem' }}>
                    {readiness.readinessBand}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div style={{ textAlign: 'right', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>EVIDENCE COVERAGE</div>
                    <div style={{ fontSize: '1.3rem', fontWeight: 800, color: readiness.coveredWeight >= 75 ? 'var(--accent-success)' : readiness.coveredWeight >= 40 ? 'var(--accent-primary)' : 'var(--accent-warning)' }}>
                      {readiness.coveredWeight}%
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                      {readiness.readyCategoriesCount}/7 categories • {readiness.confidenceLabel || 'Evaluating'}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>VERIFIED AREAS AVG</div>
                    <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>
                      {readiness.evidenceNormalizedScore !== null ? `${readiness.evidenceNormalizedScore}%` : 'N/A'}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                      Performance in scored areas
                    </div>
                  </div>
                </div>
              </div>

              <ProgressBar progress={readiness.overallScore} height={10} />

              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5, background: 'var(--bg-tertiary)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)' }}>
                <strong style={{ color: 'var(--text-primary)' }}>Normalization Policy: </strong>
                {readiness.normalizationPolicy}
              </div>

              {readiness.scoreDrivers?.length > 0 && (
                <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  {readiness.scoreDrivers.map((drv, idx) => (
                    <li key={idx}>{drv}</li>
                  ))}
                </ul>
              )}
            </div>

            {/* 7-Category Weighted Breakdown */}
            <div className="glass-panel" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>Weighted Category Breakdown</h2>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                  {readiness.readyCategoriesCount}/7 active
                </span>
              </div>

              {readiness.categories.map((cat) => {
                const isLowPerf = cat.hasEnoughData && cat.performanceBand === 'low_performance';
                const badgeColor = !cat.hasEnoughData
                  ? 'var(--accent-warning)'
                  : isLowPerf
                  ? 'var(--accent-danger)'
                  : cat.rawScore >= 75
                  ? 'var(--accent-success)'
                  : 'var(--accent-primary)';

                return (
                  <div key={cat.key} style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700 }}>
                        {cat.label} <span style={{ color: 'var(--text-muted)' }}>({cat.weight}%)</span>
                      </span>
                      {cat.hasEnoughData ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 800, color: badgeColor }}>
                          {isLowPerf && (
                            <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '0.1rem 0.45rem', borderRadius: 'var(--radius-full)', background: 'rgba(239, 68, 68, 0.14)', color: 'var(--accent-danger)' }}>
                              Low Performance
                            </span>
                          )}
                          <span>{cat.rawScore}% (+{cat.weightedContribution} pts)</span>
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-full)', background: 'var(--accent-warning-light)', color: 'var(--accent-warning)' }}>
                          Not Enough Data (0 pts)
                        </span>
                      )}
                    </div>
                    <ProgressBar progress={cat.hasEnoughData ? cat.rawScore : 0} height={6} />
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{cat.evidenceSummary}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Learning Profile & Study Material Coverage Strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '1rem' }}>
            {[
              { label: 'Strong Subjects', val: profile.countsByClassification.Strong || 0, color: 'var(--accent-success)' },
              { label: 'Improving', val: profile.countsByClassification.Improving || 0, color: 'var(--accent-primary)' },
              { label: 'Needs Improvement', val: profile.countsByClassification['Needs Improvement'] || 0, color: 'var(--accent-danger)' },
              { label: 'Overall Guides', val: `${profile.totals.completedTopicsCount}/${profile.totals.totalTopics}`, color: 'var(--accent-secondary)' },
              {
                label: `Target Role Guides`,
                val: `${profile.totals.targetSubjectCompletedTopics ?? 0}/${profile.totals.targetSubjectTotalTopics ?? 0} (${profile.totals.targetSubjectStudyMaterialPercent ?? 0}%)`,
                color: 'var(--accent-primary)'
              },
              { label: 'Active Streak', val: `${profile.totals.currentStreak}d`, color: '#f97316' }
            ].map((item) => (
              <div key={item.label} className="glass-panel" style={{ padding: '1rem 1.2rem' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{item.label}</div>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: item.color }}>{item.val}</div>
              </div>
            ))}
          </div>

          {/* Priority Recommendations + Quick Daily Plan */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
            {/* Priority Recommendations */}
            <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '1rem' }}>
                Priority Next Recommendations
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {recommendations.slice(0, 6).map((rec) => (
                  <div
                    key={rec.id}
                    style={{
                      padding: '0.9rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-tertiary)',
                      borderLeft: `3px solid ${rec.priority === 'high' ? 'var(--accent-danger)' : rec.priority === 'medium' ? 'var(--accent-warning)' : 'var(--accent-primary)'}`
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: rec.priority === 'high' ? 'var(--accent-danger)' : 'var(--accent-primary)' }}>
                        {rec.priority} priority • {rec.subject} • ~{rec.estimatedMinutes}m
                      </span>
                    </div>
                    <div style={{ fontWeight: 800, fontSize: '0.92rem', marginBottom: '0.2rem' }}>{rec.title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.45rem' }}>{rec.reason}</div>
                    <Link to={rec.link} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                      <span>Start Activity</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                ))}
              </div>
            </div>

            {/* Today's Study Plan Preview */}
            <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>Today&apos;s Study Plan</h2>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {plan?.completedCount || 0}/{plan?.tasks?.length || 0} completed • {plan?.durationMinutes || 60} min target
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchTab('plan')}
                    style={{ background: 'transparent', border: 'none', color: 'var(--accent-primary)', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
                  >
                    Manage Plan →
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {(plan?.tasks || []).map((t) => (
                    <div
                      key={t.taskId}
                      style={{
                        padding: '0.8rem 0.9rem',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-tertiary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.75rem'
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleTogglePlanTask(t.taskId, t.completed)}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', background: 'transparent', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', textAlign: 'left', padding: 0 }}
                      >
                        {t.completed ? (
                          <CheckCircle2 size={18} color="var(--accent-success)" />
                        ) : (
                          <Circle size={18} color="var(--text-muted)" />
                        )}
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.875rem', textDecoration: t.completed ? 'line-through' : 'none', opacity: t.completed ? 0.65 : 1 }}>
                            {t.title}
                          </div>
                          <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                            {t.subject} • {t.estimatedMinutes} min
                          </div>
                        </div>
                      </button>

                      <Link to={t.link} style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                        Go →
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB B: PERFORMANCE & SUBJECT ANALYTICS ==================== */}
      {activeTab === 'performance' && profile && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          {/* Study Material Completion: Overall vs Target Role */}
          <div className="glass-panel" style={{ padding: '1.35rem 1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                <span>Overall Curriculum Guides</span>
                <span>{profile.totals.completedTopicsCount}/{profile.totals.totalTopics} ({profile.totals.overallStudyMaterialPercent ?? 0}%)</span>
              </div>
              <ProgressBar progress={profile.totals.overallStudyMaterialPercent ?? 0} height={8} />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                <span>Target Role ({profile.totals.targetRoleTitle || 'Software Engineer'}) Guides</span>
                <span>{profile.totals.targetSubjectCompletedTopics ?? 0}/{profile.totals.targetSubjectTotalTopics ?? 0} ({profile.totals.targetSubjectStudyMaterialPercent ?? 0}%)</span>
              </div>
              <ProgressBar progress={profile.totals.targetSubjectStudyMaterialPercent ?? 0} height={8} />
            </div>
          </div>

          {/* Visual Analytics Charts (Real Data Only) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
            {/* 14-Day Real Study Activity Histogram */}
            <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                14-Day Study Activity Consistency
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                Real recorded study actions per day (lessons, assessments, flashcards, coding, SQL)
              </p>

              {(trends.dailyActivitySeries || []).every((d) => d.total === 0) ? (
                <div style={{ padding: '1.5rem', textAlign: 'center', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  No qualifying cloud activity events logged in the past 14 days yet.
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.35rem', height: '130px', paddingTop: '0.75rem' }}>
                  {(() => {
                    const maxAct = Math.max(1, ...trends.dailyActivitySeries.map((d) => d.total));
                    return trends.dailyActivitySeries.map((d) => {
                      const hPct = Math.round((d.total / maxAct) * 100);
                      return (
                        <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.3rem', height: '100%', justifyContent: 'flex-end' }} title={`${d.date}: ${d.total} activity event(s)`}>
                          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700 }}>{d.total > 0 ? d.total : ''}</div>
                          <div style={{ width: '100%', height: `${Math.max(6, hPct)}%`, borderRadius: '4px 4px 0 0', background: d.total > 0 ? 'var(--accent-primary)' : 'var(--bg-tertiary)' }} />
                          <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{d.date.slice(8)}</div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </div>

            {/* Verified Assessment Score Trend */}
            <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                Verified Assessment Score Trend
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                Chronological server-graded scores (offline/unverified assessments excluded)
              </p>

              {(trends.verifiedQuizTrend || []).length === 0 ? (
                <div style={{ padding: '1.5rem', textAlign: 'center', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Complete a verified Timed or Diagnostic Assessment to track your score trajectory.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  {trends.verifiedQuizTrend.slice(-6).map((item, idx) => (
                    <div key={`${item.attemptId}_${idx}`} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700 }}>
                        <span>{item.subject} ({item.correctAnswers}/{item.totalQuestions})</span>
                        <span style={{ color: item.scorePercentage >= 70 ? 'var(--accent-success)' : 'var(--accent-warning)' }}>
                          {item.scorePercentage}%
                        </span>
                      </div>
                      <ProgressBar progress={item.scorePercentage} height={7} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 22-Subject Performance Breakdown & Filter */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
                All 22 Curriculum Subjects Performance
              </h2>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                {['all', 'Strong', 'Improving', 'Needs Improvement', 'Not Started'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setPerfFilter(f)}
                    style={{
                      padding: '0.4rem 0.8rem',
                      borderRadius: 'var(--radius-full)',
                      background: perfFilter === f ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                      color: perfFilter === f ? '#ffffff' : 'var(--text-secondary)',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    {f === 'all' ? 'All (22)' : f}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.15rem' }}>
              {filteredAnalyticsSubjects.map((s) => {
                const badge = CLASSIFICATION_STYLES[s.classification] || CLASSIFICATION_STYLES['Not Started'];
                return (
                  <div key={s.slug} className="glass-panel" style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', borderTop: `3px solid ${s.color || 'var(--accent-primary)'}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '1rem' }}>{s.shortTitle}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {s.lastStudiedAt ? `Last studied: ${new Date(s.lastStudiedAt).toLocaleDateString()}` : 'Not studied yet'}
                        </div>
                      </div>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.2rem 0.6rem', borderRadius: 'var(--radius-full)', background: badge.bg, color: badge.color, border: `1px solid ${badge.border}` }}>
                        {s.classification}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.5rem', fontSize: '0.76rem' }}>
                      <div style={{ padding: '0.45rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-tertiary)' }}>
                        <div style={{ color: 'var(--text-muted)' }}>Guides</div>
                        <strong>{s.completedTopics}/{s.totalTopics} ({s.guideCompletionPercent}%)</strong>
                      </div>
                      <div style={{ padding: '0.45rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-tertiary)' }}>
                        <div style={{ color: 'var(--text-muted)' }}>MCQ Acc.</div>
                        <strong>{s.mcqAccuracy !== null ? `${s.mcqAccuracy}% (${s.verifiedMcqsAttempted})` : 'N/A'}</strong>
                      </div>
                      <div style={{ padding: '0.45rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-tertiary)' }}>
                        <div style={{ color: 'var(--text-muted)' }}>Flashcards</div>
                        <strong>{s.masteredFlashcards}/{s.flashcardsTotal}</strong>
                      </div>
                    </div>

                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      <Info size={12} style={{ verticalAlign: 'middle', marginRight: '0.25rem' }} />
                      {s.classificationReason}
                    </div>

                    {s.weakTopics?.length > 0 && (
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        {s.weakTopics.slice(0, 2).map((wt) => (
                          <Link key={wt.topicId} to={`/topic/${wt.topicId}`} style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem', borderRadius: 'var(--radius-sm)', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-danger)', fontWeight: 700 }}>
                            Revise: {wt.title}
                          </Link>
                        ))}
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '0.6rem', fontSize: '0.78rem', fontWeight: 700 }}>
                      <Link to={`/subjects/${s.slug}`} style={{ color: 'var(--accent-primary)' }}>
                        Open {s.shortTitle} Curriculum →
                      </Link>
                      <Link to={`/practice/mcqs?mode=assessment&subject=${encodeURIComponent(s.slug)}`} style={{ color: 'var(--accent-secondary)' }}>
                        Quiz →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB C: MY LEARNING PLAN & GOALS ==================== */}
      {activeTab === 'plan' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Planner Config Controls */}
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>Daily Study Planner</h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>
                Prioritizes overdue revisions, weak areas, and incomplete high-yield topics within your daily budget
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
              {DURATION_PRESETS.map((p) => (
                <button
                  key={p.minutes}
                  type="button"
                  onClick={() => handleGeneratePlan(p.minutes, planFocusSubject)}
                  disabled={planLoading}
                  style={{
                    padding: '0.45rem 0.9rem',
                    borderRadius: 'var(--radius-md)',
                    background: planDuration === p.minutes ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                    color: planDuration === p.minutes ? '#ffffff' : 'var(--text-primary)',
                    border: '1px solid var(--border-color)',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer'
                  }}
                >
                  {p.label}
                </button>
              ))}

              <select
                value={planFocusSubject}
                onChange={(e) => handleGeneratePlan(planDuration, e.target.value)}
                style={{
                  padding: '0.45rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.82rem'
                }}
              >
                <option value="all">Balanced (All Weak Areas)</option>
                {CANONICAL_SUBJECTS.map((s) => (
                  <option key={s.slug} value={s.slug}>Focus: {s.shortTitle}</option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => handleGeneratePlan(planDuration, planFocusSubject)}
                disabled={planLoading}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.45rem 0.9rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--accent-secondary)',
                  color: '#ffffff',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
              >
                <RefreshCw size={14} />
                <span>{planLoading ? 'Updating...' : 'Regenerate Plan'}</span>
              </button>
            </div>
          </div>

          {/* Study Time & Plan Completion Stats */}
          {plan && (
            <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 700 }}>PLAN COMPLETION</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 900, color: 'var(--accent-success)' }}>
                    {plan.completionPercent}% ({plan.completedCount}/{plan.tasks?.length || 0})
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 700 }}>ESTIMATED TIME</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 900 }}>{plan.estimatedTotalMinutes} mins</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 700 }}>ACTUAL LOGGED TIME</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 900, color: 'var(--accent-primary)' }}>{plan.actualStudyMinutes} mins</div>
                </div>
              </div>
              <ProgressBar progress={plan.completionPercent || 0} height={8} />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1.25rem' }}>
                {(plan.tasks || []).map((t) => (
                  <div
                    key={t.taskId}
                    style={{
                      padding: '1rem 1.15rem',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-tertiary)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.85rem',
                      borderLeft: t.completed ? '4px solid var(--accent-success)' : `4px solid ${t.priority === 'high' ? 'var(--accent-danger)' : 'var(--accent-primary)'}`
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handleTogglePlanTask(t.taskId, t.completed)}
                      style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', background: 'transparent', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', textAlign: 'left', padding: 0, flex: '1 1 300px' }}
                    >
                      {t.completed ? (
                        <CheckCircle2 size={20} color="var(--accent-success)" style={{ marginTop: '0.15rem', flexShrink: 0 }} />
                      ) : (
                        <Circle size={20} color="var(--text-muted)" style={{ marginTop: '0.15rem', flexShrink: 0 }} />
                      )}
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '0.95rem', textDecoration: t.completed ? 'line-through' : 'none', opacity: t.completed ? 0.65 : 1 }}>
                          {t.title}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                          {t.reason}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'flex', gap: '0.75rem' }}>
                          <span><Clock size={11} style={{ verticalAlign: 'middle' }} /> Est. {t.estimatedMinutes}m</span>
                          <span>{t.subject}</span>
                        </div>
                      </div>
                    </button>

                    <Link
                      to={t.link}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.45rem 0.9rem',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--accent-primary)',
                        fontWeight: 700,
                        fontSize: '0.8rem'
                      }}
                    >
                      <span>Open Activity</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Weekly Learning Targets */}
          {weeklyTargets && (
            <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '1rem' }}>Weekly Learning Targets (Last 7 Days)</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem' }}>
                {[
                  { label: 'Study Guides Completed', data: weeklyTargets.topics },
                  { label: 'Quiz & Practice Questions', data: weeklyTargets.questions },
                  { label: 'Flashcard Reviews', data: weeklyTargets.flashcards },
                  { label: 'Coding & SQL Drills', data: weeklyTargets.codingAndSql }
                ].map((wt) => {
                  const pct = Math.min(100, Math.round(((wt.data?.completed || 0) / Math.max(1, wt.data?.target || 1)) * 100));
                  return (
                    <div key={wt.label} style={{ padding: '1rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.45rem' }}>
                        <span>{wt.label}</span>
                        <span>{wt.data?.completed || 0}/{wt.data?.target || 0}</span>
                      </div>
                      <ProgressBar progress={pct} height={7} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB D: CAREER & ROLE PREPARATION ==================== */}
      {activeTab === 'career' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', flex: '1 1 420px' }}>
              <div style={{ flex: '1 1 220px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                  TARGET JOB ROLE
                </label>
                <select
                  value={selectedRoleId}
                  onChange={(e) => handleRoleChange(e.target.value, selectedCompanyId, true)}
                  style={{ width: '100%', padding: '0.55rem 0.8rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '0.875rem' }}
                >
                  {CAREER_ROLES.map((r) => (
                    <option key={r.id} value={r.id}>{r.title}</option>
                  ))}
                </select>
              </div>

              <div style={{ flex: '1 1 220px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                  TARGET COMPANY (OPTIONAL)
                </label>
                <select
                  value={selectedCompanyId}
                  onChange={(e) => handleRoleChange(selectedRoleId, e.target.value, true)}
                  style={{ width: '100%', padding: '0.55rem 0.8rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '0.875rem' }}
                >
                  <option value="none">Generic Role Preparation Only</option>
                  {companiesData.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.tier})</option>
                  ))}
                </select>
              </div>
            </div>

            {rolePrepData && (
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>ROLE READINESS</div>
                <div style={{ fontSize: '2.1rem', fontWeight: 900, color: 'var(--accent-primary)', lineHeight: 1 }}>
                  {rolePrepData.roleReadinessScore}%
                </div>
              </div>
            )}
          </div>

          {rolePrepData && (
            <>
              <div className="glass-panel" style={{ padding: '1.5rem' }}>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                  {rolePrepData.role.title} — Required Technical Subjects ({rolePrepData.subjectsWithEvidence}/{rolePrepData.totalRequiredSubjects} active)
                </h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                  {rolePrepData.role.description}
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.85rem' }}>
                  {rolePrepData.requiredSubjectDetails.map((rs) => {
                    const badge = CLASSIFICATION_STYLES[rs.classification] || CLASSIFICATION_STYLES['Not Started'];
                    return (
                      <Link
                        key={rs.slug}
                        to={`/subjects/${rs.slug}`}
                        style={{ padding: '0.95rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)', textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ fontSize: '0.9rem' }}>{rs.shortTitle}</strong>
                          <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-full)', background: badge.bg, color: badge.color }}>
                            {rs.classification}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          Guides: {rs.guideCompletionPercent}% • MCQ: {rs.mcqAccuracy !== null ? `${rs.mcqAccuracy}%` : 'N/A'}
                        </div>
                      </Link>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1.25rem' }}>
                  {rolePrepData.codingSummary?.required && (
                    <Link to="/coding" style={{ padding: '0.5rem 0.9rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)', fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                      Coding Practice ({rolePrepData.codingSummary.solved}/{rolePrepData.codingSummary.total} solved) →
                    </Link>
                  )}
                  {rolePrepData.sqlSummary?.required && (
                    <Link to="/sql" style={{ padding: '0.5rem 0.9rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)', fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-secondary)' }}>
                      SQL Practice ({rolePrepData.sqlSummary.solved}/{rolePrepData.sqlSummary.total} solved) →
                    </Link>
                  )}
                  <Link to="/mock-interview" style={{ padding: '0.5rem 0.9rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)', fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-important)' }}>
                    Practice Mock Interview →
                  </Link>
                </div>
              </div>

              {/* Company-Specific Material (Distinct from Generic Role Material) */}
              {rolePrepData.companyContext && (
                <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: '4px solid var(--accent-important)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Building2 size={18} color="var(--accent-important)" />
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>
                        Company-Specific Guide: {rolePrepData.companyContext.name}
                      </h3>
                    </div>
                    <Link to={`/companies/${rolePrepData.companyContext.id}`} style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-important)' }}>
                      Open Full Company Checklist →
                    </Link>
                  </div>

                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {rolePrepData.companyContext.hiringProcessNote}
                  </p>

                  {rolePrepData.companyContext.questions?.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.85rem' }}>
                      {rolePrepData.companyContext.questions.slice(0, 4).map((q) => (
                        <div key={q.id} style={{ padding: '0.85rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)' }}>
                          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-important)' }}>
                            Company Question • {q.topic} ({q.difficulty})
                          </div>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', marginTop: '0.2rem' }}>{q.question}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Generic Role Interview Q&A & Recommended Guides */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
                <div className="glass-panel" style={{ padding: '1.5rem' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '0.85rem' }}>
                    Recommended Study Guides (Generic Role Curriculum)
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    {rolePrepData.recommendedGuides.map((g) => (
                      <Link key={g.id} to={`/topic/${g.id}`} style={{ padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-tertiary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        <span>{g.subject}: {g.title}</span>
                        <span style={{ color: 'var(--accent-primary)' }}>{g.estimatedMinutes}m →</span>
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="glass-panel" style={{ padding: '1.5rem' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '0.85rem' }}>
                    Role-Aligned Technical Q&amp;A ({roleQuestions.length})
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    {roleQuestions.slice(0, 5).map((q) => (
                      <div key={q.id} style={{ padding: '0.65rem 0.85rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-tertiary)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                          <span>{q.subject}</span>
                          <DifficultyBadge difficulty={q.difficulty || 'medium'} />
                        </div>
                        <div style={{ fontSize: '0.84rem', fontWeight: 700, marginTop: '0.2rem' }}>{q.interviewerPrompt}</div>
                      </div>
                    ))}
                    <Link to="/questions" style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-primary)', marginTop: '0.25rem' }}>
                      Browse Full Interview Q&amp;A Bank →
                    </Link>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ==================== TAB E: DIAGNOSTIC ASSESSMENT ==================== */}
      {activeTab === 'diagnostic' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {!diagPresetSession ? (
            <div className="glass-panel" style={{ padding: '2rem', maxWidth: '820px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0 }}>Diagnostic Technical Assessment</h2>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0.3rem 0 0 0' }}>
                  Calibrate your readiness profile using server-graded questions from the canonical 180-MCQ bank and immediately update your weak-area recommendations.
                </p>
              </div>

              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                  Select Target Subjects (leave empty for balanced multi-subject diagnostic)
                </div>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  {CANONICAL_SUBJECTS.map((s) => {
                    const picked = diagSubjects.includes(s.slug);
                    return (
                      <button
                        key={s.slug}
                        type="button"
                        onClick={() =>
                          setDiagSubjects((prev) =>
                            picked ? prev.filter((x) => x !== s.slug) : [...prev, s.slug]
                          )
                        }
                        style={{
                          padding: '0.35rem 0.7rem',
                          borderRadius: 'var(--radius-full)',
                          background: picked ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                          color: picked ? '#ffffff' : 'var(--text-secondary)',
                          border: '1px solid var(--border-color)',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {s.shortTitle}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.35rem' }}>Difficulty</label>
                  <select
                    value={diagDifficulty}
                    onChange={(e) => setDiagDifficulty(e.target.value)}
                    style={{ padding: '0.5rem 0.85rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                  >
                    <option value="all">All Difficulties</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.35rem' }}>Question Count</label>
                  <select
                    value={diagCount}
                    onChange={(e) => setDiagCount(Number(e.target.value))}
                    style={{ padding: '0.5rem 0.85rem', borderRadius: 'var(--radius-sm)', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                  >
                    <option value={5}>5 Questions</option>
                    <option value={10}>10 Questions</option>
                    <option value={15}>15 Questions</option>
                  </select>
                </div>
              </div>

              {diagError && (
                <div style={{ padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-danger)', fontSize: '0.84rem' }}>
                  {diagError}
                </div>
              )}

              <div>
                <button
                  type="button"
                  onClick={handleStartDiagnostic}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.75rem 1.45rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--accent-primary)',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: 800,
                    fontSize: '0.925rem',
                    cursor: 'pointer'
                  }}
                >
                  <Play size={16} fill="currentColor" />
                  <span>Start Diagnostic Assessment</span>
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <QuizAssessmentRunner
                presetSession={diagPresetSession}
                onAssessmentComplete={handleDiagnosticComplete}
                onExit={() => setDiagPresetSession(null)}
              />

              {diagLastResult && recommendations.length > 0 && (
                <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: '4px solid var(--accent-primary)' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '0.75rem' }}>
                    Updated Post-Diagnostic Recommendations
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.75rem' }}>
                    {recommendations.slice(0, 4).map((r) => (
                      <Link key={r.id} to={r.link} style={{ padding: '0.85rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)', textDecoration: 'none', color: 'inherit' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--accent-primary)' }}>{r.subject}</div>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem', marginTop: '0.2rem' }}>{r.title}</div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
