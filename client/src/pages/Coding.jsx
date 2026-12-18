import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Code2,
  ArrowLeft,
  Terminal,
  Timer,
  List,
  LayoutDashboard,
  RotateCcw
} from 'lucide-react';
import { usePublishedContent } from '../hooks/usePublishedContent';
import { codingApi } from '../services/api';
import { getCodingProgress, setCodingStatus } from '../utils/storage';
import { useProgress } from '../hooks/useProgress';
import EmptyState from '../components/common/EmptyState';
import CodingDashboardPanel from '../components/practice/CodingDashboardPanel';
import CodingProblemCard from '../components/practice/CodingProblemCard';
import CodingWorkspace from '../components/practice/CodingWorkspace';
import CodingInterviewRunner from '../components/practice/CodingInterviewRunner';
import '../styles/coding.css';

export default function CodingPractice() {
  const [searchParams] = useSearchParams();
  const {
    items: codingProblemsData,
    loading: loadingProblems,
    error: problemsError,
    reload: reloadProblems,
  } = usePublishedContent('coding', { limit: 200 });

  const [workspaceMode, setWorkspaceMode] = useState('dashboard'); // dashboard | ide | interview | list
  const [activeProblemId, setActiveProblemId] = useState('code_1');

  useEffect(() => {
    if (codingProblemsData.length > 0 && !codingProblemsData.some((p) => p.id === activeProblemId)) {
      setActiveProblemId(codingProblemsData[0].id);
    }
  }, [codingProblemsData, activeProblemId]);

  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [analyticsError, setAnalyticsError] = useState('');

  const progress = useProgress();
  const codingProgress = getCodingProgress();

  const refreshAnalytics = useCallback(() => {
    setLoadingAnalytics(true);
    setAnalyticsError('');
    codingApi
      .getAnalytics()
      .then((res) => {
        if (res?.analytics) {
          setAnalytics(res.analytics);
        }
      })
      .catch(() => {
        setAnalyticsError(
          'Offline or unauthenticated: server submission metrics are unavailable, so local progress is shown.'
        );
      })
      .finally(() => {
        setLoadingAnalytics(false);
      });
  }, []);

  useEffect(() => {
    refreshAnalytics();
  }, [refreshAnalytics]);

  useEffect(() => {
    const modeParam = searchParams.get('mode');
    const problemParam = searchParams.get('problem');
    if (problemParam && (codingProblemsData.length === 0 || codingProblemsData.some((p) => p.id === problemParam))) {
      setActiveProblemId(problemParam);
    }
    if (modeParam === 'ide' || modeParam === 'interview' || modeParam === 'list' || modeParam === 'dashboard') {
      setWorkspaceMode(modeParam);
    } else if (problemParam) {
      setWorkspaceMode('ide');
    }
  }, [searchParams, codingProblemsData]);

  const subjects = useMemo(() => {
    return Array.from(new Set(codingProblemsData.map((p) => p.subject).filter(Boolean))).sort();
  }, [codingProblemsData]);

  const filteredCardProblems = useMemo(() => {
    return codingProblemsData.filter((p) => {
      if (selectedDifficulty !== 'all' && p.difficulty !== selectedDifficulty) return false;
      if (selectedSubject !== 'all' && p.subject !== selectedSubject) return false;
      if (selectedStatus === 'solved' && !codingProgress.solved.includes(p.id)) return false;
      if (selectedStatus === 'review' && !codingProgress.forReview.includes(p.id)) return false;
      if (selectedStatus === 'remaining' && codingProgress.solved.includes(p.id)) return false;
      return true;
    });
  }, [codingProblemsData, selectedDifficulty, selectedSubject, selectedStatus, codingProgress.solved, codingProgress.forReview]);

  const handleStatusChange = (problemId, status) => {
    setCodingStatus(problemId, status);
    progress.refresh();
    refreshAnalytics();
  };

  const handleSaveNote = (problemId, note) => {
    setCodingStatus(problemId, null, note);
    progress.refresh();
  };

  const handleOpenProblemInWorkspace = (problemId) => {
    setActiveProblemId(problemId);
    setWorkspaceMode('ide');
  };

  const resetCardFilters = () => {
    setSelectedSubject('all');
    setSelectedDifficulty('all');
    setSelectedStatus('all');
  };

  return (
    <div className="cd-page">
      <div>
        <Link to="/practice" className="cd-back-link">
          <ArrowLeft size={16} aria-hidden="true" /> Back to Practice Hub
        </Link>

        <header className="page-header">
          <div className="page-header-meta">
            <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <Code2 size={26} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} aria-hidden="true" />
              <span>Coding Interview Workspace</span>
            </h1>
            <p className="page-subtitle">
              Solve algorithmic challenges across JavaScript, Python, Java, and C++, inspect test results, and run timed interview rounds.
            </p>
          </div>

          <div className="cd-header-actions">
            <span className="cd-pill cd-pill--success">
              {codingProgress.solved.length}/{codingProblemsData.length} Solved
            </span>
            {analytics?.acceptanceRate !== null && analytics?.acceptanceRate !== undefined && (
              <span className="cd-pill cd-pill--info">
                {analytics.acceptanceRate}% Verified Accept
              </span>
            )}
            <button
              type="button"
              className="btn-primary"
              onClick={() => setWorkspaceMode('ide')}
            >
              <Terminal size={15} aria-hidden="true" /> Open Workspace
            </button>
          </div>
        </header>
      </div>

      {/* Mode Switcher */}
      <div className="tab-strip" role="tablist" aria-label="Coding practice views">
        <button
          type="button"
          role="tab"
          aria-selected={workspaceMode === 'dashboard'}
          className={`tab-btn${workspaceMode === 'dashboard' ? ' active' : ''}`}
          onClick={() => setWorkspaceMode('dashboard')}
        >
          <LayoutDashboard size={15} aria-hidden="true" /> Overview &amp; Problems
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={workspaceMode === 'ide'}
          className={`tab-btn${workspaceMode === 'ide' ? ' active' : ''}`}
          onClick={() => setWorkspaceMode('ide')}
        >
          <Terminal size={15} aria-hidden="true" /> Coding Workspace
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={workspaceMode === 'interview'}
          className={`tab-btn${workspaceMode === 'interview' ? ' active' : ''}`}
          onClick={() => setWorkspaceMode('interview')}
        >
          <Timer size={15} aria-hidden="true" /> Timed Coding Interview
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={workspaceMode === 'list'}
          className={`tab-btn${workspaceMode === 'list' ? ' active' : ''}`}
          onClick={() => setWorkspaceMode('list')}
        >
          <List size={15} aria-hidden="true" /> Problem Cards &amp; Notes
        </button>
      </div>

      {loadingProblems && codingProblemsData.length === 0 ? (
        <div className="surface-card" aria-busy="true" aria-label="Loading coding problems">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div className="route-loader-bar" style={{ width: '40%', height: '22px' }} />
            <div className="route-loader-card" style={{ height: '200px' }} />
          </div>
        </div>
      ) : problemsError && codingProblemsData.length === 0 ? (
        <EmptyState
          type="content"
          title="Unable to load published coding problems"
          description={problemsError}
          actionText="Retry"
          onAction={reloadProblems}
        />
      ) : (
        <>
          {workspaceMode === 'dashboard' && (
            <CodingDashboardPanel
              problems={codingProblemsData}
              solvedIds={codingProgress.solved}
              forReviewIds={codingProgress.forReview}
              analytics={analytics}
              loadingAnalytics={loadingAnalytics}
              analyticsError={analyticsError}
              onOpenProblem={handleOpenProblemInWorkspace}
              onStartInterview={() => setWorkspaceMode('interview')}
            />
          )}

      {workspaceMode === 'ide' && (
        <CodingWorkspace
          initialProblemId={activeProblemId}
          solvedIds={codingProgress.solved}
          forReviewIds={codingProgress.forReview}
          onProgressRefresh={() => {
            progress.refresh();
            refreshAnalytics();
          }}
        />
      )}

      {workspaceMode === 'interview' && (
        <CodingInterviewRunner
          onSolvedRefresh={() => {
            progress.refresh();
            refreshAnalytics();
          }}
        />
      )}

      {workspaceMode === 'list' && (
        <>
          <section className="surface-card cd-toolbar" aria-label="Problem cards filters">
            <div className="cd-filter-grid">
              <div className="form-field">
                <label htmlFor="cd-list-subject">Topic / Category</label>
                <select
                  id="cd-list-subject"
                  className="form-select"
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                >
                  <option value="all">All Topics ({subjects.length})</option>
                  {subjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="cd-list-difficulty">Difficulty</label>
                <select
                  id="cd-list-difficulty"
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
                <label htmlFor="cd-list-status">Status</label>
                <select
                  id="cd-list-status"
                  className="form-select"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                >
                  <option value="all">All Statuses</option>
                  <option value="remaining">Remaining</option>
                  <option value="solved">Solved</option>
                  <option value="review">Marked for Review</option>
                </select>
              </div>
            </div>

            <div className="cd-toolbar-footer">
              <span>
                Showing <strong>{filteredCardProblems.length}</strong> of {codingProblemsData.length} problems
              </span>
              <button type="button" className="btn-ghost" onClick={resetCardFilters}>
                <RotateCcw size={14} aria-hidden="true" /> Reset
              </button>
            </div>
          </section>

          {filteredCardProblems.length === 0 ? (
            <EmptyState
              type="content"
              title="No problem cards match these filters"
              description="Reset topic, difficulty, or status filters to inspect all coding problem cards and saved notes."
              actionText="Reset Filters"
              onAction={resetCardFilters}
            />
          ) : (
            <div>
              {filteredCardProblems.map((prob) => (
                <CodingProblemCard
                  key={prob.id}
                  problem={prob}
                  isSolved={codingProgress.solved.includes(prob.id)}
                  isForReview={codingProgress.forReview.includes(prob.id)}
                  savedNote={codingProgress.notes ? codingProgress.notes[prob.id] : ''}
                  onStatusChange={handleStatusChange}
                  onSaveNote={handleSaveNote}
                  onOpenWorkspace={handleOpenProblemInWorkspace}
                />
              ))}
            </div>
          )}
        </>
      )}
        </>
      )}
    </div>
  );
}
