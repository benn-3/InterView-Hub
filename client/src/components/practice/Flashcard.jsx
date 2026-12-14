import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  RotateCw,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Eye
} from 'lucide-react';
import {
  classifyCardSchedule,
  formatIntervalLabel,
  previewNextIntervals
} from '../../../../shared/utils/spacedRepetition.js';
import DifficultyBadge from '../common/DifficultyBadge';
import '../../styles/flashcards.css';

const RATING_OPTIONS = [
  { key: 'again', label: 'Again', shortcut: '1', className: 'fc-rating-btn--again' },
  { key: 'hard', label: 'Hard', shortcut: '2', className: 'fc-rating-btn--hard' },
  { key: 'good', label: 'Good', shortcut: '3', className: 'fc-rating-btn--good' },
  { key: 'easy', label: 'Easy', shortcut: '4', className: 'fc-rating-btn--easy' }
];

function getBucketMeta(schedule) {
  if (!schedule || Number(schedule.reviewCount || 0) === 0) {
    return { label: 'New', className: 'fc-pill' };
  }
  if (schedule.status === 'mastered') {
    return { label: 'Mastered', className: 'fc-pill--success' };
  }
  const bucket = classifyCardSchedule(schedule);
  if (bucket === 'overdue') {
    return { label: 'Overdue', className: 'fc-pill--danger' };
  }
  if (bucket === 'due_today') {
    return { label: 'Due Today', className: 'fc-pill--info' };
  }
  if (schedule.status === 'relearning') {
    return { label: 'Relearning', className: 'fc-pill--warning' };
  }
  return { label: 'Scheduled', className: 'fc-pill--success' };
}

export default function Flashcard({
  card,
  schedule = null,
  isKnown = false,
  needsRevision = false,
  flipped: controlledFlipped,
  onFlipChange,
  onRate,
  onStatusChange,
  ratingDisabled = false,
  compact = false
}) {
  const [internalFlipped, setInternalFlipped] = useState(false);
  const [showNotes, setShowNotes] = useState(false);

  const isControlled = controlledFlipped !== undefined;
  const isFlipped = isControlled ? Boolean(controlledFlipped) : internalFlipped;

  useEffect(() => {
    if (!isControlled) {
      setInternalFlipped(false);
    }
    setShowNotes(false);
  }, [card?.id, isControlled]);

  if (!card) return null;

  const setFlipped = (next) => {
    if (!isControlled) {
      setInternalFlipped(next);
    }
    if (onFlipChange) {
      onFlipChange(next);
    }
  };

  const toggleFlip = () => setFlipped(!isFlipped);
  const isSm2Mode = typeof onRate === 'function';
  const bucketMeta = getBucketMeta(schedule);
  const intervals = isSm2Mode ? previewNextIntervals(schedule || {}) : null;
  const notesText = card.explanation || card.notes || '';
  const tags = Array.isArray(card.tags) ? card.tags : [];

  return (
    <article
      className={`fc-card${compact ? ' fc-card--compact' : ''}`}
      aria-label={`Flashcard: ${card.question}`}
    >
      <div className="fc-card-topbar">
        <div className="fc-card-badges">
          {card.subject && <span className="fc-pill">{card.subject}</span>}
          {card.difficulty && <DifficultyBadge difficulty={card.difficulty} />}
          {isSm2Mode ? (
            <span className={`fc-pill ${bucketMeta.className}`}>{bucketMeta.label}</span>
          ) : (
            <>
              {isKnown && (
                <span className="fc-pill fc-pill--success">
                  <CheckCircle2 size={12} aria-hidden="true" /> Known
                </span>
              )}
              {needsRevision && (
                <span className="fc-pill fc-pill--warning">
                  <AlertCircle size={12} aria-hidden="true" /> Needs Revision
                </span>
              )}
            </>
          )}
        </div>

        <div className="fc-card-topbar-right">
          {card.relatedTopicId && (
            <Link
              to={`/topic/${card.relatedTopicId}`}
              className="fc-topic-link"
              title="Open related study guide"
            >
              <BookOpen size={13} aria-hidden="true" />
              <span>Study Guide</span>
            </Link>
          )}
        </div>
      </div>

      <button
        type="button"
        className={`fc-flip-surface${isFlipped ? ' fc-flip-surface--answer' : ''}`}
        onClick={toggleFlip}
        aria-pressed={isFlipped}
        aria-label={
          isFlipped
            ? 'Showing answer. Activate to flip back to question.'
            : 'Showing question. Activate to reveal answer.'
        }
      >
        <span className="fc-side-header">
          <span className={`fc-side-kicker${isFlipped ? ' fc-side-kicker--answer' : ''}`}>
            {isFlipped ? 'Answer' : 'Question'}
          </span>
          <span className="fc-flip-cue">
            <RotateCw size={13} aria-hidden="true" />
            <span>{isFlipped ? 'Show Question' : 'Flip Card'}</span>
          </span>
        </span>

        <span className={isFlipped ? 'fc-answer-body' : 'fc-question-body'}>
          {isFlipped ? card.answer : card.question}
        </span>

        {tags.length > 0 && (
          <span className="fc-tags-row">
            {tags.slice(0, 4).map((tag) => (
              <span key={tag} className="fc-tag">
                #{tag}
              </span>
            ))}
          </span>
        )}
      </button>

      {notesText && (
        <div className="fc-notes-wrap">
          <button
            type="button"
            className="fc-notes-toggle"
            aria-expanded={showNotes}
            onClick={() => setShowNotes((prev) => !prev)}
          >
            {showNotes ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            <span>{showNotes ? 'Hide Notes & Explanation' : 'Show Notes & Explanation'}</span>
          </button>
          {showNotes && <div className="fc-notes-box">{notesText}</div>}
        </div>
      )}

      <div className="fc-card-footer">
        {isSm2Mode ? (
          !isFlipped ? (
            <div className="fc-reveal-row">
              <button
                type="button"
                className="btn-primary"
                onClick={() => setFlipped(true)}
              >
                <Eye size={16} /> Reveal Answer
              </button>
              <span className="fc-reveal-hint">Tip: Press Space or Enter to flip</span>
            </div>
          ) : (
            <div className="fc-rating-grid" role="group" aria-label="Rate your recall">
              {RATING_OPTIONS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  className={`fc-rating-btn ${option.className}`}
                  disabled={ratingDisabled}
                  onClick={() => onRate(option.key, card)}
                  aria-label={`Rate ${option.label} (shortcut ${option.shortcut}), next review in ${formatIntervalLabel(intervals?.[option.key] ?? 1)}`}
                >
                  <span className="fc-rating-title">
                    {option.label} ({option.shortcut})
                  </span>
                  <span className="fc-rating-interval">
                    {formatIntervalLabel(intervals?.[option.key] ?? 1)}
                  </span>
                </button>
              ))}
            </div>
          )
        ) : (
          <div className="fc-legacy-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={toggleFlip}
            >
              <RotateCw size={15} /> {isFlipped ? 'Show Question' : 'Flip Card'}
            </button>

            {typeof onStatusChange === 'function' && (
              <div className="fc-legacy-btn-group">
                <button
                  type="button"
                  className={`btn-secondary${needsRevision ? ' fc-btn-active-warning' : ''}`}
                  aria-pressed={needsRevision}
                  onClick={() => onStatusChange(card.id, 'revision')}
                >
                  <AlertCircle size={15} /> Need Revision
                </button>
                <button
                  type="button"
                  className={`btn-secondary${isKnown ? ' fc-btn-active-success' : ''}`}
                  aria-pressed={isKnown}
                  onClick={() => onStatusChange(card.id, 'known')}
                >
                  <CheckCircle2 size={15} /> I Know This
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
