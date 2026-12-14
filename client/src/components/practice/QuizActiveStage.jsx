import React from 'react';
import { ChevronLeft, ChevronRight, Clock, Flag, Loader2 } from 'lucide-react';
import { formatTimer } from '../../utils/quizEngine';
import DifficultyBadge from '../common/DifficultyBadge';
import ProgressBar from '../common/ProgressBar';
import ConfirmModal from '../common/ConfirmModal';

export default function QuizActiveStage({
  session,
  selectedSubjectLabel,
  currentIdx,
  selections,
  flaggedIds,
  remainingSeconds,
  elapsedSeconds,
  isSubmitting,
  confirmOpen,
  onSelectIdx,
  onSelectOption,
  onToggleFlag,
  onOpenConfirm,
  onCloseConfirm,
  onSubmitAssessment,
}) {
  const currentQ = session.questions[currentIdx];
  const total = session.totalQuestions;
  const answeredCount = session.questions.filter(
    (q) => selections[q.id] !== undefined && selections[q.id] !== null
  ).length;
  const unansweredCount = total - answeredCount;
  const flaggedCount = flaggedIds.size;
  const isFlagged = flaggedIds.has(currentQ.id);
  const selectedOriginal = selections[currentQ.id] ?? null;

  const isLowTime =
    session.timeLimitSeconds > 0 &&
    remainingSeconds <= Math.max(15, Math.floor(session.timeLimitSeconds * 0.2));

  return (
    <div className="page-stack" style={{ gap: 'var(--space-5)' }}>
      {/* Top Status Bar */}
      <div className="surface-card mcq-active-topbar">
        <div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase' }}>
            {selectedSubjectLabel} • {session.timeLimitSeconds > 0 ? 'Timed Assessment' : 'Assessment Mode'}
          </div>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            Question {currentIdx + 1} of {total}
          </div>
        </div>

        <div className="mcq-active-progress">
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>
            <span>Answered: {answeredCount}/{total}</span>
            <span>Flagged: {flaggedCount}</span>
          </div>
          <ProgressBar
            progress={(answeredCount / total) * 100}
            height={7}
            color="var(--accent-primary)"
            ariaLabel={`Assessment progress: ${answeredCount} of ${total} answered`}
          />
        </div>

        <div className="mcq-active-actions">
          <div
            className={`mcq-timer-chip ${isLowTime ? 'is-low' : ''}`}
            aria-live={isLowTime ? 'polite' : 'off'}
            aria-label={
              session.timeLimitSeconds > 0
                ? `Time remaining ${formatTimer(remainingSeconds)}`
                : `Time elapsed ${formatTimer(elapsedSeconds)}`
            }
          >
            <Clock size={15} aria-hidden="true" />
            <span>
              {session.timeLimitSeconds > 0
                ? formatTimer(remainingSeconds)
                : `Elapsed ${formatTimer(elapsedSeconds)}`}
            </span>
          </div>

          <button
            type="button"
            className="btn-primary"
            onClick={onOpenConfirm}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Submitting...' : 'Finish & Submit'}
          </button>
        </div>
      </div>

      {/* Question Card + Navigator */}
      <div className="mcq-active-grid">
        <article className="mcq-card">
          <div className="mcq-card-header">
            <div className="mcq-card-badges">
              <span className="mcq-pill mcq-pill--info">{currentQ.subject}</span>
              <DifficultyBadge difficulty={currentQ.difficulty} />
            </div>

            <button
              type="button"
              onClick={() => onToggleFlag(currentQ.id)}
              className={isFlagged ? 'btn-secondary' : 'btn-ghost'}
              style={
                isFlagged
                  ? {
                      background: 'var(--status-warning-bg)',
                      borderColor: 'var(--status-warning-border)',
                      color: 'var(--status-warning-text)',
                    }
                  : undefined
              }
              aria-pressed={isFlagged}
            >
              <Flag size={14} fill={isFlagged ? 'currentColor' : 'none'} aria-hidden="true" />
              <span>{isFlagged ? 'Flagged for Review' : 'Mark for Review'}</span>
            </button>
          </div>

          <h3 className="mcq-question-text">{currentQ.question}</h3>

          <div className="mcq-options-list" role="radiogroup" aria-label={`Answer choices for question ${currentIdx + 1}`}>
            {currentQ.displayOptions.map((opt, displayIdx) => {
              const isSelected = selectedOriginal === opt.originalIndex;
              return (
                <button
                  key={`${currentQ.id}_${opt.originalIndex}`}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onSelectOption(currentQ.id, opt.originalIndex)}
                  disabled={isSubmitting}
                  className={`mcq-option-btn ${isSelected ? 'is-selected' : ''}`}
                >
                  <span className="mcq-option-main">
                    <span className="mcq-option-key">{String.fromCharCode(65 + displayIdx)}</span>
                    <span className="mcq-option-text">{opt.text}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mcq-nav-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onSelectIdx(Math.max(0, currentIdx - 1))}
              disabled={currentIdx === 0}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              <span>Previous</span>
            </button>

            {currentIdx < total - 1 ? (
              <button
                type="button"
                className="btn-primary"
                onClick={() => onSelectIdx(Math.min(total - 1, currentIdx + 1))}
              >
                <span>Next Question</span>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                onClick={onOpenConfirm}
                disabled={isSubmitting}
              >
                <span>Submit Assessment</span>
              </button>
            )}
          </div>
        </article>

        <aside className="surface-card" aria-label="Question navigator">
          <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 'var(--space-3)' }}>
            Question Navigator
          </h4>

          <div className="mcq-navigator-grid">
            {session.questions.map((q, idx) => {
              const isCurr = idx === currentIdx;
              const isAns = selections[q.id] !== undefined && selections[q.id] !== null;
              const isFlag = flaggedIds.has(q.id);
              const classes = [
                'mcq-nav-num',
                isFlag ? 'is-flagged' : isAns ? 'is-answered' : '',
                isCurr ? 'is-current' : '',
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectIdx(idx)}
                  className={classes}
                  aria-current={isCurr ? 'step' : undefined}
                  aria-label={`Question ${idx + 1}${isFlag ? ', flagged for review' : isAns ? ', answered' : ', unanswered'}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="mcq-legend-list">
            <div className="mcq-legend-row">
              <span className="mcq-legend-key">
                <span className="mcq-legend-dot mcq-legend-dot--answered" aria-hidden="true" />
                <span>Answered</span>
              </span>
              <strong>{answeredCount}</strong>
            </div>
            <div className="mcq-legend-row">
              <span className="mcq-legend-key">
                <span className="mcq-legend-dot" aria-hidden="true" />
                <span>Unanswered</span>
              </span>
              <strong>{unansweredCount}</strong>
            </div>
            <div className="mcq-legend-row">
              <span className="mcq-legend-key">
                <span className="mcq-legend-dot mcq-legend-dot--flagged" aria-hidden="true" />
                <span>Flagged for Review</span>
              </span>
              <strong>{flaggedCount}</strong>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmModal
        isOpen={confirmOpen}
        title="Submit Assessment?"
        message={`You have answered ${answeredCount} of ${total} questions (${unansweredCount} unanswered, ${flaggedCount} flagged for review). Ready to grade and submit?`}
        confirmText={isSubmitting ? 'Submitting...' : 'Submit Now'}
        cancelText="Continue Reviewing"
        onConfirm={() => onSubmitAssessment(false)}
        onCancel={onCloseConfirm}
      />

      {isSubmitting && (
        <div className="status-banner status-banner--info" role="status">
          <Loader2 size={16} aria-hidden="true" />
          <span>Grading assessment on server...</span>
        </div>
      )}
    </div>
  );
}
