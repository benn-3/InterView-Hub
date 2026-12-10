import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Pause,
  CheckCircle2,
  ArrowLeft,
  RotateCcw,
  Layers,
  Award,
  Clock,
  WifiOff,
  ShieldCheck,
  Keyboard
} from 'lucide-react';
import { flashcardApi } from '../../services/api';
import {
  recordLocalFlashcardReview,
  generateFlashcardEventId,
  saveActiveFlashcardSession,
  clearActiveFlashcardSession
} from '../../utils/storage';
import { formatIntervalLabel } from '../../../../shared/utils/spacedRepetition';
import Flashcard from './Flashcard';
import ProgressBar from '../common/ProgressBar';

export default function FlashcardReviewSession({
  initialSession,
  cardsById,
  schedulesMap,
  isAuthenticated,
  onReviewRecorded,
  onExit
}) {
  const [cards, setCards] = useState(initialSession?.cards || []);
  const [sessionId] = useState(
    initialSession?.sessionId || `fcs_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  );
  const [currentIndex, setCurrentIndex] = useState(initialSession?.currentIndex || 0);
  const [completedIds, setCompletedIds] = useState(initialSession?.completedCardIds || []);
  const [ratingsSummary, setRatingsSummary] = useState(
    initialSession?.ratingsSummary || { again: 0, hard: 0, good: 0, easy: 0 }
  );
  const [sessionHistory, setSessionHistory] = useState([]);
  const [flipped, setFlipped] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [localSchedules, setLocalSchedules] = useState(schedulesMap || {});
  const [offlineQueuedCount, setOfflineQueuedCount] = useState(0);

  const submittingRef = useRef(false);

  // Build ordered cards list on resume if cards array wasn't pre-populated
  useEffect(() => {
    if ((!cards || cards.length === 0) && initialSession?.cardIds?.length && cardsById) {
      const resolved = initialSession.cardIds.map((id) => cardsById[id]).filter(Boolean);
      setCards(resolved);
    }
  }, [cards, initialSession, cardsById]);

  useEffect(() => {
    setLocalSchedules((prev) => ({ ...(schedulesMap || {}), ...prev }));
  }, [schedulesMap]);

  const currentCard = cards[currentIndex] || null;
  const totalCount = cards.length;
  const completedCount = completedIds.length;
  const remainingCount = Math.max(0, totalCount - completedCount);

  const persistProgress = useCallback(
    (nextIndex, nextCompleted, nextRatings, status = 'in_progress') => {
      saveActiveFlashcardSession({
        sessionId,
        subject: initialSession?.subject || 'all',
        topicId: initialSession?.topicId || 'all',
        mode: initialSession?.mode || 'due',
        cardIds: cards.map((c) => c.id),
        completedCardIds: nextCompleted,
        currentIndex: nextIndex,
        ratingsSummary: nextRatings,
        status,
        updatedAt: new Date().toISOString()
      });
    },
    [cards, initialSession?.mode, initialSession?.subject, initialSession?.topicId, sessionId]
  );

  const handlePauseSession = async () => {
    persistProgress(currentIndex, completedIds, ratingsSummary, 'paused');
    if (isAuthenticated) {
      flashcardApi
        .updateSession(sessionId, {
          status: 'paused',
          currentIndex,
          completedCardIds: completedIds
        })
        .catch(() => {});
    }
    if (onExit) onExit('paused');
  };

  const handleRateCard = useCallback(
    async (card, rating) => {
      if (!card || submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);

      const clientEventId = generateFlashcardEventId();
      const reviewedAt = new Date().toISOString();
      let serverReview = null;

      if (isAuthenticated) {
        try {
          const res = await flashcardApi.submitReview({
            flashcardId: card.id,
            rating,
            clientEventId,
            sessionId
          });
          if (res?.success && res.review) {
            serverReview = { ...res.review, syncStatus: 'verified' };
          }
        } catch {
          // Network unreachable or expired: fall back cleanly to queued offline local SM-2
        }
      }

      const updatedSchedule = recordLocalFlashcardReview(card, rating, {
        queueForCloud: true,
        serverReview,
        clientEventId,
        reviewedAt
      });

      if (!serverReview) {
        setOfflineQueuedCount((c) => c + 1);
      }

      setLocalSchedules((prev) => ({
        ...prev,
        [card.id]: updatedSchedule
      }));

      const nextCompleted = completedIds.includes(card.id)
        ? completedIds
        : [...completedIds, card.id];
      const nextRatings = {
        ...ratingsSummary,
        [rating]: (ratingsSummary[rating] || 0) + 1
      };

      setCompletedIds(nextCompleted);
      setRatingsSummary(nextRatings);
      setSessionHistory((prev) => [
        {
          flashcardId: card.id,
          front: card.front,
          subject: card.subject,
          rating,
          intervalDays: updatedSchedule?.intervalDays || 1,
          easeFactor: updatedSchedule?.easeFactor || 2.5,
          syncStatus: serverReview ? 'verified' : 'pending'
        },
        ...prev
      ]);

      const nextIndex = currentIndex + 1;
      if (nextIndex >= cards.length) {
        clearActiveFlashcardSession();
        setCompleted(true);
        if (isAuthenticated) {
          flashcardApi
            .updateSession(sessionId, {
              status: 'completed',
              currentIndex: cards.length - 1,
              completedCardIds: nextCompleted
            })
            .catch(() => {});
        }
      } else {
        setCurrentIndex(nextIndex);
        setFlipped(false);
        persistProgress(nextIndex, nextCompleted, nextRatings, 'in_progress');
      }

      if (onReviewRecorded) {
        onReviewRecorded();
      }

      submittingRef.current = false;
      setSubmitting(false);
    },
    [
      cards.length,
      completedIds,
      currentIndex,
      isAuthenticated,
      onReviewRecorded,
      persistProgress,
      ratingsSummary,
      sessionId
    ]
  );

  // Keyboard shortcuts during active review: Space/Enter flip, 1-4 rate after reveal
  useEffect(() => {
    if (completed || !currentCard) return undefined;
    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setFlipped((prev) => !prev);
      } else if (flipped && !submitting) {
        const keyMap = { '1': 'again', '2': 'hard', '3': 'good', '4': 'easy' };
        if (keyMap[e.key]) {
          e.preventDefault();
          handleRateCard(currentCard, keyMap[e.key]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [completed, currentCard, flipped, submitting, handleRateCard]);

  if (cards.length === 0) {
    return (
      <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center', maxWidth: '640px', margin: '0 auto' }}>
        <CheckCircle2 size={42} color="var(--accent-success)" style={{ marginBottom: '0.75rem' }} />
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '0.5rem' }}>All Caught Up!</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.925rem', marginBottom: '1.5rem' }}>
          No cards match this review filter right now. Browse decks or relax filters to study additional cards.
        </p>
        <button
          type="button"
          onClick={() => onExit && onExit('empty')}
          style={{
            padding: '0.6rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            background: 'var(--accent-primary)',
            color: '#ffffff',
            border: 'none',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          Back to Revision Dashboard
        </button>
      </div>
    );
  }

  // ==================== SESSION COMPLETE SUMMARY ====================
  if (completed) {
    const totalReviewed = Object.values(ratingsSummary).reduce((a, b) => a + b, 0);
    const positiveCount = (ratingsSummary.good || 0) + (ratingsSummary.easy || 0);
    const retentionPct = totalReviewed > 0 ? Math.round((positiveCount / totalReviewed) * 100) : 0;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '820px', margin: '0 auto', width: '100%' }}>
        <div className="glass-panel" style={{ padding: '2rem', borderTop: '4px solid var(--accent-success)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-success)', marginBottom: '0.35rem' }}>
                <Award size={15} /> REVIEW SESSION COMPLETE
              </div>
              <h2 style={{ fontSize: '1.65rem', fontWeight: 800, margin: 0 }}>
                Reviewed {totalReviewed} Flashcard{totalReviewed !== 1 ? 's' : ''}
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0.25rem 0 0 0' }}>
                SM-2 intervals have been recalculated and scheduled for your future revisions.
              </p>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '2.25rem', fontWeight: 900, color: 'var(--accent-success)', lineHeight: 1 }}>
                {retentionPct}%
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                Strong Recall (Good + Easy)
              </div>
            </div>
          </div>

          {offlineQueuedCount > 0 && (
            <div style={{
              padding: '0.7rem 1rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              color: 'var(--accent-warning)',
              fontSize: '0.825rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '1.25rem'
            }}>
              <WifiOff size={15} />
              <span>
                {offlineQueuedCount} review{offlineQueuedCount > 1 ? 's were' : ' was'} saved locally (pending cloud sync). Sign in or reconnect to sync with the server.
              </span>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.75rem', marginBottom: '1.5rem' }}>
            {[
              { label: 'Again', val: ratingsSummary.again || 0, color: 'var(--accent-danger)' },
              { label: 'Hard', val: ratingsSummary.hard || 0, color: 'var(--accent-warning)' },
              { label: 'Good', val: ratingsSummary.good || 0, color: '#3b82f6' },
              { label: 'Easy', val: ratingsSummary.easy || 0, color: 'var(--accent-success)' }
            ].map((item) => (
              <div key={item.label} style={{ padding: '0.85rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: item.color }}>{item.label.toUpperCase()}</div>
                <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>{item.val}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => onExit && onExit('completed')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.65rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--accent-primary)',
                color: '#ffffff',
                border: 'none',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <ArrowLeft size={15} />
              <span>Return to Dashboard</span>
            </button>
          </div>
        </div>

        {/* Session Card Outcomes Log */}
        {sessionHistory.length > 0 && (
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '0.9rem' }}>
              Cards Scheduled in This Session
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {sessionHistory.map((item, idx) => (
                <div
                  key={`${item.flashcardId}_${idx}`}
                  style={{
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-tertiary)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                    flexWrap: 'wrap'
                  }}
                >
                  <div style={{ flex: '1 1 260px' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-primary)' }}>{item.subject}</div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{item.front}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.78rem', fontWeight: 700 }}>
                    <span style={{ textTransform: 'uppercase' }}>{item.rating}</span>
                    <span style={{ color: 'var(--text-secondary)' }}>Next: {formatIntervalLabel(item.intervalDays)}</span>
                    {item.syncStatus === 'verified' ? (
                      <ShieldCheck size={14} color="var(--accent-success)" title="Server-verified" />
                    ) : (
                      <WifiOff size={14} color="var(--accent-warning)" title="Saved locally (pending sync)" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== ACTIVE REVIEW SESSION ====================
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '820px', margin: '0 auto', width: '100%' }}>
      {/* Top Session Control Strip */}
      <div className="glass-panel" style={{ padding: '1rem 1.35rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <Layers size={18} color="var(--accent-primary)" />
            <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>
              Card {Math.min(currentIndex + 1, totalCount)} of {totalCount}
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              • {remainingCount} remaining
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <button
              type="button"
              onClick={handlePauseSession}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.45rem 0.85rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <Pause size={13} />
              <span>Pause & Save</span>
            </button>
          </div>
        </div>

        <ProgressBar progress={progressPct} height={7} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.74rem', color: 'var(--text-muted)', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <Keyboard size={13} />
            Shortcuts: <strong>Space</strong> to flip • <strong>1-4</strong> to rate recall
          </span>
          <span>Cards count as reviewed once you submit a rating</span>
        </div>
      </div>

      {/* Single Active Flashcard */}
      {currentCard && (
        <Flashcard
          card={currentCard}
          schedule={localSchedules[currentCard.id] || null}
          flipped={flipped}
          onFlipChange={setFlipped}
          onRate={handleRateCard}
          ratingDisabled={submitting}
        />
      )}
    </div>
  );
}
