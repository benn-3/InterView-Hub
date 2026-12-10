import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  RotateCw,
  CheckCircle2,
  RefreshCw,
  BookOpen,
  Clock,
  Tag,
  WifiOff,
  ShieldCheck,
  Info
} from 'lucide-react';
import { getTopicById } from '../../contentRegistry';
import {
  FLASHCARD_RATINGS,
  classifyCardSchedule,
  formatIntervalLabel,
  previewNextIntervals
} from '../../../../shared/utils/spacedRepetition';
import DifficultyBadge from '../common/DifficultyBadge';

const RATING_COLORS = {
  again: { bg: 'rgba(239, 68, 68, 0.14)', border: 'rgba(239, 68, 68, 0.45)', color: 'var(--accent-danger)' },
  hard: { bg: 'rgba(245, 158, 11, 0.14)', border: 'rgba(245, 158, 11, 0.45)', color: 'var(--accent-warning)' },
  good: { bg: 'rgba(59, 130, 246, 0.14)', border: 'rgba(59, 130, 246, 0.45)', color: '#3b82f6' },
  easy: { bg: 'rgba(16, 185, 129, 0.14)', border: 'rgba(16, 185, 129, 0.45)', color: 'var(--accent-success)' }
};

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
  const [showExplanation, setShowExplanation] = useState(false);

  const isControlled = typeof controlledFlipped === 'boolean';
  const flipped = isControlled ? controlledFlipped : internalFlipped;

  useEffect(() => {
    setInternalFlipped(false);
    setShowExplanation(false);
  }, [card?.id]);

  const toggleFlip = () => {
    const next = !flipped;
    if (!isControlled) setInternalFlipped(next);
    if (onFlipChange) onFlipChange(next);
  };

  const relatedTopic = card?.relatedTopicId ? getTopicById(card.relatedTopicId) : null;
  const bucket = schedule ? classifyCardSchedule(schedule) : 'new';
  const intervalPreviews = onRate ? previewNextIntervals(schedule || {}) : null;

  const scheduleBadge = (() => {
    if (!schedule || Number(schedule.reviewCount || 0) === 0) {
      return { text: 'New', color: 'var(--text-muted)', bg: 'var(--bg-tertiary)' };
    }
    if (bucket === 'overdue') {
      return { text: 'Overdue', color: 'var(--accent-danger)', bg: 'rgba(239, 68, 68, 0.14)' };
    }
    if (bucket === 'due_today') {
      return { text: 'Due Today', color: 'var(--accent-warning)', bg: 'var(--accent-warning-light)' };
    }
    if (schedule.status === 'mastered') {
      return {
        text: `Mastered • ${formatIntervalLabel(schedule.intervalDays)}`,
        color: 'var(--accent-success)',
        bg: 'var(--accent-success-light)'
      };
    }
    return {
      text: `Next in ${formatIntervalLabel(schedule.intervalDays)}`,
      color: 'var(--accent-primary)',
      bg: 'var(--accent-primary-light)'
    };
  })();

  const leftBorderColor =
    bucket === 'overdue'
      ? '4px solid var(--accent-danger)'
      : schedule?.status === 'mastered' || isKnown
      ? '4px solid var(--accent-success)'
      : schedule?.status === 'relearning' || needsRevision
      ? '4px solid var(--accent-warning)'
      : undefined;

  return (
    <div style={{ perspective: '1000px', width: '100%' }}>
      <div
        className="glass-panel"
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        aria-label={`Flashcard: ${card.front}. Press Space or Enter to flip.`}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            toggleFlip();
          }
        }}
        onClick={toggleFlip}
        style={{
          minHeight: compact ? '250px' : '310px',
          padding: compact ? '1.5rem' : '2rem',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          cursor: 'pointer',
          borderLeft: leftBorderColor,
          transition: 'transform 0.18s ease, box-shadow 0.18s ease',
          outline: 'none'
        }}
      >
        {/* Top Metadata Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <span style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              padding: '0.2rem 0.6rem',
              borderRadius: 'var(--radius-full)',
              background: 'var(--accent-primary-light)',
              color: 'var(--accent-primary)'
            }}>
              {card.subject}
            </span>

            {card.difficulty && <DifficultyBadge difficulty={card.difficulty} />}

            {card.category && (
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                {card.category}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              fontSize: '0.72rem',
              fontWeight: 700,
              padding: '0.2rem 0.55rem',
              borderRadius: 'var(--radius-full)',
              background: scheduleBadge.bg,
              color: scheduleBadge.color
            }}>
              <Clock size={11} />
              <span>{scheduleBadge.text}</span>
            </span>

            {schedule?.syncStatus === 'pending' && (
              <span
                title="Queued offline — not yet synced to server"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: 'var(--accent-warning)'
                }}
              >
                <WifiOff size={12} /> Local
              </span>
            )}
            {schedule?.syncStatus === 'verified' && (
              <span
                title="Synced with server SM-2 schedule"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: 'var(--accent-success)'
                }}
              >
                <ShieldCheck size={12} /> Synced
              </span>
            )}
          </div>
        </div>

        {/* Center Question / Answer Content */}
        <div style={{ padding: '1.35rem 0', textAlign: flipped ? 'left' : 'center' }}>
          {!flipped ? (
            <div>
              <span style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: 'var(--accent-secondary)',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                display: 'block',
                marginBottom: '0.6rem'
              }}>
                Question • Click or press Space to reveal
              </span>
              <h3 style={{
                fontSize: compact ? '1.2rem' : '1.4rem',
                fontWeight: 700,
                color: 'var(--text-primary)',
                lineHeight: 1.45,
                margin: 0
              }}>
                {card.front}
              </h3>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: 'var(--accent-success)',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase'
                }}>
                  Answer
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  <RotateCw size={12} /> Click card to flip back
                </span>
              </div>

              <pre style={{
                fontSize: '0.975rem',
                fontFamily: 'var(--font-sans)',
                color: 'var(--text-primary)',
                whiteSpace: 'pre-wrap',
                lineHeight: 1.65,
                margin: 0
              }}>
                {card.back}
              </pre>

              {card.explanation && (
                <div onClick={(e) => e.stopPropagation()} style={{ marginTop: '0.25rem' }}>
                  {!showExplanation && compact ? (
                    <button
                      type="button"
                      onClick={() => setShowExplanation(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.3rem 0.65rem',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-tertiary)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-secondary)',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      <Info size={13} />
                      <span>Show Interview Note</span>
                    </button>
                  ) : (
                    <div style={{
                      padding: '0.7rem 0.9rem',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-tertiary)',
                      borderLeft: '3px solid var(--accent-primary)',
                      fontSize: '0.825rem',
                      color: 'var(--text-secondary)',
                      lineHeight: 1.5
                    }}>
                      <strong style={{ color: 'var(--text-primary)' }}>Note: </strong>
                      {card.explanation}
                    </div>
                  )}
                </div>
              )}

              {/* Tags + Related Lesson Link */}
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.6rem',
                  paddingTop: '0.4rem'
                }}
              >
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  {(card.tags || []).slice(0, 4).map((t) => (
                    <span
                      key={t}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.2rem',
                        fontSize: '0.7rem',
                        padding: '0.15rem 0.45rem',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-tertiary)',
                        color: 'var(--text-muted)',
                        fontWeight: 600
                      }}
                    >
                      <Tag size={10} />
                      <span>#{t}</span>
                    </span>
                  ))}
                </div>

                {relatedTopic && (
                  <Link
                    to={`/topic/${relatedTopic.id}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: 'var(--accent-primary)',
                      textDecoration: 'none'
                    }}
                  >
                    <BookOpen size={13} />
                    <span>Lesson: {relatedTopic.title}</span>
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Actions */}
        <div
          style={{
            display: 'flex',
            justifyContent: onRate ? 'space-between' : 'flex-end',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.65rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border-color)'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {onRate ? (
            <>
              {!flipped ? (
                <button
                  type="button"
                  onClick={toggleFlip}
                  style={{
                    width: '100%',
                    padding: '0.65rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--accent-primary)',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.45rem'
                  }}
                >
                  <RotateCw size={15} />
                  <span>Reveal Answer (Space)</span>
                </button>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '0.5rem', width: '100%' }}>
                  {['again', 'hard', 'good', 'easy'].map((key, idx) => {
                    const meta = FLASHCARD_RATINGS[key];
                    const palette = RATING_COLORS[key];
                    const days = intervalPreviews?.[key] ?? 1;
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={ratingDisabled}
                        onClick={() => onRate(card, key)}
                        style={{
                          padding: '0.55rem 0.5rem',
                          borderRadius: 'var(--radius-md)',
                          background: palette.bg,
                          border: `1px solid ${palette.border}`,
                          color: palette.color,
                          cursor: ratingDisabled ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '0.15rem'
                        }}
                      >
                        <span style={{ fontSize: '0.825rem', fontWeight: 800 }}>
                          {idx + 1}. {meta.label}
                        </span>
                        <span style={{ fontSize: '0.7rem', opacity: 0.9, fontWeight: 600 }}>
                          {formatIntervalLabel(days)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onStatusChange && onStatusChange(card.id, 'revision')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.45rem 0.95rem',
                  borderRadius: 'var(--radius-md)',
                  background: needsRevision ? 'var(--accent-warning-light)' : 'var(--bg-tertiary)',
                  color: needsRevision ? 'var(--accent-warning)' : 'var(--text-secondary)',
                  border: `1px solid ${needsRevision ? 'rgba(245, 158, 11, 0.4)' : 'var(--border-color)'}`,
                  fontSize: '0.825rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <RefreshCw size={14} />
                <span>Need Revision</span>
              </button>

              <button
                type="button"
                onClick={() => onStatusChange && onStatusChange(card.id, 'known')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.45rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  background: isKnown ? 'var(--accent-success-light)' : 'var(--bg-tertiary)',
                  color: isKnown ? 'var(--accent-success)' : 'var(--text-secondary)',
                  border: `1px solid ${isKnown ? 'rgba(16, 185, 129, 0.4)' : 'var(--border-color)'}`,
                  fontSize: '0.825rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <CheckCircle2 size={14} />
                <span>I Know This</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
