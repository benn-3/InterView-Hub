import React, { useMemo, useState } from 'react';
import {
  Code2,
  CheckCircle2,
  Bookmark,
  Target,
  Activity,
  RotateCcw,
  ArrowRight,
  Search,
  BarChart3,
  AlertTriangle
} from 'lucide-react';
import DifficultyBadge from '../common/DifficultyBadge';
import ProgressBar from '../common/ProgressBar';
import EmptyState from '../common/EmptyState';

const DIFFICULTY_RANK = { easy: 1, medium: 2, hard: 3 };
const PAGE_SIZE = 12;

export default function CodingDashboardPanel({
  problems = [],
  solvedIds = [],
  forReviewIds = [],
  analytics = null,
  loadingAnalytics = false,
  analyticsError = '',
  onOpenProblem,
  onStartInterview
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const subjects = useMemo(() => {
    return Array.from(new Set(problems.map((p) => p.subject).filter(Boolean))).sort();
  }, [problems]);

  const solvedSet = useMemo(() => new Set(solvedIds), [solvedIds]);
  const reviewSet = useMemo(() => new Set(forReviewIds), [forReviewIds]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = problems.filter((p) => {
      if (selectedSubject !== 'all' && p.subject !== selectedSubject) return false;
      if (selectedDifficulty !== 'all' && p.difficulty !== selectedDifficulty) return false;
      if (selectedStatus === 'solved' && !solvedSet.has(p.id)) return false;
      if (selectedStatus === 'review' && !reviewSet.has(p.id)) return false;
      if (selectedStatus === 'remaining' && solvedSet.has(p.id)) return false;
      if (q) {
        const hay = [p.title, p.subject, p.description, ...(p.tags || [])]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'default') return filtered;
    const copy = [...filtered];
    if (sortBy === 'diff_asc') {
      copy.sort((a, b) => (DIFFICULTY_RANK[a.difficulty] || 9) - (DIFFICULTY_RANK[b.difficulty] || 9));
    } else if (sortBy === 'diff_desc') {
      copy.sort((a, b) => (DIFFICULTY_RANK[b.difficulty] || 0) - (DIFFICULTY_RANK[a.difficulty] || 0));
    } else if (sortBy === 'title') {
      copy.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'status') {
      const rankStatus = (id) => (solvedSet.has(id) ? 2 : reviewSet.has(id) ? 1 : 0);
      copy.sort((a, b) => rankStatus(a.id) - rankStatus(b.id));
    }
    return copy;
  }, [
    problems,
    reviewSet,
    searchQuery,
    selectedDifficulty,
    selectedStatus,
    selectedSubject,
    solvedSet,
    sortBy
  ]);

  const remainingCount = Math.max(0, problems.length - solvedIds.length);
  const completionPct =
    problems.length > 0 ? Math.round((solvedIds.length / problems.length) * 100) : 0;

  const acceptanceDisplay =
    analytics?.acceptanceRate !== null && analytics?.acceptanceRate !== undefined
      ? `${analytics.acceptanceRate}%`
      : '—';

  const languageEntries = analytics?.languageBreakdown
    ? Object.entries(analytics.languageBreakdown).sort((a, b) => b[1] - a[1])
    : [];

  const visibleProblems = filteredAndSorted.slice(0, visibleCount);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedSubject('all');
    setSelectedDifficulty('all');
    setSelectedStatus('all');
    setSortBy('default');
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div className="cd-workspace-stack">
      {analyticsError && (
        <div className="status-banner status-banner--warning" role="status">
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          <span>{analyticsError}</span>
        </div>
      )}

      {/* KPI Metrics */}
      <div className="cd-kpi-grid" aria-label="Coding practice progress summary">
        <div className="cd-kpi-tile">
          <div className="cd-kpi-head">
            <span className="kpi-label">Total Problems</span>
            <span className="cd-kpi-icon cd-kpi-icon--neutral" aria-hidden="true">
              <Code2 size={15} />
            </span>
          </div>
          <div className="kpi-value">{problems.length}</div>
          <div className="kpi-sub">{subjects.length} interview topics</div>
        </div>

        <div className="cd-kpi-tile">
          <div className="cd-kpi-head">
            <span className="kpi-label">Solved</span>
            <span className="cd-kpi-icon cd-kpi-icon--success" aria-hidden="true">
              <CheckCircle2 size={15} />
            </span>
          </div>
          <div className="kpi-value">{solvedIds.length}</div>
          <div className="kpi-sub">{completionPct}% curriculum completed</div>
        </div>

        <div className="cd-kpi-tile">
          <div className="cd-kpi-head">
            <span className="kpi-label">For Review</span>
            <span className="cd-kpi-icon cd-kpi-icon--warning" aria-hidden="true">
              <Bookmark size={15} />
            </span>
          </div>
          <div className="kpi-value">{forReviewIds.length}</div>
          <div className="kpi-sub">Flagged for revisit</div>
        </div>

        <div className="cd-kpi-tile">
          <div className="cd-kpi-head">
            <span className="kpi-label">Remaining</span>
            <span className="cd-kpi-icon cd-kpi-icon--info" aria-hidden="true">
              <Target size={15} />
            </span>
          </div>
          <div className="kpi-value">{remainingCount}</div>
          <div className="kpi-sub">Unsolved challenges</div>
        </div>

        <div className="cd-kpi-tile">
          <div className="cd-kpi-head">
            <span className="kpi-label">Acceptance</span>
            <span className="cd-kpi-icon cd-kpi-icon--info" aria-hidden="true">
              <Activity size={15} />
            </span>
          </div>
          <div className="kpi-value">{loadingAnalytics ? '…' : acceptanceDisplay}</div>
          <div className="kpi-sub">
            {analytics
              ? `${analytics.acceptedSubmissionsCount || 0}/${analytics.verifiedSubmissionsCount || 0} verified`
              : 'Requires server sync'}
          </div>
        </div>
      </div>

      {/* Analytics & Submission Insights */}
      <div className="cd-analytics-split">
        <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <div className="cd-verdict-top">
            <h2 className="cd-catalog-title">Completion Progress</h2>
            <span className="cd-pill cd-pill--success">{solvedIds.length}/{problems.length} solved</span>
          </div>
          <ProgressBar
            progress={completionPct}
            height={10}
            ariaLabel="Overall coding problems completion"
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-2)', fontSize: 'var(--text-meta)', color: 'var(--text-secondary)' }}>
            <span>
              Total Submissions: <strong>{analytics?.totalSubmissions ?? '—'}</strong>
            </span>
            <span>
              Timed Rounds Completed: <strong>{analytics?.completedCodingInterviews ?? 0}</strong>
              {analytics?.completedCodingInterviews > 0
                ? ` (Avg ${analytics.averageInterviewScore ?? 0}%)`
                : ''}
            </span>
          </div>
        </div>

        <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <div className="cd-verdict-top">
            <h2 className="cd-catalog-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <BarChart3 size={16} aria-hidden="true" /> Submission Breakdown
            </h2>
            {analytics && analytics.unverifiedOrUnavailableCount > 0 && (
              <span className="cd-pill cd-pill--warning">
                {analytics.unverifiedOrUnavailableCount} unavailable/unverified
              </span>
            )}
          </div>

          {loadingAnalytics && !analytics ? (
            <div className="cd-sub-row">Loading submission metrics...</div>
          ) : languageEntries.length === 0 ? (
            <p style={{ margin: 0, fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)' }}>
              Submit solutions in the Coding Workspace to track verified runs and language distribution.
            </p>
          ) : (
            <div className="cd-lang-bar-list">
              {languageEntries.map(([lang, count]) => (
                <div key={lang} className="cd-lang-bar-row">
                  <strong style={{ textTransform: 'uppercase' }}>{lang}</strong>
                  <span className="cd-pill">{count} submission{count === 1 ? '' : 's'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filter & Sort Controls */}
      <section className="surface-card cd-toolbar" aria-label="Coding problem filters">
        <div className="cd-filter-grid">
          <div className="form-field">
            <label htmlFor="cd-dash-search">Search Problems</label>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none'
                }}
              />
              <input
                id="cd-dash-search"
                type="search"
                className="form-input"
                style={{ paddingLeft: '2rem' }}
                placeholder="Search title, tag, or topic..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="cd-dash-subject">Topic / Category</label>
            <select
              id="cd-dash-subject"
              className="form-select"
              value={selectedSubject}
              onChange={(e) => {
                setSelectedSubject(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
            >
              <option value="all">All Topics ({subjects.length})</option>
              {subjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="cd-dash-difficulty">Difficulty</label>
            <select
              id="cd-dash-difficulty"
              className="form-select"
              value={selectedDifficulty}
              onChange={(e) => {
                setSelectedDifficulty(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
            >
              <option value="all">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="cd-dash-status">Status</label>
            <select
              id="cd-dash-status"
              className="form-select"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
            >
              <option value="all">All Statuses</option>
              <option value="remaining">Remaining</option>
              <option value="solved">Solved</option>
              <option value="review">Marked for Review</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="cd-dash-sort">Sort By</label>
            <select
              id="cd-dash-sort"
              className="form-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="default">Curriculum Order</option>
              <option value="diff_asc">Difficulty (Easy → Hard)</option>
              <option value="diff_desc">Difficulty (Hard → Easy)</option>
              <option value="title">Title (A–Z)</option>
              <option value="status">Unsolved First</option>
            </select>
          </div>
        </div>

        <div className="cd-toolbar-footer">
          <span>
            Showing <strong>{filteredAndSorted.length}</strong> of {problems.length} coding problems
          </span>
          <div className="cd-header-actions">
            <button type="button" className="btn-ghost" onClick={resetFilters}>
              <RotateCcw size={14} /> Reset Filters
            </button>
            {onStartInterview && (
              <button type="button" className="btn-secondary" onClick={onStartInterview}>
                Start Timed Round
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Problem Catalog */}
      {filteredAndSorted.length === 0 ? (
        <EmptyState
          type="content"
          title="No coding problems match your filters"
          description="Clear search terms or reset topic, difficulty, and completion filters to explore the problem catalog."
          actionText="Reset Filters"
          onAction={resetFilters}
        />
      ) : (
        <>
          <div className="cd-catalog-grid">
            {visibleProblems.map((prob) => {
              const isSolved = solvedSet.has(prob.id);
              const isReview = reviewSet.has(prob.id);
              return (
                <article key={prob.id} className="surface-card cd-catalog-card">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                    <div className="cd-catalog-top">
                      <h3 className="cd-catalog-title">{prob.title}</h3>
                      <DifficultyBadge difficulty={prob.difficulty} />
                    </div>

                    <p className="cd-catalog-desc">{prob.description}</p>

                    <div className="cd-tags-row">
                      <span className="cd-pill">{prob.subject}</span>
                      {(prob.tags || []).slice(0, 2).map((tag) => (
                        <span key={tag} className="cd-pill">
                          {tag}
                        </span>
                      ))}
                      {isSolved && (
                        <span className="cd-pill cd-pill--success">
                          <CheckCircle2 size={12} aria-hidden="true" /> Solved
                        </span>
                      )}
                      {isReview && !isSolved && (
                        <span className="cd-pill cd-pill--warning">
                          <Bookmark size={12} aria-hidden="true" /> Review
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="cd-catalog-footer">
                    <span style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>
                      {prob.expectedComplexity
                        ? `Target ${prob.expectedComplexity.time} · ${prob.expectedComplexity.space}`
                        : `${prob.publicTestCases?.length || 0} sample tests`}
                    </span>

                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => onOpenProblem?.(prob.id)}
                    >
                      <span>{isSolved ? 'Revisit' : 'Solve'}</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {visibleCount < filteredAndSorted.length && (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              >
                Load More Problems ({filteredAndSorted.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
