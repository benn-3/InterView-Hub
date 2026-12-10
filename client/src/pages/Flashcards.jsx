import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Layers,
  Play,
  Shuffle,
  Filter,
  Clock,
  Flame,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  History,
  LayoutGrid,
  Square,
  ChevronLeft,
  ChevronRight,
  WifiOff,
  ShieldCheck,
  RotateCcw,
  Trash2
} from 'lucide-react';
import { flashcardsData } from '../data/flashcards';
import { allMarkdownTopics, getTopicById, matchesSubject } from '../contentRegistry';
import { flashcardApi } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useProgress } from '../hooks/useProgress';
import {
  getFlashcardSrsMap,
  getFlashcardLocalLogs,
  getPendingFlashcardReviews,
  removePendingFlashcardReviews,
  applyServerFlashcardSchedules,
  recordLocalFlashcardReview,
  generateFlashcardEventId,
  getActiveFlashcardSession,
  clearActiveFlashcardSession,
  getStreakData
} from '../utils/storage';
import {
  buildReviewQueue,
  classifyCardSchedule,
  computeRevisionDashboardStats,
  isFrequentlyForgotten,
  formatIntervalLabel
} from '../../../shared/utils/spacedRepetition';
import Flashcard from '../components/practice/Flashcard';
import FlashcardReviewSession from '../components/practice/FlashcardReviewSession';
import ProgressBar from '../components/common/ProgressBar';

export default function Flashcards() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const progress = useProgress();

  // Tabs: 'dashboard' | 'browse' | 'history' | 'session'
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedSubject, setSelectedSubject] = useState(searchParams.get('subject') || 'all');
  const [selectedTopicId, setSelectedTopicId] = useState(searchParams.get('topic') || 'all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('filter') || 'all');
  const [browseLayout, setBrowseLayout] = useState('focus'); // 'focus' | 'grid'
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [focusIdx, setFocusIdx] = useState(0);

  // Spaced repetition state
  const [srsMap, setSrsMap] = useState(() => getFlashcardSrsMap());
  const [pendingReviews, setPendingReviews] = useState(() => getPendingFlashcardReviews());
  const [localLogs, setLocalLogs] = useState(() => getFlashcardLocalLogs());
  const [serverStats, setServerStats] = useState(null);
  const [serverLogs, setServerLogs] = useState([]);
  const [activeSessionData, setActiveSessionData] = useState(null);
  const [pausedBannerSession, setPausedBannerSession] = useState(() => getActiveFlashcardSession());
  const [syncingOffline, setSyncingOffline] = useState(false);

  const cardsById = useMemo(() => {
    const map = {};
    for (const c of flashcardsData) {
      map[c.id] = c;
    }
    return map;
  }, []);

  const refreshLocalState = useCallback(() => {
    setSrsMap(getFlashcardSrsMap());
    setPendingReviews(getPendingFlashcardReviews());
    setLocalLogs(getFlashcardLocalLogs());
    setPausedBannerSession(getActiveFlashcardSession());
  }, []);

  const fetchCloudRevisionData = useCallback(async () => {
    if (!isAuthenticated) {
      setServerStats(null);
      setServerLogs([]);
      return;
    }
    try {
      const [statsRes, historyRes] = await Promise.all([
        flashcardApi.getStats(),
        flashcardApi.getHistory(1, 'all', 40)
      ]);
      if (statsRes?.success) {
        if (statsRes.schedules) {
          const merged = applyServerFlashcardSchedules(statsRes.schedules);
          setSrsMap(merged);
        }
        setServerStats(statsRes.stats || null);
        if (statsRes.activeSession && !getActiveFlashcardSession()) {
          setPausedBannerSession(statsRes.activeSession);
        }
      }
      if (historyRes?.success) {
        setServerLogs(historyRes.logs || []);
      }
    } catch {
      // Fall back gracefully to localSM-2 state when offline
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshLocalState();
    fetchCloudRevisionData();
  }, [refreshLocalState, fetchCloudRevisionData]);

  useEffect(() => {
    const onStorageUpdate = () => refreshLocalState();
    window.addEventListener('interview_storage_updated', onStorageUpdate);
    return () => window.removeEventListener('interview_storage_updated', onStorageUpdate);
  }, [refreshLocalState]);

  // Compute authoritative dashboard stats (server when synced cleanly without pending offline deltas; local otherwise)
  const localStreak = getStreakData().currentStreak || 0;
  const computedLocalStats = useMemo(() => {
    return computeRevisionDashboardStats({
      cards: flashcardsData,
      progressMap: srsMap,
      reviewLogs: localLogs,
      currentStreak: progress.streak?.currentStreak ?? localStreak
    });
  }, [srsMap, localLogs, progress.streak?.currentStreak, localStreak]);

  const dashboardStats =
    isAuthenticated && serverStats && pendingReviews.length === 0
      ? serverStats
      : computedLocalStats;

  const subjects = useMemo(() => {
    return Array.from(new Set(flashcardsData.map((f) => f.subject)));
  }, []);

  const availableTopicsForFilter = useMemo(() => {
    const topicIdsInCards = new Set(
      flashcardsData
        .filter((c) => selectedSubject === 'all' || matchesSubject(c.subject, selectedSubject))
        .map((c) => c.relatedTopicId)
        .filter(Boolean)
    );
    return allMarkdownTopics.filter((t) => topicIdsInCards.has(t.id));
  }, [selectedSubject]);

  const startReviewSession = useCallback(
    async ({
      subject = 'all',
      topicId = 'all',
      mode = 'due',
      shuffle = false
    } = {}) => {
      const queue = buildReviewQueue({
        cards: flashcardsData,
        progressMap: srsMap,
        subject,
        topicId,
        mode,
        maxNew: 15,
        shuffle,
        matchesSubjectFn: matchesSubject
      });

      const sessionId = `fcs_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const sessionPayload = {
        sessionId,
        subject,
        topicId,
        mode,
        cardIds: queue.map((c) => c.id),
        completedCardIds: [],
        currentIndex: 0,
        ratingsSummary: { again: 0, hard: 0, good: 0, easy: 0 },
        cards: queue
      };

      if (isAuthenticated && queue.length > 0) {
        flashcardApi
          .startSession({
            sessionId,
            subject,
            topicId,
            mode,
            cardIds: queue.map((c) => c.id)
          })
          .catch(() => {});
      }

      setActiveSessionData(sessionPayload);
      setActiveTab('session');
    },
    [isAuthenticated, srsMap]
  );

  // Support deep links like /flashcards?mode=review&subject=oop&topic=...
  useEffect(() => {
    const urlMode = searchParams.get('mode');
    if (urlMode === 'review') {
      const subj = searchParams.get('subject') || 'all';
      const topic = searchParams.get('topic') || 'all';
      const filter = searchParams.get('filter') || 'due';
      const queueMode = filter === 'forgotten' ? 'forgotten' : filter === 'all' ? 'all' : 'due';
      startReviewSession({ subject: subj, topicId: topic, mode: queueMode });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, startReviewSession]);

  const handleResumeSession = () => {
    if (!pausedBannerSession) return;
    const resolvedCards = (pausedBannerSession.cardIds || [])
      .map((id) => cardsById[id])
      .filter(Boolean);
    setActiveSessionData({
      ...pausedBannerSession,
      cards: resolvedCards
    });
    setActiveTab('session');
  };

  const handleDiscardSession = () => {
    if (isAuthenticated && pausedBannerSession?.sessionId) {
      flashcardApi
        .updateSession(pausedBannerSession.sessionId, { status: 'completed' })
        .catch(() => {});
    }
    clearActiveFlashcardSession();
    setPausedBannerSession(null);
  };

  const handleSyncPendingOffline = async () => {
    if (!isAuthenticated || pendingReviews.length === 0 || syncingOffline) return;
    try {
      setSyncingOffline(true);
      const res = await flashcardApi.syncReviews(pendingReviews);
      if (res?.success) {
        removePendingFlashcardReviews(pendingReviews.map((e) => e.clientEventId));
        if (res.schedules) {
          applyServerFlashcardSchedules(res.schedules);
        }
        await fetchCloudRevisionData();
        refreshLocalState();
      }
    } finally {
      setSyncingOffline(false);
    }
  };

  // Filtered browse cards + deterministic optional shuffle
  const filteredBrowseCards = useMemo(() => {
    const base = flashcardsData.filter((card) => {
      if (selectedSubject !== 'all' && !matchesSubject(card.subject, selectedSubject)) return false;
      if (selectedTopicId !== 'all' && card.relatedTopicId !== selectedTopicId) return false;
      if (selectedDifficulty !== 'all' && (card.difficulty || 'medium') !== selectedDifficulty) return false;

      const sched = srsMap[card.id] || null;
      const bucket = classifyCardSchedule(sched);
      if (statusFilter === 'due' && bucket !== 'due_today' && bucket !== 'overdue') return false;
      if (statusFilter === 'overdue' && bucket !== 'overdue') return false;
      if (statusFilter === 'new' && bucket !== 'new') return false;
      if (statusFilter === 'learning' && sched?.status !== 'learning' && sched?.status !== 'relearning') return false;
      if (statusFilter === 'mastered' && sched?.status !== 'mastered') return false;
      if (statusFilter === 'forgotten' && !isFrequentlyForgotten(sched)) return false;
      return true;
    });

    if (shuffleSeed === 0) return base;
    const copy = [...base];
    let seed = shuffleSeed;
    for (let i = copy.length - 1; i > 0; i -= 1) {
      seed = (seed * 16807) % 2147483647;
      const j = seed % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [selectedSubject, selectedTopicId, selectedDifficulty, statusFilter, srsMap, shuffleSeed]);

  useEffect(() => {
    setFocusIdx(0);
  }, [selectedSubject, selectedTopicId, selectedDifficulty, statusFilter, shuffleSeed]);

  const handleBrowseRate = async (card, rating) => {
    const clientEventId = generateFlashcardEventId();
    let serverReview = null;
    if (isAuthenticated) {
      try {
        const res = await flashcardApi.submitReview({
          flashcardId: card.id,
          rating,
          clientEventId
        });
        if (res?.success && res.review) {
          serverReview = { ...res.review, syncStatus: 'verified' };
        }
      } catch {
        // Offline fallback handled below
      }
    }
    recordLocalFlashcardReview(card, rating, {
      queueForCloud: true,
      serverReview,
      clientEventId
    });
    refreshLocalState();
    fetchCloudRevisionData();
    progress.refresh();
  };

  // Keyboard arrow navigation inside Browse Focus Carousel
  useEffect(() => {
    if (activeTab !== 'browse' || browseLayout !== 'focus' || filteredBrowseCards.length === 0) return undefined;
    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setFocusIdx((i) => Math.min(filteredBrowseCards.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setFocusIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, browseLayout, filteredBrowseCards.length]);

  const combinedHistoryLogs = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const l of pendingReviews.map((p) => ({
      id: p.clientEventId,
      flashcardId: p.flashcardId,
      subject: cardsById[p.flashcardId]?.subject || 'General',
      relatedTopicId: cardsById[p.flashcardId]?.relatedTopicId || null,
      rating: p.rating,
      newIntervalDays: srsMap[p.flashcardId]?.intervalDays || 1,
      nextReviewAt: srsMap[p.flashcardId]?.nextReviewAt || p.reviewedAt,
      reviewedAt: p.reviewedAt,
      syncStatus: 'pending'
    }))) {
      seen.add(l.id);
      list.push(l);
    }
    const sourceLogs = isAuthenticated && serverLogs.length > 0 ? serverLogs : localLogs;
    for (const item of sourceLogs) {
      const key = item.clientEventId || item.id;
      if (!seen.has(key)) {
        seen.add(key);
        list.push({
          ...item,
          syncStatus: isAuthenticated && serverLogs.length > 0 ? 'verified' : item.syncStatus || 'local'
        });
      }
    }
    return list;
  }, [pendingReviews, serverLogs, localLogs, isAuthenticated, cardsById, srsMap]);

  if (activeTab === 'session' && activeSessionData) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <button
            type="button"
            onClick={() => {
              setActiveTab('dashboard');
              refreshLocalState();
              fetchCloudRevisionData();
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <ArrowLeft size={16} /> Back to Revision Dashboard
          </button>
        </div>

        <FlashcardReviewSession
          initialSession={activeSessionData}
          cardsById={cardsById}
          schedulesMap={srsMap}
          isAuthenticated={isAuthenticated}
          onReviewRecorded={() => {
            refreshLocalState();
            progress.refresh();
          }}
          onExit={() => {
            setActiveTab('dashboard');
            refreshLocalState();
            fetchCloudRevisionData();
          }}
        />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Header & Top Navigation */}
      <div>
        <Link
          to="/practice"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.85rem' }}
        >
          <ArrowLeft size={16} /> Back to Practice Hub
        </Link>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.3rem' }}>
              Spaced-Repetition Flashcards
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: 0 }}>
              SM-2 memory scheduling across {dashboardStats.totalCards} interview cards and 22 curriculum subjects
            </p>
          </div>

          <button
            type="button"
            onClick={() => startReviewSession({ mode: 'due' })}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.75rem 1.4rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent-primary)',
              color: '#ffffff',
              border: 'none',
              fontWeight: 800,
              fontSize: '0.925rem',
              cursor: 'pointer'
            }}
          >
            <Play size={16} fill="currentColor" />
            <span>
              Start Today&apos;s Review ({dashboardStats.dueNowTotal + Math.min(15, dashboardStats.newCards)})
            </span>
          </button>
        </div>

        {/* Tab Strip */}
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '1.35rem' }}>
          {[
            { id: 'dashboard', label: 'Daily Revision Dashboard', icon: Layers },
            { id: 'browse', label: `Browse Decks (${flashcardsData.length})`, icon: Filter },
            { id: 'history', label: `Review History (${combinedHistoryLogs.length})`, icon: History }
          ].map((t) => {
            const Icon = t.icon;
            const isAct = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.55rem 1.05rem',
                  borderRadius: 'var(--radius-md)',
                  background: isAct ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                  color: isAct ? '#ffffff' : 'var(--text-secondary)',
                  border: `1px solid ${isAct ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                <Icon size={15} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Offline Pending Sync Banner */}
      {pendingReviews.length > 0 && (
        <div
          className="glass-panel"
          style={{
            padding: '0.9rem 1.25rem',
            borderLeft: '4px solid var(--accent-warning)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.875rem' }}>
            <WifiOff size={16} color="var(--accent-warning)" />
            <span>
              <strong>{pendingReviews.length}</strong> offline review{pendingReviews.length > 1 ? 's' : ''} saved locally and awaiting cloud synchronization.
            </span>
          </div>
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleSyncPendingOffline}
              disabled={syncingOffline}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--accent-warning)',
                color: '#111827',
                border: 'none',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: syncingOffline ? 'not-allowed' : 'pointer'
              }}
            >
              {syncingOffline ? 'Syncing...' : 'Sync Pending Reviews'}
            </button>
          ) : (
            <Link to="/login" style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
              Sign in to sync to cloud
            </Link>
          )}
        </div>
      )}

      {/* ==================== TAB 1: DAILY REVISION DASHBOARD ==================== */}
      {activeTab === 'dashboard' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
          {/* Resume Unfinished / Paused Session Banner */}
          {pausedBannerSession && pausedBannerSession.cardIds?.length > 0 && pausedBannerSession.status !== 'completed' && (
            <div
              className="glass-panel"
              style={{
                padding: '1.1rem 1.35rem',
                borderLeft: '4px solid var(--accent-primary)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem'
              }}
            >
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--accent-primary)', textTransform: 'uppercase' }}>
                  Unfinished Review Session
                </div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700 }}>
                  {pausedBannerSession.completedCardIds?.length || 0} of {pausedBannerSession.cardIds.length} cards completed
                  {pausedBannerSession.subject && pausedBannerSession.subject !== 'all' ? ` • ${pausedBannerSession.subject}` : ''}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.6rem' }}>
                <button
                  type="button"
                  onClick={handleResumeSession}
                  style={{
                    padding: '0.5rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--accent-primary)',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.825rem',
                    cursor: 'pointer'
                  }}
                >
                  Resume Session
                </button>
                <button
                  type="button"
                  onClick={handleDiscardSession}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    padding: '0.5rem 0.8rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-secondary)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <Trash2 size={13} />
                  <span>Discard</span>
                </button>
              </div>
            </div>
          )}

          {/* 6 KPI Metric Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '1rem' }}>
            {[
              { label: 'Due Today', value: dashboardStats.dueToday, color: 'var(--accent-warning)', icon: Clock },
              { label: 'Overdue Cards', value: dashboardStats.overdue, color: 'var(--accent-danger)', icon: AlertCircle },
              { label: 'New Cards', value: dashboardStats.newCards, color: 'var(--accent-primary)', icon: Layers },
              { label: 'Reviewed Today', value: dashboardStats.reviewedToday, color: 'var(--accent-secondary)', icon: CheckCircle2 },
              { label: 'Mastered Cards', value: `${dashboardStats.masteredCards} / ${dashboardStats.totalCards}`, color: 'var(--accent-success)', icon: ShieldCheck },
              { label: 'Review Streak', value: `${dashboardStats.currentStreak} day${dashboardStats.currentStreak === 1 ? '' : 's'}`, color: '#f97316', icon: Flame }
            ].map((m) => {
              const Icon = m.icon;
              return (
                <div key={m.label} className="glass-panel" style={{ padding: '1.15rem 1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      {m.label}
                    </span>
                    <Icon size={16} color={m.color} />
                  </div>
                  <div style={{ fontSize: '1.55rem', fontWeight: 900, color: m.color }}>
                    {m.value}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Learning Progress Overview Bar */}
          <div className="glass-panel" style={{ padding: '1.35rem 1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Overall Mastery & Retention Progress</h2>
                <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>
                  {dashboardStats.masteredCards} mastered • {dashboardStats.learningCards} learning • {dashboardStats.relearningCards} relearning • {dashboardStats.newCards} unseen
                </p>
              </div>
              <span style={{ fontSize: '1.15rem', fontWeight: 900, color: 'var(--accent-success)' }}>
                {dashboardStats.masteryPercent}% Mastered
              </span>
            </div>
            <ProgressBar progress={dashboardStats.masteryPercent} height={10} />
          </div>

          {/* Subject-wise Revision Performance */}
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1rem' }}>
              Subject-Wise Revision Performance (22 Subjects)
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
              {(dashboardStats.subjectBreakdown || []).map((s) => (
                <div
                  key={s.subject}
                  className="glass-panel"
                  style={{ padding: '1.15rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>{s.subject}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {s.totalCards} cards • Ease avg {s.avgEaseFactor}
                      </div>
                    </div>
                    <span style={{
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      padding: '0.2rem 0.55rem',
                      borderRadius: 'var(--radius-full)',
                      background: s.overdue > 0 ? 'rgba(239, 68, 68, 0.14)' : 'var(--bg-tertiary)',
                      color: s.overdue > 0 ? 'var(--accent-danger)' : 'var(--text-secondary)'
                    }}>
                      {s.dueTotal} due
                    </span>
                  </div>

                  <ProgressBar progress={s.masteryPercent} height={6} />

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    <span>Mastered: {s.masteredCards}/{s.totalCards}</span>
                    <button
                      type="button"
                      onClick={() => startReviewSession({ subject: s.subject, mode: 'due' })}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--accent-primary)',
                        fontWeight: 800,
                        fontSize: '0.78rem',
                        cursor: 'pointer',
                        padding: 0
                      }}
                    >
                      Review Deck →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: BROWSE & STUDY DECKS ==================== */}
      {activeTab === 'browse' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Filters & Mode Strip */}
          <div className="glass-panel" style={{ padding: '1rem 1.25rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                value={selectedSubject}
                onChange={(e) => {
                  setSelectedSubject(e.target.value);
                  setSelectedTopicId('all');
                }}
                style={{
                  padding: '0.45rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.84rem'
                }}
              >
                <option value="all">All Subjects (22)</option>
                {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>

              <select
                value={selectedTopicId}
                onChange={(e) => setSelectedTopicId(e.target.value)}
                style={{
                  padding: '0.45rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.84rem',
                  maxWidth: '230px'
                }}
              >
                <option value="all">All Topics ({availableTopicsForFilter.length})</option>
                {availableTopicsForFilter.map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>

              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                style={{
                  padding: '0.45rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.84rem'
                }}
              >
                <option value="all">All Difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{
                  padding: '0.45rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.84rem'
                }}
              >
                <option value="all">All Schedule States</option>
                <option value="due">Due & Overdue</option>
                <option value="overdue">Overdue Only</option>
                <option value="new">New Only</option>
                <option value="learning">Learning / Relearning</option>
                <option value="mastered">Mastered</option>
                <option value="forgotten">Frequently Forgotten</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => setShuffleSeed(Math.floor(Math.random() * 100000) + 1)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.45rem 0.8rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <Shuffle size={14} />
                <span>Shuffle</span>
              </button>

              <button
                type="button"
                onClick={() => setBrowseLayout(browseLayout === 'focus' ? 'grid' : 'focus')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.45rem 0.8rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {browseLayout === 'focus' ? <LayoutGrid size={14} /> : <Square size={14} />}
                <span>{browseLayout === 'focus' ? 'Grid View' : 'Focus Card'}</span>
              </button>
            </div>
          </div>

          {filteredBrowseCards.length === 0 ? (
            <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No flashcards match your selected filters. Try resetting status or topic filters.
            </div>
          ) : browseLayout === 'focus' ? (
            <div style={{ maxWidth: '800px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                <span>Card {Math.min(focusIdx + 1, filteredBrowseCards.length)} of {filteredBrowseCards.length}</span>
                <span>Use ← / → arrows to navigate • Space to flip</span>
              </div>

              <Flashcard
                card={filteredBrowseCards[Math.min(focusIdx, filteredBrowseCards.length - 1)]}
                schedule={srsMap[filteredBrowseCards[Math.min(focusIdx, filteredBrowseCards.length - 1)].id] || null}
                onRate={handleBrowseRate}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  disabled={focusIdx <= 0}
                  onClick={() => setFocusIdx((i) => Math.max(0, i - 1))}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.55rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    color: focusIdx <= 0 ? 'var(--text-muted)' : 'var(--text-primary)',
                    fontWeight: 700,
                    cursor: focusIdx <= 0 ? 'not-allowed' : 'pointer'
                  }}
                >
                  <ChevronLeft size={16} />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  disabled={focusIdx >= filteredBrowseCards.length - 1}
                  onClick={() => setFocusIdx((i) => Math.min(filteredBrowseCards.length - 1, i + 1))}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.55rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    color: focusIdx >= filteredBrowseCards.length - 1 ? 'var(--text-muted)' : 'var(--text-primary)',
                    fontWeight: 700,
                    cursor: focusIdx >= filteredBrowseCards.length - 1 ? 'not-allowed' : 'pointer'
                  }}
                >
                  <span>Next</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '1.5rem' }}>
              {filteredBrowseCards.map((card) => (
                <Flashcard
                  key={card.id}
                  card={card}
                  schedule={srsMap[card.id] || null}
                  onRate={handleBrowseRate}
                  compact
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: REVIEW HISTORY ==================== */}
      {activeTab === 'history' && (
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '1rem' }}>
            Recent Flashcard Review Log
          </h2>

          {combinedHistoryLogs.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No reviews recorded yet. Click &quot;Start Today&apos;s Review&quot; to begin scheduling cards!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {combinedHistoryLogs.slice(0, 50).map((log, idx) => {
                const card = cardsById[log.flashcardId];
                const topic = log.relatedTopicId ? getTopicById(log.relatedTopicId) : null;
                return (
                  <div
                    key={`${log.id}_${idx}`}
                    style={{
                      padding: '0.85rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-tertiary)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                      flexWrap: 'wrap'
                    }}
                  >
                    <div style={{ flex: '1 1 280px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-primary)' }}>{log.subject}</span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {new Date(log.reviewedAt).toLocaleString()}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                        {card?.front || log.flashcardId}
                      </div>
                      {topic && (
                        <Link to={`/topic/${topic.id}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: 'var(--accent-primary)', marginTop: '0.25rem' }}>
                          <BookOpen size={12} /> {topic.title}
                        </Link>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.78rem', fontWeight: 700 }}>
                      <span style={{
                        padding: '0.2rem 0.55rem',
                        borderRadius: 'var(--radius-full)',
                        background: 'var(--bg-card)',
                        textTransform: 'uppercase'
                      }}>
                        {log.rating}
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        Next: {formatIntervalLabel(log.newIntervalDays)}
                      </span>
                      {log.syncStatus === 'verified' ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', color: 'var(--accent-success)' }}>
                          <ShieldCheck size={13} /> Synced
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', color: 'var(--accent-warning)' }}>
                          <WifiOff size={13} /> Local
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
