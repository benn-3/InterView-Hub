import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Brain,
  Timer,
  BarChart3,
  BookOpen,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  Layers,
  List,
  Focus,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { matchesSubject } from '../contentRegistry';
import { usePublishedContent } from '../hooks/usePublishedContent';
import { getMCQProgress, saveMCQAttempt } from '../utils/storage';
import { quizApi } from '../services/api';
import { useProgress } from '../hooks/useProgress';
import MCQSubjectGrid from '../components/practice/MCQSubjectGrid';
import MCQCard from '../components/practice/MCQCard';
import QuizAssessmentRunner from '../components/practice/QuizAssessmentRunner';
import QuizHistoryPanel from '../components/practice/QuizHistoryPanel';
import EmptyState from '../components/common/EmptyState';
import ProgressBar from '../components/common/ProgressBar';
import '../styles/mcqs.css';

const VALID_MODES = ['browse', 'assessment', 'history'];
const PAGE_SIZE = 10;

export default function MCQsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlMode = searchParams.get('mode');
  const urlSubject = searchParams.get('subject') || 'all';

  const [activeMode, setActiveMode] = useState(
    VALID_MODES.includes(urlMode) ? urlMode : 'browse'
  );
  const [selectedSubject, setSelectedSubject] = useState(urlSubject);
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSubjectsGrid, setShowSubjectsGrid] = useState(true);
  const [browseStyle, setBrowseStyle] = useState('list'); // 'list' | 'focus'
  const [currentPage, setCurrentPage] = useState(1);
  const [focusIdx, setFocusIdx] = useState(0);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  // Sync reactive URL parameter changes (e.g. Back/Forward or deep links)
  useEffect(() => {
    const nextMode = VALID_MODES.includes(urlMode) ? urlMode : 'browse';
    setActiveMode((prev) => (prev !== nextMode ? nextMode : prev));
  }, [urlMode]);

  useEffect(() => {
    setSelectedSubject(urlSubject || 'all');
  }, [urlSubject]);

  const progress = useProgress();
  const [mcqProgress, setMcqProgress] = useState(() => getMCQProgress());
  const attemptedMap = mcqProgress.attempted || {};

  const {
    items: mcqsData,
    loading: loadingMcqs,
    error: mcqsError,
    reload: reloadMcqs,
  } = usePublishedContent('mcqs', { limit: 500 });

  const {
    items: rawSubjects,
    loading: loadingSubjects,
  } = usePublishedContent('subjects', { limit: 100 });

  const publishedSubjects = useMemo(() => {
    return rawSubjects.map((s) => ({
      slug: s.slug || s.id || s.itemId,
      shortTitle: s.shortTitle || s.title,
      title: s.title,
      category: s.category || 'Core CS',
    }));
  }, [rawSubjects]);

  // Build subject browse metrics strictly from runtime published mcqs + attemptedMap
  const subjectCards = useMemo(() => {
    return publishedSubjects
      .map((subj) => {
        const pool = mcqsData.filter((m) => matchesSubject(m.subject, subj.slug));
        let attemptedCount = 0;
        let correctCount = 0;
        for (const m of pool) {
          const rec = attemptedMap[m.id];
          if (rec) {
            attemptedCount += 1;
            if (rec.isCorrect) correctCount += 1;
          }
        }
        return {
          slug: subj.slug,
          shortTitle: subj.shortTitle,
          category: subj.category,
          totalCount: pool.length,
          attemptedCount,
          accuracy: attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : null,
        };
      })
      .filter((s) => s.totalCount > 0);
  }, [publishedSubjects, mcqsData, attemptedMap]);

  const filteredMCQs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mcqsData.filter((m) => {
      if (selectedSubject !== 'all' && !matchesSubject(m.subject, selectedSubject)) return false;
      if (selectedDifficulty !== 'all' && m.difficulty !== selectedDifficulty) return false;
      const att = attemptedMap[m.id];
      if (statusFilter === 'unattempted' && att) return false;
      if (statusFilter === 'correct' && (!att || !att.isCorrect)) return false;
      if (statusFilter === 'incorrect' && (!att || att.isCorrect)) return false;
      if (q) {
        const tagsStr = Array.isArray(m.tags) ? m.tags.join(' ') : '';
        const hay = `${m.question} ${m.subject} ${tagsStr}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mcqsData, selectedSubject, selectedDifficulty, statusFilter, searchQuery, attemptedMap]);

  useEffect(() => {
    setCurrentPage(1);
    setFocusIdx(0);
  }, [selectedSubject, selectedDifficulty, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredMCQs.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedMCQs = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredMCQs.slice(start, start + PAGE_SIZE);
  }, [filteredMCQs, safePage]);

  const safeFocusIdx = Math.min(focusIdx, Math.max(0, filteredMCQs.length - 1));
  const focusedQuestion = filteredMCQs[safeFocusIdx] || null;

  const handleModeChange = useCallback(
    (mode, subjectOverride = null) => {
      setActiveMode(mode);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set('mode', mode);
      if (subjectOverride !== null) {
        setSelectedSubject(subjectOverride);
        if (subjectOverride === 'all') nextParams.delete('subject');
        else nextParams.set('subject', subjectOverride);
      }
      setSearchParams(nextParams, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const handleAttempt = async (questionId, selectedIdx) => {
    const questionObj = mcqsData.find((m) => m.id === questionId);
    try {
      const res = await quizApi.saveAttempt({
        quizId: `mcq_${questionId}`,
        subject: questionObj?.subject || (selectedSubject !== 'all' ? selectedSubject : 'MCQs'),
        mode: 'practice',
        totalQuestions: 1,
        answers: [{ questionId, selectedOption: selectedIdx }],
      });
      const grading = res?.grading || {};
      const verifiedCorrect = Boolean(grading.isCorrect);
      saveMCQAttempt(questionId, selectedIdx, verifiedCorrect);
      setMcqProgress(getMCQProgress());
      progress.refresh();
      return {
        isCorrect: verifiedCorrect,
        correctOption: grading.correctOption ?? null,
        explanation: grading.explanation || '',
      };
    } catch {
      return { offlineUnverified: true };
    }
  };

  const handleAssessmentComplete = () => {
    progress.refresh();
    setHistoryRefreshKey((k) => k + 1);
  };

  const handleClearFilters = () => {
    setSelectedSubject('all');
    setSelectedDifficulty('all');
    setStatusFilter('all');
    setSearchQuery('');
  };

  const attemptedCount = Object.keys(attemptedMap).length;
  const accuracy =
    attemptedCount > 0 ? Math.round(((mcqProgress.correctCount || 0) / attemptedCount) * 100) : 0;

  const hasActiveFilters =
    selectedSubject !== 'all' ||
    selectedDifficulty !== 'all' ||
    statusFilter !== 'all' ||
    Boolean(searchQuery.trim());

  return (
    <div className="page-stack">
      <div>
        <Link to="/practice" className="mcq-inline-link" style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-3)' }}>
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to Practice Hub</span>
        </Link>

        <header className="page-header">
          <div className="page-header-meta">
            <h1 className="page-title">Interview MCQs &amp; Assessments</h1>
            <p className="page-subtitle">
              Browse {mcqsData.length} conceptual MCQs across {subjectCards.length} subjects, launch timed server-graded quizzes, and track accuracy.
            </p>
          </div>

          <button
            type="button"
            className="btn-primary"
            onClick={() => handleModeChange('assessment')}
          >
            <Brain size={15} aria-hidden="true" />
            <span>Start Timed Assessment</span>
          </button>
        </header>
      </div>

      {/* Overall Question Statistics */}
      <section aria-label="MCQ practice statistics" className="mcq-stats-strip">
        <div className="kpi-tile">
          <span className="kpi-label">Attempted</span>
          <span className="kpi-value">
            {attemptedCount} / {mcqsData.length}
          </span>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label" style={{ color: 'var(--status-success-text)' }}>Correct</span>
          <span className="kpi-value" style={{ color: 'var(--status-success-text)' }}>
            {mcqProgress.correctCount || 0}
          </span>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label" style={{ color: 'var(--status-danger-text)' }}>Incorrect</span>
          <span className="kpi-value" style={{ color: 'var(--status-danger-text)' }}>
            {mcqProgress.incorrectCount || 0}
          </span>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label" style={{ color: 'var(--accent-secondary)' }}>Accuracy</span>
          <span className="kpi-value" style={{ color: 'var(--accent-secondary)' }}>
            {accuracy}%
          </span>
        </div>
      </section>

      {/* Mode Switcher Tabs */}
      <div>
        <div className="tab-strip" role="tablist" aria-label="MCQ Practice modes">
          {[
            { id: 'browse', label: 'Browse & Practice', icon: BookOpen },
            { id: 'assessment', label: 'Timed Assessment', icon: Timer },
            { id: 'history', label: 'Quiz History & Analytics', icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeMode === tab.id;
            return (
              <button
                key={tab.id}
                id={`mcq-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`mcq-panel-${tab.id}`}
                className={`tab-btn ${active ? 'active' : ''}`}
                onClick={() => handleModeChange(tab.id)}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div role="tabpanel" id={`mcq-panel-${activeMode}`} aria-labelledby={`mcq-tab-${activeMode}`}>
        {/* MODE 1: BROWSE & PRACTICE */}
        {activeMode === 'browse' && (
          <div className="page-stack" style={{ gap: 'var(--space-6)' }}>
            {/* Subject Directory (collapsed automatically when user filters, or toggleable) */}
            {!hasActiveFilters && showSubjectsGrid && (
              <MCQSubjectGrid
                subjectCards={subjectCards}
                onSelectBrowseSubject={(slug) => {
                  setSelectedSubject(slug);
                  setBrowseStyle('focus');
                }}
                onStartSubjectAssessment={(slug) => handleModeChange('assessment', slug)}
              />
            )}

            {/* Search & Filters */}
            <section className="surface-card" aria-label="Filter MCQ questions">
              <div className="mcq-filter-bar">
                <div className="form-field">
                  <label htmlFor="mcq-browse-search">Search questions or tags</label>
                  <div className="mcq-search-wrap">
                    <Search size={15} className="mcq-search-icon" aria-hidden="true" />
                    <input
                      id="mcq-browse-search"
                      type="text"
                      className="form-input mcq-search-input"
                      placeholder="Search polymorphism, deadlock, JOIN..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        className="mcq-search-clear"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="mcq-filter-subject">Subject</label>
                  <select
                    id="mcq-filter-subject"
                    className="form-select"
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                  >
                    <option value="all">All Subjects</option>
                    {publishedSubjects.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.shortTitle}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="mcq-filter-difficulty">Difficulty</label>
                  <select
                    id="mcq-filter-difficulty"
                    className="form-select"
                    value={selectedDifficulty}
                    onChange={(e) => setSelectedDifficulty(e.target.value)}
                  >
                    <option value="all">All Difficulties</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="mcq-filter-status">Status</label>
                  <select
                    id="mcq-filter-status"
                    className="form-select"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">All Statuses</option>
                    <option value="unattempted">Unattempted</option>
                    <option value="correct">Answered Correctly</option>
                    <option value="incorrect">Needs Review (Incorrect)</option>
                  </select>
                </div>

                {hasActiveFilters && (
                  <button type="button" className="btn-secondary" onClick={handleClearFilters}>
                    Reset
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)', marginTop: 'var(--space-4)', paddingTop: 'var(--space-3)', borderTop: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 'var(--text-meta)', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {filteredMCQs.length} matching question{filteredMCQs.length === 1 ? '' : 's'}
                  </span>

                  {!hasActiveFilters && (
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ minHeight: '30px', padding: '0.2rem 0.6rem', fontSize: '0.78rem' }}
                      onClick={() => setShowSubjectsGrid((v) => !v)}
                    >
                      <Layers size={13} aria-hidden="true" />
                      <span>{showSubjectsGrid ? 'Hide Subject Cards' : 'Show Subject Cards'}</span>
                    </button>
                  )}
                </div>

                <div className="tab-strip" role="group" aria-label="Practice view layout">
                  <button
                    type="button"
                    className={`tab-btn ${browseStyle === 'list' ? 'active' : ''}`}
                    style={{ minHeight: '30px', padding: '0.25rem 0.65rem', fontSize: '0.78rem' }}
                    onClick={() => setBrowseStyle('list')}
                  >
                    <List size={13} aria-hidden="true" />
                    <span>Paginated List</span>
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${browseStyle === 'focus' ? 'active' : ''}`}
                    style={{ minHeight: '30px', padding: '0.25rem 0.65rem', fontSize: '0.78rem' }}
                    onClick={() => setBrowseStyle('focus')}
                  >
                    <Focus size={13} aria-hidden="true" />
                    <span>Focus (1-by-1)</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Questions Display */}
            {loadingMcqs || loadingSubjects ? (
              <div className="surface-card" aria-busy="true" aria-label="Loading published MCQs">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  <div className="route-loader-bar" style={{ width: '40%', height: '20px' }} />
                  <div className="route-loader-card" style={{ height: '140px' }} />
                  <div className="route-loader-card" style={{ height: '140px' }} />
                </div>
              </div>
            ) : mcqsError ? (
              <EmptyState
                type="content"
                title="Unable to load published MCQs"
                description={mcqsError}
                actionText="Retry"
                onAction={reloadMcqs}
              />
            ) : filteredMCQs.length === 0 ? (
              <EmptyState
                type="content"
                title="No matching MCQs found"
                description="Try clearing your search query or adjusting the subject, difficulty, or status filters."
                actionText="Reset All Filters"
                onAction={handleClearFilters}
              />
            ) : browseStyle === 'focus' && focusedQuestion ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', maxWidth: '820px', width: '100%', margin: '0 auto' }}>
                <div className="surface-card" style={{ padding: 'var(--space-3) var(--space-4)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 'var(--text-meta)', marginBottom: '0.4rem' }}>
                    <span style={{ fontWeight: 700 }}>
                      Question {safeFocusIdx + 1} of {filteredMCQs.length}
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {Math.round(((safeFocusIdx + 1) / filteredMCQs.length) * 100)}% through filtered set
                    </span>
                  </div>
                  <ProgressBar
                    progress={((safeFocusIdx + 1) / filteredMCQs.length) * 100}
                    height={6}
                    ariaLabel={`Question ${safeFocusIdx + 1} of ${filteredMCQs.length}`}
                  />
                </div>

                <MCQCard
                  question={focusedQuestion}
                  questionNumber={safeFocusIdx + 1}
                  savedAttempt={attemptedMap[focusedQuestion.id] || null}
                  onAttempt={handleAttempt}
                />

                <div className="mcq-pagination">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setFocusIdx((i) => Math.max(0, i - 1))}
                    disabled={safeFocusIdx === 0}
                  >
                    <ChevronLeft size={15} aria-hidden="true" />
                    <span>Previous Question</span>
                  </button>

                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => setFocusIdx((i) => Math.min(filteredMCQs.length - 1, i + 1))}
                    disabled={safeFocusIdx >= filteredMCQs.length - 1}
                  >
                    <span>Next Question</span>
                    <ChevronRight size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                {paginatedMCQs.map((q, idx) => (
                  <MCQCard
                    key={q.id}
                    question={q}
                    questionNumber={(safePage - 1) * PAGE_SIZE + idx + 1}
                    savedAttempt={attemptedMap[q.id] || null}
                    onAttempt={handleAttempt}
                  />
                ))}

                {totalPages > 1 && (
                  <nav className="surface-card mcq-pagination" aria-label="MCQ pagination">
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={safePage <= 1}
                    >
                      <ChevronLeft size={15} aria-hidden="true" />
                      <span>Previous</span>
                    </button>

                    <span style={{ fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      Page {safePage} of {totalPages}
                    </span>

                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={safePage >= totalPages}
                    >
                      <span>Next</span>
                      <ChevronRight size={15} aria-hidden="true" />
                    </button>
                  </nav>
                )}
              </div>
            )}
          </div>
        )}

        {/* MODE 2: TIMED ASSESSMENT RUNNER */}
        {activeMode === 'assessment' && (
          <QuizAssessmentRunner
            initialSubject={selectedSubject}
            mcqs={mcqsData}
            subjects={publishedSubjects}
            onAssessmentComplete={handleAssessmentComplete}
          />
        )}

        {/* MODE 3: QUIZ HISTORY & ANALYTICS */}
        {activeMode === 'history' && (
          <QuizHistoryPanel refreshKey={historyRefreshKey} />
        )}
      </div>
    </div>
  );
}
