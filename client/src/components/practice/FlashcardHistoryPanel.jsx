import React from 'react';
import { History, CheckCircle2, HardDrive } from 'lucide-react';
import EmptyState from '../common/EmptyState';

const RATING_META = {
  again: { label: 'Again', pillClass: 'fc-pill--danger' },
  hard: { label: 'Hard', pillClass: 'fc-pill--warning' },
  good: { label: 'Good', pillClass: 'fc-pill--info' },
  easy: { label: 'Easy', pillClass: 'fc-pill--success' }
};

function formatDateTime(value) {
  if (!value) return 'Recently';
  try {
    return new Date(value).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return 'Recently';
  }
}

export default function FlashcardHistoryPanel({
  logs = [],
  cardsById = new Map(),
  loading = false,
  isAuthenticated = false,
  onStartReview
}) {
  if (loading && logs.length === 0) {
    return (
      <div className="fc-history-list" aria-label="Loading review history">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="fc-skeleton-card" />
        ))}
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <EmptyState
        type="general"
        title="No flashcard reviews recorded yet"
        description="Complete a spaced-repetition review session and rate cards with Again, Hard, Good, or Easy to track your recall intervals here."
        actionText={onStartReview ? "Start Today's Review" : undefined}
        onAction={onStartReview}
      />
    );
  }

  return (
    <section className="surface-card" aria-labelledby="fc-history-heading">
      <div className="fc-section-header" style={{ marginBottom: 'var(--space-4)' }}>
        <div>
          <h2 id="fc-history-heading" className="fc-section-title">
            <History size={18} /> Recent Flashcard Reviews
          </h2>
          <p className="fc-section-subtitle">
            {isAuthenticated
              ? 'Synchronized cloud review history merged with recent offline reviews.'
              : 'Local review log stored in this browser. Sign in to sync across devices.'}
          </p>
        </div>
        <span className="fc-pill">{logs.length} entr{logs.length === 1 ? 'y' : 'ies'}</span>
      </div>

      <div className="fc-history-list">
        {logs.map((entry, idx) => {
          const card = cardsById.get(entry.flashcardId);
          const rating = RATING_META[entry.rating] || RATING_META.good;
          const prevInterval = entry.previousIntervalDays ?? 0;
          const nextInterval = entry.newIntervalDays ?? entry.nextIntervalDays ?? entry.intervalDays ?? 0;
          const isSynced =
            entry.syncStatus === 'verified' ||
            Boolean(entry._id || entry.serverRecorded);

          return (
            <div
              key={entry.clientEventId || entry._id || `${entry.flashcardId}-${idx}`}
              className="fc-history-row"
            >
              <div className="fc-history-main">
                <div className="fc-history-question">
                  {card?.question || entry.flashcardId}
                </div>
                <div className="fc-history-sub">
                  <span>{entry.subject || card?.subject || 'General'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDateTime(entry.reviewedAt || entry.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span>Interval: {prevInterval}d → {nextInterval}d</span>
                </div>
              </div>

              <div className="fc-history-right">
                <span className={`fc-pill ${rating.pillClass}`}>{rating.label}</span>
                {isSynced ? (
                  <span className="fc-pill fc-pill--success" title="Saved to cloud account">
                    <CheckCircle2 size={12} aria-hidden="true" /> Synced
                  </span>
                ) : (
                  <span className="fc-pill" title="Stored locally in browser">
                    <HardDrive size={12} aria-hidden="true" /> Local
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
