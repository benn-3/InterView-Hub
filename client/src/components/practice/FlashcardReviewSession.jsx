import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  CheckCircle2,
  Pause,
  ArrowLeft,
  ArrowRight,
  CloudOff,
  Sparkles,
  BookOpen
} from 'lucide-react';
import { formatIntervalLabel, VALID_RATINGS } from '../../../../shared/utils/spacedRepetition.js';
import { flashcardApi } from '../../services/api';
import {
  clearActiveFlashcardSession,
  generateFlashcardEventId,
  recordLocalFlashcardReview,
  saveActiveFlashcardSession
} from '../../utils/storage';
import ProgressBar from '../common/ProgressBar';
import Flashcard from './Flashcard';

const RATING_PILL = {
  again: { label: 'Again', className: 'fc-pill--danger' },
  hard: { label: 'Hard', className: 'fc-pill--warning' },
  good: { label: 'Good', className: 'fc-pill--info' },
  easy: { label: 'Easy', className: 'fc-pill--success' }
};

export default function FlashcardReviewSession({
  initialSession,
  cardsById,
  schedulesMap,
  isAuthenticated,
  onReviewRecorded,
  onExit
}) {
  const queue = useMemo(() => {
    const ids = Array.isArray(initialSession?.cardIds) ? initialSession.cardIds : [];
    return ids.map((id) => cardsById.get(id)).filter(Boolean);
  }, [initialSession?.cardIds, cardsById]);

  const [completedIds, setCompletedIds] = useState(() =>
    Array.isArray(initialSession?.completedIds) ? initialSession.completedIds : []
  );

  const [currentIndex, setCurrentIndex] = useState(() => {
    const raw = Number(initialSession?.currentIndex || 0);
    if (queue.length === 0) return 0;
    const clamped = Math.min(Math.max(raw, 0), queue.length - 1);
    if (!completedIds.includes(queue[clamped]?.id)) return clamped;
    const firstUncompleted = queue.findIndex((c) => !completedIds.includes(c.id));
    return firstUncompleted >= 0 ? firstUncompleted : clamped;
  });

  const [flipped, setFlipped] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [offlineQueuedCount, setOfflineQueuedCount] = useState(0);
  const [sessionFinished, setSessionFinished] = useState(() =>
    queue.length > 0 && (initialSession?.completedIds?.length || 0) >= queue.length
  );
  const [sessionLogs, setSessionLogs] = useState([]);
  const [statusError, setStatusError] = useState('');

  const activeCard = queue[currentIndex] || null;
  const completedCount = completedIds.length;
  const totalCount = queue.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 100;
  const alreadyRatedInSession = activeCard ? completedIds.includes(activeCard.id) : false;

  const findNextUncompletedIndex = useCallback(
    (fromIndex, nextCompleted) => {
      for (let i = fromIndex + 1; i < queue.length; i += 1) {
        if (!nextCompleted.includes(queue[i].id)) return i;
      }
      for (let i = 0; i < queue.length; i += 1) {
        if (!nextCompleted.includes(queue[i].id)) return i;
      }
      return fromIndex;
    },
    [queue]
  );

  const persistSessionSnapshot = useCallback(
    async (nextIndex, nextCompleted, status = 'active') => {
      if (!initialSession?.sessionId) return;
      const snapshot = {
        ...initialSession,
        currentIndex: nextIndex,
        completedIds: nextCompleted,
        status,
        updatedAt: new Date().toISOString()
      };
      if (status === 'completed') {
        clearActiveFlashcardSession();
      } else {
        saveActiveFlashcardSession(snapshot);
      }
      if (isAuthenticated) {
        try {
          await flashcardApi.updateSession(initialSession.sessionId, {
            currentIndex: nextIndex,
            completedIds: nextCompleted,
            status
          });
        } catch {
          // Local snapshot remains preserved when offline
        }
      }
    },
    [initialSession, isAuthenticated]
  );

  const handleRate = useCallback(
    async (rating) => {
      if (!activeCard || submitting || sessionFinished || alreadyRatedInSession) return;
      if (!VALID_RATINGS.includes(rating)) return;

      setSubmitting(true);
      setStatusError('');
      const clientEventId = generateFlashcardEventId();
      const reviewedAt = new Date().toISOString();
      let serverReview = null;
      let synced = false;

      if (isAuthenticated) {
        try {
          const res = await flashcardApi.submitReview({
            flashcardId: activeCard.id,
            rating,
            clientEventId,
            sessionId: initialSession?.sessionId || null
          });
          if (res?.review) {
            serverReview = res.review;
            synced = true;
          }
        } catch {
          setOfflineQueuedCount((c) => c + 1);
          setStatusError('Saved offline. Your review will synchronize once your connection is restored.');
        }
      }

      const localSaved = recordLocalFlashcardReview(activeCard, rating, {
        queueForCloud: isAuthenticated && !synced,
        serverReview,
        clientEventId,
        reviewedAt
      });

      const nextIntervalDays =
        serverReview?.intervalDays ?? localSaved?.intervalDays ?? 1;

      setSessionLogs((prev) => [
        ...prev,
        {
          flashcardId: activeCard.id,
          question: activeCard.question,
          subject: activeCard.subject,
          rating,
          intervalDays: nextIntervalDays,
          synced
        }
      ]);

      const nextCompleted = completedIds.includes(activeCard.id)
        ? completedIds
        : [...completedIds, activeCard.id];
      setCompletedIds(nextCompleted);

      const allDone = nextCompleted.length >= queue.length;
      if (allDone) {
        await persistSessionSnapshot(currentIndex, nextCompleted, 'completed');
        setSessionFinished(true);
      } else {
        const nextIdx = findNextUncompletedIndex(currentIndex, nextCompleted);
        setCurrentIndex(nextIdx);
        setFlipped(false);
        await persistSessionSnapshot(nextIdx, nextCompleted, 'active');
      }

      onReviewRecorded?.();
      setSubmitting(false);
    },
    [
      activeCard,
      alreadyRatedInSession,
      completedIds,
      currentIndex,
      findNextUncompletedIndex,
      initialSession?.sessionId,
      isAuthenticated,
      onReviewRecorded,
      persistSessionSnapshot,
      queue.length,
      sessionFinished,
      submitting
    ]
  );

  const handlePauseAndSave = async () => {
    await persistSessionSnapshot(currentIndex, completedIds, 'paused');
    onExit?.('dashboard', { paused: true });
  };

  useEffect(() => {
    if (sessionFinished || !activeCard) return undefined;

    const handleKeyDown = (e) => {
      const target = e.target;
      if (target && target.closest('input, textarea, select')) return;

      if (e.key === ' ' || e.key === 'Enter') {
        if (target && target.closest('button, a')) return;
        e.preventDefault();
        setFlipped((prev) => !prev);
        return;
      }

      if (flipped && !submitting && !alreadyRatedInSession) {
        const map = { '1': 'again', '2': 'hard', '3': 'good', '4': 'easy' };
        if (map[e.key]) {
          e.preventDefault();
          handleRate(map[e.key]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeCard, alreadyRatedInSession, flipped, handleRate, sessionFinished, submitting]);

  if (queue.length === 0) {
    return (
      <div className="fc-session-wrap">
        <div className="surface-card fc-complete-card">
          <div className="fc-complete-hero">
            <div className="fc-complete-icon">
              <CheckCircle2 size={24} />
            </div>
            <div>
              <h2 className="fc-section-title">All Caught Up</h2>
              <p className="fc-section-subtitle">
                No cards currently match this review queue filter. Try switching queue mode to Full Subject Deck or pick another subject.
              </p>
            </div>
          </div>
          <div className="fc-complete-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={() => onExit?.('dashboard')}
            >
              Back to Revision Dashboard
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onExit?.('browse')}
            >
              Browse Flashcards
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (sessionFinished) {
    const ratingSummary = sessionLogs.reduce(
      (acc, entry) => {
        acc[entry.rating] = (acc[entry.rating] || 0) + 1;
        return acc;
      },
      { again: 0, hard: 0, good: 0, easy: 0 }
    );
    const strongRecallCount = ratingSummary.good + ratingSummary.easy;
    const strongRecallPct =
      sessionLogs.length > 0 ? Math.round((strongRecallCount / sessionLogs.length) * 100) : 0;

    return (
      <div className="fc-session-wrap">
        <div className="surface-card fc-complete-card">
          <div className="fc-complete-hero">
            <div className="fc-complete-icon">
              <CheckCircle2 size={24} />
            </div>
            <div>
              <h2 className="fc-section-title">Review Session Complete</h2>
              <p className="fc-section-subtitle">
                All {totalCount} card{totalCount === 1 ? '' : 's'} in this queue have updated SM-2 intervals.
              </p>
            </div>
          </div>

          <div className="fc-stats-grid">
            <div className="fc-kpi-tile">
              <span className="kpi-label">Reviewed</span>
              <span className="kpi-value">{sessionLogs.length}</span>
              <span className="kpi-sub">Cards rated in session</span>
            </div>
            <div className="fc-kpi-tile">
              <span className="kpi-label">Strong Recall</span>
              <span className="kpi-value">{strongRecallPct}%</span>
              <span className="kpi-sub">Good or Easy responses</span>
            </div>
            <div className="fc-kpi-tile">
              <span className="kpi-label">Need Follow-up</span>
              <span className="kpi-value">{ratingSummary.again + ratingSummary.hard}</span>
              <span className="kpi-sub">{ratingSummary.again} again · {ratingSummary.hard} hard</span>
            </div>
          </div>

          {offlineQueuedCount > 0 && (
            <div className="status-banner status-banner--warning">
              <CloudOff size={18} style={{ flexShrink: 0 }} />
              <span>
                {offlineQueuedCount} review{offlineQueuedCount === 1 ? '' : 's'} saved locally while offline and queued for synchronization.
              </span>
            </div>
          )}

          {sessionLogs.length > 0 && (
            <div>
              <h3 className="fc-mastery-title" style={{ marginBottom: 'var(--space-3)' }}>
                Session Breakdown
              </h3>
              <div className="fc-log-list">
                {sessionLogs.map((log, idx) => {
                  const pill = RATING_PILL[log.rating] || RATING_PILL.good;
                  return (
                    <div key={`${log.flashcardId}-${idx}`} className="fc-log-row">
                      <span className="fc-log-question">{log.question}</span>
                      <div className="fc-log-meta">
                        <span className={`fc-pill ${pill.className}`}>{pill.label}</span>
                        <span>Next: {formatIntervalLabel(log.intervalDays)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="fc-complete-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={() => onExit?.('dashboard')}
            >
              <Sparkles size={16} /> Return to Dashboard
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onExit?.('browse', { filter: ratingSummary.again > 0 ? 'forgotten' : 'all' })}
            >
              <BookOpen size={16} />
              {ratingSummary.again > 0 ? 'Browse Forgotten Cards' : 'Browse Full Deck'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fc-session-wrap">
      <div className="surface-card fc-session-header">
        <div className="fc-session-top">
          <div className="fc-session-meta">
            <span className="fc-pill fc-pill--info">
              {initialSession?.mode === 'due_only'
                ? 'Due & Overdue'
                : initialSession?.mode === 'forgotten'
                  ? 'Forgotten Deck'
                  : initialSession?.mode === 'all'
                    ? 'Full Deck'
                    : "Today's Queue"}
            </span>
            <span className="fc-pill">
              {initialSession?.subject && initialSession.subject !== 'all'
                ? initialSession.subject
                : 'All Subjects'}
            </span>
            <span className="fc-section-subtitle">
              Card {currentIndex + 1} of {totalCount} · {completedCount} completed
            </span>
          </div>

          <div className="fc-session-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={handlePauseAndSave}
            >
              <Pause size={15} /> Pause & Save
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => onExit?.('dashboard')}
            >
              Exit
            </button>
          </div>
        </div>

        <ProgressBar
          progress={progressPercent}
          height={8}
          ariaLabel="Review session completion progress"
        />
      </div>

      {statusError && (
        <div className="status-banner status-banner--warning" role="status">
          <CloudOff size={17} style={{ flexShrink: 0 }} />
          <span>{statusError}</span>
        </div>
      )}

      {alreadyRatedInSession && (
        <div className="status-banner status-banner--success" role="status">
          <CheckCircle2 size={17} style={{ flexShrink: 0 }} />
          <span>This card has already been rated in the current session. Navigate to another card to continue.</span>
        </div>
      )}

      <Flashcard
        card={activeCard}
        schedule={schedulesMap[activeCard.id] || null}
        flipped={flipped}
        onFlipChange={setFlipped}
        onRate={handleRate}
        ratingDisabled={submitting || alreadyRatedInSession}
      />

      <div className="fc-session-nav">
        <button
          type="button"
          className="btn-secondary"
          disabled={currentIndex === 0}
          onClick={() => {
            setCurrentIndex((i) => Math.max(0, i - 1));
            setFlipped(false);
          }}
        >
          <ArrowLeft size={15} /> Previous
        </button>

        <span className="fc-session-shortcuts">
          Shortcuts: Space / Enter to flip · 1 Again · 2 Hard · 3 Good · 4 Easy
        </span>

        <button
          type="button"
          className="btn-secondary"
          disabled={currentIndex >= totalCount - 1}
          onClick={() => {
            setCurrentIndex((i) => Math.min(totalCount - 1, i + 1));
            setFlipped(false);
          }}
        >
          Next <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
