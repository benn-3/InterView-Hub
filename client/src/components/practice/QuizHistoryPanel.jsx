import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  Clock,
  CheckCircle2,
  XCircle,
  Trophy,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  WifiOff,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';
import { quizApi } from '../../services/api';
import { CURRICULUM_SUBJECTS } from '../../contentRegistry';
import { formatTimer } from '../../utils/quizEngine';
import {
  getPendingQuizSubmissions,
  removePendingQuizSubmission,
} from '../../utils/storage';
import ProgressBar from '../common/ProgressBar';
import '../../styles/mcqs.css';

export default function QuizHistoryPanel({ refreshKey = 0 }) {
  const [analytics, setAnalytics] = useState(null);
  const [history, setHistory] = useState({ attempts: [], page: 1, totalPages: 1, total: 0 });
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [expandedId, setExpandedId] = useState(null);
  const [attemptDetails, setAttemptDetails] = useState({});
  const [loadingDetailId, setLoadingDetailId] = useState(null);

  const fetchHistoryAndAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');

      const pending = getPendingQuizSubmissions();
      if (pending.length > 0) {
        for (const item of pending) {
          try {
            const syncRes = await quizApi.saveAttempt(item);
            if (syncRes?.success) {
              removePendingQuizSubmission(item.submissionId);
            }
          } catch {
            break;
          }
        }
      }

      const [analyticsRes, historyRes] = await Promise.all([
        quizApi.getAnalytics(),
        quizApi.getHistory(page, subjectFilter, 8),
      ]);
      if (analyticsRes?.success) {
        setAnalytics(analyticsRes.analytics);
      }
      if (historyRes?.success) {
        setHistory({
          attempts: historyRes.attempts || [],
          page: historyRes.page || 1,
          totalPages: historyRes.totalPages || 1,
          total: historyRes.total || 0,
        });
      }
    } catch {
      setErrorMsg('Unable to reach backend quiz history (offline or session not active).');
    } finally {
      setLoading(false);
    }
  }, [page, subjectFilter]);

  useEffect(() => {
    fetchHistoryAndAnalytics();
  }, [fetchHistoryAndAnalytics, refreshKey]);

  const handleToggleDetail = async (attemptId) => {
    if (expandedId === attemptId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(attemptId);
    if (attemptDetails[attemptId]) return;

    try {
      setLoadingDetailId(attemptId);
      const res = await quizApi.getAttempt(attemptId);
      if (res?.success && res.attempt) {
        setAttemptDetails((prev) => ({ ...prev, [attemptId]: res.attempt }));
      }
    } catch {
      // ignore detail fetch failure gracefully
    } finally {
      setLoadingDetailId(null);
    }
  };

  if (loading && !analytics) {
    return (
      <div className="page-stack" role="status" aria-live="polite" aria-label="Loading quiz history and analytics">
        <div className="mcq-stats-strip">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="kpi-tile">
              <div className="route-loader-bar" style={{ height: '56px' }} />
            </div>
          ))}
        </div>
        <div className="route-loader-card" style={{ height: '180px' }} />
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="status-banner status-banner--warning" role="status">
        <WifiOff size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
        <span style={{ flex: 1 }}>{errorMsg}</span>
        <button type="button" className="btn-secondary" style={{ minHeight: '32px' }} onClick={fetchHistoryAndAnalytics}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="page-stack" style={{ gap: 'var(--space-6)' }}>
      {analytics && (
        <div className="mcq-stats-strip">
          <div className="kpi-tile">
            <span className="kpi-label">Assessments Taken</span>
            <span className="kpi-value">{analytics.totalAttempts}</span>
            <span className="kpi-sub" style={{ fontSize: '0.75rem' }}>
              {analytics.verifiedAttempts} verified
              {analytics.unverifiedAttempts > 0 ? ` • ${analytics.unverifiedAttempts} unverified` : ''}
            </span>
          </div>

          <div className="kpi-tile">
            <span className="kpi-label" style={{ color: 'var(--accent-primary)' }}>Average Score</span>
            <span className="kpi-value">{analytics.averageScore}%</span>
            <span className="kpi-sub" style={{ fontSize: '0.75rem' }}>
              Across {analytics.totalQuestionsAnswered} graded questions
            </span>
          </div>

          <div className="kpi-tile">
            <span className="kpi-label" style={{ color: 'var(--status-success-text)' }}>Best Score</span>
            <span className="kpi-value" style={{ color: 'var(--status-success-text)' }}>
              {analytics.bestScore}%
            </span>
            <span className="kpi-sub" style={{ fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
              <Trophy size={12} color="var(--status-warning-text)" aria-hidden="true" /> Personal best
            </span>
          </div>

          <div className="kpi-tile">
            <span className="kpi-label" style={{ color: 'var(--accent-secondary)' }}>Overall Accuracy</span>
            <span className="kpi-value">{analytics.overallAccuracy}%</span>
            <span className="kpi-sub" style={{ fontSize: '0.75rem' }}>
              {analytics.totalCorrectAnswers} / {analytics.totalQuestionsAnswered} correct
            </span>
          </div>
        </div>
      )}

      {analytics && (analytics.subjectBreakdown?.length > 0 || analytics.totalQuestionsAnswered > 0) && (
        <div className="safe-grid-lg">
          <section className="surface-card" aria-labelledby="hist-diff-heading">
            <h3 id="hist-diff-heading" style={{ fontSize: 'var(--text-card-title)', fontWeight: 700, marginBottom: 'var(--space-4)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BarChart3 size={17} color="var(--accent-primary)" aria-hidden="true" />
              <span>Difficulty Accuracy</span>
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {['easy', 'medium', 'hard'].map((lvl) => {
                const stat = analytics.difficultyBreakdown?.[lvl] || { attempted: 0, correct: 0, accuracy: 0 };
                const color =
                  lvl === 'easy'
                    ? 'var(--accent-success)'
                    : lvl === 'medium'
                    ? 'var(--accent-warning)'
                    : 'var(--accent-danger)';
                return (
                  <div key={lvl}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-supporting)', marginBottom: '0.25rem' }}>
                      <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{lvl}</span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {stat.correct}/{stat.attempted} ({stat.accuracy}%)
                      </span>
                    </div>
                    <ProgressBar
                      progress={stat.accuracy}
                      height={7}
                      color={color}
                      ariaLabel={`${lvl} difficulty accuracy ${stat.accuracy}%`}
                    />
                  </div>
                );
              })}
            </div>
          </section>

          <section className="surface-card" aria-labelledby="hist-subj-heading">
            <h3 id="hist-subj-heading" style={{ fontSize: 'var(--text-card-title)', fontWeight: 700, marginBottom: 'var(--space-4)' }}>
              Subject Accuracy
            </h3>

            {analytics.subjectBreakdown.length === 0 ? (
              <p style={{ fontSize: 'var(--text-supporting)', color: 'var(--text-muted)' }}>
                Complete an assessment to view per-subject performance.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', maxHeight: '240px', overflowY: 'auto' }}>
                {analytics.subjectBreakdown.map((subj) => (
                  <div key={subj.subject}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-supporting)', marginBottom: '0.25rem' }}>
                      <span style={{ fontWeight: 600 }}>{subj.subject}</span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {subj.correct}/{subj.attempted} ({subj.accuracy}%)
                      </span>
                    </div>
                    <ProgressBar
                      progress={subj.accuracy}
                      height={7}
                      color={subj.accuracy >= 70 ? 'var(--accent-success)' : 'var(--accent-primary)'}
                      ariaLabel={`${subj.subject} accuracy ${subj.accuracy}%`}
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Paginated Assessment History */}
      <section className="surface-card" aria-labelledby="hist-list-heading">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
          <div>
            <h3 id="hist-list-heading" style={{ fontSize: 'var(--text-section-title)', fontWeight: 700 }}>
              Assessment History ({history.total})
            </h3>
            <p style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>
              Server-graded assessment attempts sorted newest first
            </p>
          </div>

          <div className="form-field" style={{ minWidth: '190px' }}>
            <label htmlFor="quiz-history-subject" className="sr-only">Filter history by subject</label>
            <select
              id="quiz-history-subject"
              className="form-select"
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Subjects</option>
              <option value="All Subjects">Mixed (All Subjects)</option>
              {CURRICULUM_SUBJECTS.map((s) => (
                <option key={s.slug} value={s.shortTitle}>
                  {s.shortTitle}
                </option>
              ))}
            </select>
          </div>
        </div>

        {history.attempts.length === 0 ? (
          <div style={{ padding: 'var(--space-6)', textAlign: 'center', color: 'var(--text-muted)', fontSize: 'var(--text-supporting)' }}>
            No saved assessments found yet. Switch to &ldquo;Timed Assessment&rdquo; to take your first quiz.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {history.attempts.map((a) => {
              const isExpanded = expandedId === a.id;
              const detail = attemptDetails[a.id];

              return (
                <div key={a.id} className="mcq-attempt-row">
                  <div className="mcq-attempt-head">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{a.subject}</span>
                        <span className="mcq-pill mcq-pill--info" style={{ textTransform: 'uppercase' }}>
                          {a.isTimed || a.mode === 'timed' ? 'Timed' : a.mode === 'assessment' ? 'Untimed' : a.mode}
                        </span>
                        {a.timedOut && (
                          <span className="mcq-pill mcq-pill--warning" style={{ textTransform: 'uppercase' }}>
                            Timed Out
                          </span>
                        )}
                        {a.gradingStatus === 'verified' && (
                          <span className="mcq-pill mcq-pill--success">
                            <ShieldCheck size={12} aria-hidden="true" /> Verified
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <span>{new Date(a.completedAt).toLocaleString()}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Clock size={12} aria-hidden="true" /> {formatTimer(a.durationSeconds)}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                      <div style={{ textAlign: 'right' }}>
                        <div
                          style={{
                            fontSize: '1.15rem',
                            fontWeight: 800,
                            fontVariantNumeric: 'tabular-nums',
                            color: a.scorePercentage >= 70 ? 'var(--status-success-text)' : 'var(--text-primary)',
                          }}
                        >
                          {a.scorePercentage}%
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {a.correctAnswers}/{a.totalQuestions}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ minHeight: '32px', padding: '0.25rem 0.65rem', fontSize: '0.78rem' }}
                        onClick={() => handleToggleDetail(a.id)}
                        aria-expanded={isExpanded}
                      >
                        <span>Details</span>
                        {isExpanded ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div style={{ paddingTop: 'var(--space-3)', borderTop: '1px solid var(--border-color)' }}>
                      {loadingDetailId === a.id ? (
                        <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>
                          Loading question breakdown...
                        </div>
                      ) : detail?.answers?.length > 0 ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                          {detail.answers.map((ans, idx) => {
                            const isUnanswered = ans.isUnanswered || ans.selectedOption < 0;
                            const pillClass = ans.isCorrect
                              ? 'mcq-pill--success'
                              : isUnanswered
                              ? 'mcq-pill--neutral'
                              : 'mcq-pill--danger';
                            return (
                              <span
                                key={`${ans.questionId}_${idx}`}
                                className={`mcq-pill ${pillClass}`}
                                style={{ borderRadius: 'var(--radius-sm)' }}
                                title={isUnanswered ? 'Unanswered' : ans.isCorrect ? 'Correct' : 'Incorrect'}
                              >
                                {ans.isCorrect ? (
                                  <CheckCircle2 size={12} aria-hidden="true" />
                                ) : isUnanswered ? (
                                  <HelpCircle size={12} aria-hidden="true" />
                                ) : (
                                  <XCircle size={12} aria-hidden="true" />
                                )}
                                <span>{ans.questionId}</span>
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>
                          Summary attempt record (no per-question answer breakdown stored).
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {history.totalPages > 1 && (
          <div className="mcq-pagination">
            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: '34px' }}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              <ChevronLeft size={14} aria-hidden="true" />
              <span>Prev</span>
            </button>

            <span style={{ fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)', fontWeight: 600 }}>
              Page {history.page} of {history.totalPages}
            </span>

            <button
              type="button"
              className="btn-secondary"
              style={{ minHeight: '34px' }}
              onClick={() => setPage((p) => Math.min(history.totalPages, p + 1))}
              disabled={page >= history.totalPages}
            >
              <span>Next</span>
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
