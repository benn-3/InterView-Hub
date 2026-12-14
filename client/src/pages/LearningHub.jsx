import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Compass,
  Calendar,
  Briefcase,
  Target,
  RefreshCw,
  ShieldCheck,
  WifiOff,
  BarChart3,
  AlertCircle,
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
  saveLocalCareerTarget,
} from '../utils/storage';
import {
  buildLearningProfile,
  calculateInterviewReadiness,
  generateRecommendations,
  generateDailyStudyPlan,
  computeActivityAndQuizTrends,
  evaluateRoleReadiness,
} from '../../../shared/utils/readinessEngine';
import {
  CANONICAL_SUBJECTS,
  CAREER_ROLES,
  normalizeSubjectSlug,
} from '../../../shared/data/curriculumCatalog';
import { canonicalMcqsData } from '../../../shared/data/mcqBank';
import { companiesData, getCompanyById } from '../data/companiesData';
import { interviewQuestionsData } from '../data/interviewQuestions';
import LearningOverview from '../components/learning/LearningOverview';
import SubjectAnalyticsTab from '../components/learning/SubjectAnalyticsTab';
import LearningPlanTab from '../components/learning/LearningPlanTab';
import CareerPrepTab from '../components/learning/CareerPrepTab';
import DiagnosticTab from '../components/learning/DiagnosticTab';
import './LearningHub.css';

const SUBJECT_META_BY_SLUG = new Map(CANONICAL_SUBJECTS.map((s) => [s.slug, s]));
const VALID_TABS = ['overview', 'performance', 'plan', 'career', 'diagnostic'];

const TABS = [
  { id: 'overview', label: 'Overview', icon: Compass },
  { id: 'performance', label: 'Subjects & Analytics', icon: BarChart3 },
  { id: 'plan', label: 'Learning Plan', icon: Calendar },
  { id: 'career', label: 'Career Prep', icon: Briefcase },
  { id: 'diagnostic', label: 'Diagnostic', icon: Target },
];

export default function LearningHub() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    VALID_TABS.includes(urlTab) ? urlTab : 'overview'
  );

  useEffect(() => {
    const nextTab = VALID_TABS.includes(urlTab) ? urlTab : 'overview';
    setActiveTab((prev) => (prev !== nextTab ? nextTab : prev));
  }, [urlTab]);

  const { isAuthenticated } = useAuth();
  const progress = useProgress();

  const [loading, setLoading] = useState(true);
  const [syncWarning, setSyncWarning] = useState('');
  const [isServerSynced, setIsServerSynced] = useState(false);

  const [profile, setProfile] = useState(null);
  const [readiness, setReadiness] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [trends, setTrends] = useState({ dailyActivitySeries: [], verifiedQuizTrend: [] });
  const [weeklyTargets, setWeeklyTargets] = useState(null);
  const [plan, setPlan] = useState(null);

  // Planner state
  const [planDuration, setPlanDuration] = useState(60);
  const [planFocusSubject, setPlanFocusSubject] = useState('all');
  const [planLoading, setPlanLoading] = useState(false);

  // Subject search, category, classification filter & sort state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [perfFilter, setPerfFilter] = useState('all');
  const [sortBy, setSortBy] = useState('default');

  // Career preparation state
  const [selectedRoleId, setSelectedRoleId] = useState(() => getLocalCareerTarget().roleId || 'swe');
  const [selectedCompanyId, setSelectedCompanyId] = useState(() => getLocalCareerTarget().companyId || 'none');
  const [rolePrepData, setRolePrepData] = useState(null);
  const [roleQuestions, setRoleQuestions] = useState([]);

  // Diagnostic assessment state
  const [diagSubjects, setDiagSubjects] = useState([]);
  const [diagDifficulty, setDiagDifficulty] = useState('all');
  const [diagCount, setDiagCount] = useState(10);
  const [diagPresetSession, setDiagPresetSession] = useState(null);
  const [diagLastResult, setDiagLastResult] = useState(null);
  const [diagError, setDiagError] = useState('');

  const switchTab = useCallback(
    (tabId) => {
      setActiveTab(tabId);
      const next = new URLSearchParams(searchParams);
      next.set('tab', tabId);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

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
      localMcqAttempted: localMcq?.attempted || {},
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
            recommendations: localRecs,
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
          target: 5,
        },
      },
    };
  }, [selectedRoleId]);

  const loadAllLearningData = useCallback(async () => {
    setLoading(true);
    setSyncWarning('');

    if (isAuthenticated) {
      try {
        const [analyticsRes, recsRes, planRes, roleRes] = await Promise.all([
          learningApi.getAnalytics(),
          learningApi.getRecommendations(),
          learningApi.getPlan(),
          learningApi.getRolePreparation(selectedRoleId, {
            companyId: selectedCompanyId !== 'none' ? selectedCompanyId : null,
            saveTarget: false,
          }),
        ]);

        if (analyticsRes?.success) {
          setProfile({
            subjects: analyticsRes.subjects,
            countsByClassification: analyticsRes.countsByClassification,
            totals: analyticsRes.totals,
            recentTopics: analyticsRes.recentTopics || [],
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
        setSyncWarning('Server learning analytics could not be reached. Displaying local browser readiness calculations.');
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
      company: companyObj,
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

  const handleRoleChange = async (newRoleId, newCompanyId = selectedCompanyId, save = true) => {
    setSelectedRoleId(newRoleId);
    setSelectedCompanyId(newCompanyId);
    saveLocalCareerTarget({ roleId: newRoleId, companyId: newCompanyId !== 'none' ? newCompanyId : null });

    if (isAuthenticated) {
      try {
        const res = await learningApi.getRolePreparation(newRoleId, {
          companyId: newCompanyId !== 'none' ? newCompanyId : null,
          saveTarget: save,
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
        // Fallback locally below
      }
    }
    if (profile) {
      const companyObj = newCompanyId !== 'none' ? getCompanyById(newCompanyId) : null;
      const roleEval = evaluateRoleReadiness({
        roleId: newRoleId,
        profile,
        company: companyObj,
      });
      const reqSet = new Set(roleEval.role.requiredSubjects);
      setRolePrepData(roleEval);
      setRoleQuestions(
        interviewQuestionsData.filter((q) => reqSet.has(normalizeSubjectSlug(q.subject))).slice(0, 12)
      );
    }
  };

  const handleGeneratePlan = async (duration = planDuration, focus = planFocusSubject) => {
    setPlanLoading(true);
    setPlanDuration(duration);
    setPlanFocusSubject(focus);

    if (isAuthenticated) {
      try {
        const res = await learningApi.generatePlan({
          durationMinutes: duration,
          focusSubject: focus,
          preserveCompleted: true,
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
        preserveCompleted: true,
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
        // Optimistic local fallback below
      }
    }

    if (!plan) return;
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
      (s, t) => s + (t.completed ? Number(t.actualMinutes) || Number(t.estimatedMinutes) || 0 : 0),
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
  };

  const handleStartDiagnostic = async () => {
    setDiagError('');
    setDiagLastResult(null);

    if (isAuthenticated) {
      try {
        const res = await learningApi.startDiagnostic({
          subjects: diagSubjects,
          difficulty: diagDifficulty,
          questionCount: diagCount,
        });
        if (res?.success && res.diagnostic) {
          setDiagPresetSession({
            submissionId: res.diagnostic.submissionId,
            questionIds: res.diagnostic.questionIds,
            subject: res.diagnostic.subject,
            difficultyFilter: res.diagnostic.difficultyFilter,
            startedAt: res.diagnostic.startedAt,
          });
          return;
        }
      } catch (err) {
        setDiagError(err?.message || 'Unable to start server diagnostic; running offline canonical diagnostic.');
      }
    }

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
      startedAt: new Date().toISOString(),
    });
  };

  const handleDiagnosticComplete = (resultObj) => {
    setDiagLastResult(resultObj);
    progress.refresh();
    loadAllLearningData();
  };

  // Enrich subjects with canonical category and description for structured browsing
  const enrichedSubjects = useMemo(() => {
    return (profile?.subjects || []).map((s) => {
      const meta = SUBJECT_META_BY_SLUG.get(s.slug);
      return {
        ...s,
        category: s.category || meta?.category || 'Technical Curriculum',
        description: s.description || meta?.description || '',
      };
    });
  }, [profile?.subjects]);

  const subjectCategories = useMemo(() => {
    const ordered = [];
    const seen = new Set();
    for (const s of enrichedSubjects) {
      if (s.category && !seen.has(s.category)) {
        seen.add(s.category);
        ordered.push(s.category);
      }
    }
    return ordered;
  }, [enrichedSubjects]);

  const filteredAndSortedSubjects = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = enrichedSubjects.filter((s) => {
      if (perfFilter !== 'all' && s.classification !== perfFilter) return false;
      if (selectedCategory !== 'All' && s.category !== selectedCategory) return false;
      if (q) {
        const hay = `${s.title} ${s.shortTitle} ${s.category} ${s.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'progress_desc') {
      return [...list].sort((a, b) => (b.guideCompletionPercent || 0) - (a.guideCompletionPercent || 0));
    }
    if (sortBy === 'progress_asc') {
      return [...list].sort((a, b) => (a.guideCompletionPercent || 0) - (b.guideCompletionPercent || 0));
    }
    if (sortBy === 'priority') {
      const rank = { 'Needs Improvement': 0, Improving: 1, 'Not Started': 2, Strong: 3 };
      return [...list].sort((a, b) => (rank[a.classification] ?? 9) - (rank[b.classification] ?? 9));
    }
    if (sortBy === 'name') {
      return [...list].sort((a, b) => (a.shortTitle || a.title).localeCompare(b.shortTitle || b.title));
    }
    return list;
  }, [enrichedSubjects, perfFilter, selectedCategory, searchTerm, sortBy]);

  const groupedFilteredSubjects = useMemo(() => {
    const groupsMap = new Map();
    for (const s of filteredAndSortedSubjects) {
      const cat = s.category || 'Technical Curriculum';
      if (!groupsMap.has(cat)) groupsMap.set(cat, []);
      groupsMap.get(cat).push(s);
    }
    return Array.from(groupsMap.entries()).map(([category, items]) => ({ category, items }));
  }, [filteredAndSortedSubjects]);

  const clearSubjectFilters = useCallback(() => {
    setSearchTerm('');
    setSelectedCategory('All');
    setPerfFilter('all');
    setSortBy('default');
  }, []);

  if (loading && !profile) {
    return (
      <div className="page-stack" role="status" aria-live="polite" aria-label="Loading Learning Hub">
        <div className="route-loader">
          <div className="route-loader-bar" style={{ width: '42%', height: '26px' }} />
          <div className="route-loader-bar" style={{ width: '68%' }} />
          <div className="lh-split-two">
            <div className="route-loader-card" style={{ height: '220px' }} />
            <div className="route-loader-card" style={{ height: '220px' }} />
          </div>
          <div className="lh-kpi-strip">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="route-loader-card" style={{ height: '82px' }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <header className="page-header">
        <div className="page-header-meta">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
            <span className={`lh-sync-badge ${isServerSynced ? 'lh-sync-badge--cloud' : 'lh-sync-badge--local'}`}>
              {isServerSynced ? (
                <>
                  <ShieldCheck size={13} aria-hidden="true" />
                  <span>Server-Verified Analytics &amp; Readiness</span>
                </>
              ) : (
                <>
                  <WifiOff size={13} aria-hidden="true" />
                  <span>Local Preview Mode</span>
                </>
              )}
            </span>
          </div>
          <h1 className="page-title">Personalized Learning &amp; Readiness Hub</h1>
          <p className="page-subtitle">
            Track readiness across all {enrichedSubjects.length || CANONICAL_SUBJECTS.length} subjects, manage your daily study plan, and run diagnostic assessments.
          </p>
        </div>

        <div className="lh-header-actions">
          <button type="button" className="btn-secondary" onClick={loadAllLearningData}>
            <RefreshCw size={14} aria-hidden="true" />
            <span>Refresh Insights</span>
          </button>
        </div>
      </header>

      {syncWarning && (
        <div className="status-banner status-banner--warning" role="status">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          <span style={{ flex: 1 }}>{syncWarning}</span>
        </div>
      )}

      {/* Navigation Tab Strip */}
      <div className="lh-tab-bar-wrap">
        <div className="tab-strip" role="tablist" aria-label="Learning Hub sections">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`lh-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`lh-panel-${tab.id}`}
                className={`tab-btn ${active ? 'active' : ''}`}
                onClick={() => switchTab(tab.id)}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div role="tabpanel" id={`lh-panel-${activeTab}`} aria-labelledby={`lh-tab-${activeTab}`}>

      {activeTab === 'overview' && readiness && profile && (
        <LearningOverview
          readiness={readiness}
          profile={profile}
          recommendations={recommendations}
          plan={plan}
          onToggleTask={handleTogglePlanTask}
          onManagePlan={() => switchTab('plan')}
          onOpenSubjects={() => switchTab('performance')}
        />
      )}

      {activeTab === 'performance' && profile && (
        <SubjectAnalyticsTab
          profile={{ ...profile, subjects: enrichedSubjects }}
          trends={trends}
          filteredSubjects={filteredAndSortedSubjects}
          groupedSubjects={groupedFilteredSubjects}
          categories={subjectCategories}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          statusFilter={perfFilter}
          onStatusChange={setPerfFilter}
          sortBy={sortBy}
          onSortChange={setSortBy}
          onClearFilters={clearSubjectFilters}
        />
      )}

      {activeTab === 'plan' && (
        <LearningPlanTab
          plan={plan}
          planDuration={planDuration}
          planFocusSubject={planFocusSubject}
          planLoading={planLoading}
          canonicalSubjects={CANONICAL_SUBJECTS}
          weeklyTargets={weeklyTargets}
          onGeneratePlan={handleGeneratePlan}
          onToggleTask={handleTogglePlanTask}
        />
      )}

      {activeTab === 'career' && (
        <CareerPrepTab
          selectedRoleId={selectedRoleId}
          selectedCompanyId={selectedCompanyId}
          careerRoles={CAREER_ROLES}
          companiesData={companiesData}
          rolePrepData={rolePrepData}
          roleQuestions={roleQuestions}
          onRoleChange={handleRoleChange}
        />
      )}

      {activeTab === 'diagnostic' && (
        <DiagnosticTab
          canonicalSubjects={CANONICAL_SUBJECTS}
          diagSubjects={diagSubjects}
          diagDifficulty={diagDifficulty}
          diagCount={diagCount}
          diagPresetSession={diagPresetSession}
          diagLastResult={diagLastResult}
          diagError={diagError}
          recommendations={recommendations}
          onToggleSubject={(slug, picked) =>
            setDiagSubjects((prev) =>
              picked ? prev.filter((x) => x !== slug) : [...prev, slug]
            )
          }
          onDifficultyChange={setDiagDifficulty}
          onCountChange={setDiagCount}
          onStartDiagnostic={handleStartDiagnostic}
          onDiagnosticComplete={handleDiagnosticComplete}
          onExitDiagnostic={() => setDiagPresetSession(null)}
        />
      )}
      </div>
    </div>
  );
}
