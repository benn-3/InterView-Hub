import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  ShieldCheck,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { getTopicById } from '../../contentRegistry';
import { formatTimer } from '../../utils/quizEngine';
import DifficultyBadge from '../common/DifficultyBadge';
import ProgressBar from '../common/ProgressBar';

export default function QuizResultsView({
  results,
  selectedSubjectLabel,
  submitNotice,
  pendingSyncPayload,
  isSyncingOffline,
  onRetryOfflineSync,
  onRetake,
  onResetToConfig,
  onExit,
}) {
  const subjectBreakdown = useMemo(() => {
    const map = new Map();
    for (const item of results?.reviewItems || []) {
      const subj = item.subject || 'General';
      if (!map.has(subj)) map.set(subj, { subject: subj, total: 0, correct: 0 });
      const entry = map.get(subj);
      entry.total += 1;
      if (item.isCorrect) entry.correct += 1;
    }
    return Array.from(map.values()).map((s) => ({
      ...s,
      accuracy: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
    }));
  }, [results?.reviewItems]);

  const isPassing = results.scorePercentage >= 70;

  return (
    <div className="page-stack">
      <section className={`surface-card mcq-results-hero ${isPassing ? 'is-passing' : ''}`} aria-labelledby="quiz-results-heading">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
          <div>
            <span className={`mcq-pill ${results.isServerVerified ? 'mcq-pill--success' : 'mcq-pill--warning'}`} style={{ marginBottom: 'var(--space-2)' }}>
              {results.isServerVerified ? <ShieldCheck size={13} aria-hidden="true" /> : <WifiOff size={13} aria-hidden="true" />}
              <span>{results.isServerVerified ? 'Server-Verified Result' : 'Offline / Unverified Local Preview'}</span>
            </span>
            <h2 id="quiz-results-heading" style={{ fontSize: 'clamp(1.35rem, 2vw, 1.75rem)', fontWeight: 800 }}>
              {results.timedOut ? 'Time Expired — Assessment Submitted' : 'Assessment Complete'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-supporting)' }}>
              {selectedSubjectLabel} • Completed in {formatTimer(results.durationSeconds)}
            </p>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div
              className="mcq-results-score"
              style={{ color: isPassing ? 'var(--status-success-text)' : 'var(--accent-primary)' }}
            >
              {results.scorePercentage}%
            </div>
            <div style={{ fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)', fontWeight: 600 }}>
              {results.correctCount} / {results.totalQuestions} Correct
            </div>
          </div>
        </div>

        {submitNotice && (
          <div className="status-banner status-banner--warning" style={{ marginBottom: 'var(--space-4)', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }} role="status">
            <span>{submitNotice}</span>
            {pendingSyncPayload && (
              <button
                type="button"
                className="btn-secondary"
                onClick={onRetryOfflineSync}
                disabled={isSyncingOffline}
                style={{ minHeight: '32px' }}
              >
                {isSyncingOffline ? 'Syncing...' : 'Sync Pending Result'}
              </button>
            )}
          </div>
        )}

        <div className="mcq-stats-strip" style={{ marginBottom: 'var(--space-5)' }}>
          <div className="kpi-tile">
            <span className="kpi-label" style={{ color: 'var(--status-success-text)' }}>Correct</span>
            <span className="kpi-value">{results.correctCount}</span>
          </div>
          <div className="kpi-tile">
            <span className="kpi-label" style={{ color: 'var(--status-danger-text)' }}>Incorrect</span>
            <span className="kpi-value">{results.incorrectCount}</span>
          </div>
          <div className="kpi-tile">
            <span className="kpi-label">Unanswered</span>
            <span className="kpi-value">{results.unansweredCount}</span>
          </div>
          <div className="kpi-tile">
            <span className="kpi-label" style={{ color: 'var(--accent-secondary)' }}>Time Taken</span>
            <span className="kpi-value">{formatTimer(results.durationSeconds)}</span>
          </div>
        </div>

        {subjectBreakdown.length > 1 && (
          <div style={{ marginBottom: 'var(--space-5)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: 'var(--text-meta)', fontWeight: 700, marginBottom: 'var(--space-3)', color: 'var(--text-primary)' }}>
              Subject Performance in This Assessment
            </div>
            <div className="safe-grid-sm">
              {subjectBreakdown.map((sb) => (
                <div key={sb.subject}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                    <span style={{ fontWeight: 600 }}>{sb.subject}</span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {sb.correct}/{sb.total} ({sb.accuracy}%)
                    </span>
                  </div>
                  <ProgressBar
                    progress={sb.accuracy}
                    height={6}
                    color={sb.accuracy >= 70 ? 'var(--accent-success)' : 'var(--accent-primary)'}
                    ariaLabel={`${sb.subject} accuracy ${sb.accuracy}%`}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          <button type="button" className="btn-primary" onClick={onRetake}>
            <RotateCcw size={15} aria-hidden="true" />
            <span>Retake New Set</span>
          </button>
          <button type="button" className="btn-secondary" onClick={onResetToConfig}>
            Change Configuration
          </button>
          {onExit && (
            <button type="button" className="btn-ghost" onClick={onExit}>
              Back to Browse
            </button>
          )}
        </div>
      </section>

      {/* Question-by-Question Review */}
      <section aria-labelledby="quiz-review-heading" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <h3 id="quiz-review-heading" style={{ fontSize: 'var(--text-section-title)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <Award size={19} color="var(--accent-primary)" aria-hidden="true" />
          <span>Question-by-Question Review</span>
        </h3>

        {results.reviewItems.map((item, idx) => {
          const topic = item.relatedTopicId ? getTopicById(item.relatedTopicId) : null;
          const statusState = item.isUnanswered ? 'neutral' : item.isCorrect ? 'correct' : 'incorrect';
          const statusColor = item.isUnanswered
            ? 'var(--text-muted)'
            : item.isCorrect
            ? 'var(--status-success-text)'
            : 'var(--status-danger-text)';

          return (
            <article
              key={item.questionId}
              className="mcq-card"
              style={{
                borderLeft: `3px solid ${
                  item.isUnanswered
                    ? 'var(--border-light)'
                    : item.isCorrect
                    ? 'var(--accent-success)'
                    : 'var(--accent-danger)'
                }`,
              }}
            >
              <div className="mcq-card-header">
                <div className="mcq-card-badges">
                  <span style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--text-muted)' }}>Q{idx + 1}</span>
                  <span className="mcq-pill mcq-pill--info">{item.subject}</span>
                  <DifficultyBadge difficulty={item.difficulty} />
                </div>

                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem', fontWeight: 700, color: statusColor }}>
                  {item.isUnanswered ? (
                    <HelpCircle size={15} aria-hidden="true" />
                  ) : item.isCorrect ? (
                    <CheckCircle2 size={15} aria-hidden="true" />
                  ) : (
                    <XCircle size={15} aria-hidden="true" />
                  )}
                  <span>{item.isUnanswered ? 'Unanswered' : item.isCorrect ? 'Correct' : 'Incorrect'}</span>
                </span>
              </div>

              <h4 className="mcq-question-text">{item.question}</h4>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: 'var(--text-supporting)' }}>
                {!item.isUnanswered && (
                  <div style={{ color: item.isCorrect ? 'var(--status-success-text)' : 'var(--status-danger-text)' }}>
                    <strong>Your Answer: </strong>
                    {item.selectedText}
                  </div>
                )}
                <div style={{ color: 'var(--status-success-text)' }}>
                  <strong>Correct Answer: </strong>
                  {item.correctText}
                </div>
              </div>

              <div className={`mcq-explanation-box is-${statusState}`}>
                <p style={{ fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  <strong style={{ color: 'var(--text-primary)' }}>Explanation: </strong>
                  {item.explanation}
                </p>

                {topic && (
                  <div>
                    <Link to={`/topic/${topic.id}`} className="mcq-inline-link">
                      <BookOpen size={14} aria-hidden="true" />
                      <span>Review Related Lesson: {topic.title}</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
