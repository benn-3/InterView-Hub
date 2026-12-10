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
  Loader2,
  ShieldCheck,
  HelpCircle
} from 'lucide-react';
import { quizApi } from '../../services/api';
import { CURRICULUM_SUBJECTS } from '../../contentRegistry';
import { formatTimer } from '../../utils/quizEngine';
import {
  getPendingQuizSubmissions,
  removePendingQuizSubmission
} from '../../utils/storage';
import ProgressBar from '../common/ProgressBar';

export default function QuizHistoryPanel({ refreshKey = 0 }) {
  const [analytics, setAnalytics] = useState(null);
  const [history, setHistory] = useState({ attempts: [], page: 1, totalPages: 1, total: 0 });
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Expandable attempt details
  const [expandedId, setExpandedId] = useState(null);
  const [attemptDetails, setAttemptDetails] = useState({});
  const [loadingDetailId, setLoadingDetailId] = useState(null);

  const fetchHistoryAndAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');

      // Flush any offline-queued submissions before loading server history & analytics
      const pending = getPendingQuizSubmissions();
      if (pending.length > 0) {
        for (const item of pending) {
          try {
            const syncRes = await quizApi.saveAttempt(item);
            if (syncRes?.success) {
              removePendingQuizSubmission(item.submissionId);
            }
          } catch {
            // Stop flushing on first failure; remaining items stay queued
            break;
          }
        }
      }

      const [analyticsRes, historyRes] = await Promise.all([
        quizApi.getAnalytics(),
        quizApi.getHistory(page, subjectFilter, 8)
      ]);
      if (analyticsRes?.success) {
        setAnalytics(analyticsRes.analytics);
      }
      if (historyRes?.success) {
        setHistory({
          attempts: historyRes.attempts || [],
          page: historyRes.page || 1,
          totalPages: historyRes.totalPages || 1,
          total: historyRes.total || 0
        });
      }
    } catch (err) {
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
      <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <Loader2 size={24} style={{ marginBottom: '0.5rem' }} />
        <div>Loading quiz history &amp; analytics...</div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="glass-panel" style={{ padding: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--accent-warning)' }}>
        <WifiOff size={20} />
        <span style={{ fontSize: '0.9rem' }}>{errorMsg}</span>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Overall Analytics Strip */}
      {analytics && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>ASSESSMENTS TAKEN</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>{analytics.totalAttempts}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              {analytics.verifiedAttempts} verified{analytics.unverifiedAttempts > 0 ? ` • ${analytics.unverifiedAttempts} unverified` : ''}
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 700 }}>AVERAGE SCORE</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>{analytics.averageScore}%</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Across {analytics.totalQuestionsAnswered} graded questions
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--accent-success)', fontWeight: 700 }}>BEST SCORE</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent-success)', marginTop: '0.25rem' }}>
              {analytics.bestScore}%
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Trophy size={12} color="#eab308" /> Personal best
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--accent-secondary)', fontWeight: 700 }}>OVERALL ACCURACY</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>{analytics.overallAccuracy}%</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              {analytics.totalCorrectAnswers} / {analytics.totalQuestionsAnswered} correct
            </div>
          </div>
        </div>
      )}

      {/* Difficulty & Subject Performance */}
      {analytics && (analytics.subjectBreakdown?.length > 0 || analytics.totalQuestionsAnswered > 0) && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
          {/* Difficulty Breakdown */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BarChart3 size={18} color="var(--accent-primary)" />
              <span>Difficulty Accuracy</span>
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {['easy', 'medium', 'hard'].map((lvl) => {
                const stat = analytics.difficultyBreakdown?.[lvl] || { attempted: 0, correct: 0, accuracy: 0 };
                const color = lvl === 'easy' ? 'var(--accent-success)' : lvl === 'medium' ? 'var(--accent-warning)' : 'var(--accent-danger)';
                return (
                  <div key={lvl}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                      <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{lvl}</span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {stat.correct}/{stat.attempted} ({stat.accuracy}%)
                      </span>
                    </div>
                    <ProgressBar progress={stat.accuracy} height={7} color={color} />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Subject Breakdown */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '1rem' }}>
              Subject Accuracy
            </h3>

            {analytics.subjectBreakdown.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Complete an assessment to view per-subject performance.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', maxHeight: '240px', overflowY: 'auto' }}>
                {analytics.subjectBreakdown.map((subj) => (
                  <div key={subj.subject}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                      <span style={{ fontWeight: 600 }}>{subj.subject}</span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {subj.correct}/{subj.attempted} ({subj.accuracy}%)
                      </span>
                    </div>
                    <ProgressBar
                      progress={subj.accuracy}
                      height={7}
                      color={subj.accuracy >= 70 ? 'var(--accent-success)' : 'var(--accent-primary)'}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Paginated Assessment History */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>
              Assessment History ({history.total})
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
              Server-graded assessment attempts sorted newest first
            </p>
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setPage(1);
            }}
            style={{
              padding: '0.45rem 0.85rem',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              fontSize: '0.85rem'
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

        {history.attempts.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            No saved assessments found yet. Switch to &quot;Timed Assessment&quot; to take your first quiz!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {history.attempts.map((a) => {
              const isExpanded = expandedId === a.id;
              const detail = attemptDetails[a.id];

              return (
                <div
                  key={a.id}
                  style={{
                    padding: '1rem 1.15rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-color)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>{a.subject}</span>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-full)', background: 'var(--accent-primary-light)', color: 'var(--accent-primary)' }}>
                          {a.isTimed || a.mode === 'timed' ? 'Timed' : a.mode === 'assessment' ? 'Untimed' : a.mode}
                        </span>
                        {a.timedOut && (
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-full)', background: 'var(--accent-warning-light)', color: 'var(--accent-warning)' }}>
                            Timed Out
                          </span>
                        )}
                        {a.gradingStatus === 'verified' && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.72rem', color: 'var(--accent-success)', fontWeight: 700 }}>
                            <ShieldCheck size={12} /> Verified
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <span>{new Date(a.completedAt).toLocaleString()}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Clock size={12} /> {formatTimer(a.durationSeconds)}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '1.15rem', fontWeight: 800, color: a.scorePercentage >= 70 ? 'var(--accent-success)' : 'var(--text-primary)' }}>
                          {a.scorePercentage}%
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {a.correctAnswers}/{a.totalQuestions}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleDetail(a.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          padding: '0.4rem 0.75rem',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        <span>Details</span>
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div style={{ marginTop: '0.9rem', paddingTop: '0.9rem', borderTop: '1px solid var(--border-color)' }}>
                      {loadingDetailId === a.id ? (
                        <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>Loading question breakdown...</div>
                      ) : detail?.answers?.length > 0 ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                          {detail.answers.map((ans, idx) => {
                            const isUnanswered = ans.isUnanswered || ans.selectedOption < 0;
                            const badgeBg = ans.isCorrect
                              ? 'var(--accent-success-light)'
                              : isUnanswered
                              ? 'var(--bg-card)'
                              : 'var(--accent-danger-light)';
                            const badgeColor = ans.isCorrect
                              ? 'var(--accent-success)'
                              : isUnanswered
                              ? 'var(--text-muted)'
                              : 'var(--accent-danger)';
                            return (
                              <span
                                key={`${ans.questionId}_${idx}`}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.25rem',
                                  padding: '0.25rem 0.55rem',
                                  borderRadius: 'var(--radius-sm)',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  background: badgeBg,
                                  color: badgeColor,
                                  border: isUnanswered ? '1px solid var(--border-color)' : 'none'
                                }}
                                title={isUnanswered ? 'Unanswered' : ans.isCorrect ? 'Correct' : 'Incorrect'}
                              >
                                {ans.isCorrect ? (
                                  <CheckCircle2 size={12} />
                                ) : isUnanswered ? (
                                  <HelpCircle size={12} />
                                ) : (
                                  <XCircle size={12} />
                                )}
                                <span>{ans.questionId}</span>
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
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

        {/* Pagination */}
        {history.totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem' }}>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.4rem 0.85rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                color: page <= 1 ? 'var(--text-muted)' : 'var(--text-primary)',
                cursor: page <= 1 ? 'not-allowed' : 'pointer',
                fontSize: '0.825rem'
              }}
            >
              <ChevronLeft size={14} /> Prev
            </button>

            <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
              Page {history.page} of {history.totalPages}
            </span>

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(history.totalPages, p + 1))}
              disabled={page >= history.totalPages}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.4rem 0.85rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                color: page >= history.totalPages ? 'var(--text-muted)' : 'var(--text-primary)',
                cursor: page >= history.totalPages ? 'not-allowed' : 'pointer',
                fontSize: '0.825rem'
              }}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
