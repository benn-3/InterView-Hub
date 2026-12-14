import React from 'react';
import {
  Clock,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Award,
  Flame,
  Play,
  Trash2,
  RefreshCw,
  CloudOff
} from 'lucide-react';
import ProgressBar from '../common/ProgressBar';

export default function FlashcardStatsGrid({
  stats,
  loadingCloud = false,
  pausedBannerSession = null,
  pendingOfflineCount = 0,
  syncingOffline = false,
  isAuthenticated = false,
  onSyncPending,
  onResumeSession,
  onDiscardSession
}) {
  const kpis = [
    {
      label: 'Due Today',
      value: stats.dueToday ?? 0,
      sub: 'Scheduled for today',
      icon: Clock,
      tone: 'info'
    },
    {
      label: 'Overdue',
      value: stats.overdue ?? 0,
      sub: 'Past scheduled date',
      icon: AlertTriangle,
      tone: (stats.overdue ?? 0) > 0 ? 'danger' : 'neutral'
    },
    {
      label: 'New Cards',
      value: stats.newCards ?? 0,
      sub: 'Not yet reviewed',
      icon: Sparkles,
      tone: 'neutral'
    },
    {
      label: 'Reviewed Today',
      value: stats.reviewedToday ?? 0,
      sub: 'Ratings submitted today',
      icon: CheckCircle2,
      tone: 'success'
    },
    {
      label: 'Mastered',
      value: stats.masteredCards ?? 0,
      sub: `${stats.learningCards ?? 0} learning · ${stats.relearningCards ?? 0} relearning`,
      icon: Award,
      tone: 'success'
    },
    {
      label: 'Review Streak',
      value: `${stats.currentStreak ?? 0}d`,
      sub: `${stats.upcomingNext7Days ?? 0} due next 7d`,
      icon: Flame,
      tone: (stats.currentStreak ?? 0) > 0 ? 'warning' : 'neutral'
    }
  ];

  return (
    <>
      {pendingOfflineCount > 0 && (
        <div className="status-banner status-banner--warning" role="status">
          <div className="fc-banner-row" style={{ width: '100%' }}>
            <div className="fc-banner-content">
              <CloudOff size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div className="fc-banner-title">
                  {pendingOfflineCount} offline review{pendingOfflineCount === 1 ? '' : 's'} pending cloud sync
                </div>
                <div className="fc-banner-sub">
                  {isAuthenticated
                    ? 'Sync now so server spaced-repetition schedules stay up to date across devices.'
                    : 'Sign in with Google to synchronize local spaced-repetition progress to your account.'}
                </div>
              </div>
            </div>
            {isAuthenticated && onSyncPending && (
              <div className="fc-banner-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onSyncPending}
                  disabled={syncingOffline}
                >
                  <RefreshCw size={15} />
                  {syncingOffline ? 'Syncing...' : 'Sync Now'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {pausedBannerSession && (
        <div className="status-banner status-banner--info">
          <div className="fc-banner-row" style={{ width: '100%' }}>
            <div className="fc-banner-content">
              <Play size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div className="fc-banner-title">Unfinished review session paused</div>
                <div className="fc-banner-sub">
                  {pausedBannerSession.subject && pausedBannerSession.subject !== 'all'
                    ? pausedBannerSession.subject
                    : 'All Subjects'}{' '}
                  · {pausedBannerSession.completedIds?.length || 0} of{' '}
                  {pausedBannerSession.cardIds?.length || 0} cards completed
                </div>
              </div>
            </div>
            <div className="fc-banner-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => onResumeSession?.(pausedBannerSession)}
              >
                <Play size={15} /> Resume Session
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={onDiscardSession}
                aria-label="Discard paused review session"
              >
                <Trash2 size={15} /> Discard
              </button>
            </div>
          </div>
        </div>
      )}

      {loadingCloud && stats.totalCards === 0 ? (
        <div className="fc-stats-grid" aria-label="Loading flashcard statistics">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div key={idx} className="fc-skeleton-card" />
          ))}
        </div>
      ) : (
        <div className="fc-stats-grid" aria-label="Flashcard review metrics">
          {kpis.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="fc-kpi-tile">
                <div className="fc-kpi-head">
                  <span className="kpi-label">{item.label}</span>
                  <span className={`fc-kpi-icon fc-kpi-icon--${item.tone}`} aria-hidden="true">
                    <Icon size={15} />
                  </span>
                </div>
                <div className="kpi-value">{item.value}</div>
                <div className="kpi-sub">{item.sub}</div>
              </div>
            );
          })}
        </div>
      )}

      <div className="surface-card fc-mastery-card">
        <div className="fc-mastery-top">
          <h2 className="fc-mastery-title">Curriculum Retention & Mastery</h2>
          <span className="fc-mastery-meta">
            {stats.masteredCards ?? 0} of {stats.totalCards ?? 0} cards mastered ({stats.masteryPercent ?? 0}%)
            {loadingCloud ? ' · Updating cloud sync…' : ''}
          </span>
        </div>
        <ProgressBar
          progress={stats.masteryPercent ?? 0}
          height={10}
          ariaLabel="Overall flashcard curriculum mastery"
        />
      </div>
    </>
  );
}
