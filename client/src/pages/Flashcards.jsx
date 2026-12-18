import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Layers,
  LayoutDashboard,
  History,
  Play,
  Shuffle,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  LayoutGrid,
  Square,
  Compass,
  Cloud,
  HardDrive
} from 'lucide-react';
import {
  buildReviewQueue,
  classifyCardSchedule,
  computeRevisionDashboardStats,
  isFrequentlyForgotten
} from '../../../shared/utils/spacedRepetition.js';
import { matchesSubject } from '../contentRegistry';
import { usePublishedContent } from '../hooks/usePublishedContent';
import { useAuth } from '../context/AuthContext';
import { flashcardApi } from '../services/api';
import {
  applyServerFlashcardSchedules,
  clearActiveFlashcardSession,
  generateFlashcardEventId,
  getActiveFlashcardSession,
  getFlashcardLocalLogs,
  getFlashcardSrsMap,
  getPendingFlashcardReviews,
  getStreakData,
  recordLocalFlashcardReview,
  removePendingFlashcardReviews,
  saveActiveFlashcardSession
} from '../utils/storage';
import ProgressBar from '../components/common/ProgressBar';
import EmptyState from '../components/common/EmptyState';
import Flashcard from '../components/practice/Flashcard';
import FlashcardStatsGrid from '../components/practice/FlashcardStatsGrid';
import FlashcardSessionSetup from '../components/practice/FlashcardSessionSetup';
import FlashcardReviewSession from '../components/practice/FlashcardReviewSession';
import FlashcardHistoryPanel from '../components/practice/FlashcardHistoryPanel';
import '../styles/flashcards.css';

const GRID_PAGE_SIZE = 24;

function createSessionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `fcs_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export default function Flashcards() {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const deepLinkHandledRef = useRef(false);

  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard | browse | history | session
  const [schedulesMap, setSchedulesMap] = useState(() => getFlashcardSrsMap());
  const [localLogs, setLocalLogs] = useState(() => getFlashcardLocalLogs());
  const [cloudHistory, setCloudHistory] = useState([]);
  const [serverStats, setServerStats] = useState(null);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [cloudError, setCloudError] = useState('');
  const [syncingOffline, setSyncingOffline] = useState(false);

  const [activeSession, setActiveSession] = useState(null);
  const [pausedBannerSession, setPausedBannerSession] = useState(() => getActiveFlashcardSession());

  // Session Setup State (Dashboard Configurator)
  const [setupSubject, setSetupSubject] = useState('all');
  const [setupTopicId, setSetupTopicId] = useState('all');
  const [setupMode, setSetupMode] = useState('due');
  const [setupShuffle, setSetupShuffle] = useState(false);

  // Browse Filters & Layout
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedTopicId, setSelectedTopicId] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [browseLayout, setBrowseLayout] = useState('focus'); // focus | grid
  const [focusIndex, setFocusIndex] = useState(0);
  const [visibleGridCount, setVisibleGridCount] = useState(GRID_PAGE_SIZE);
  const [browseFeedback, setBrowseFeedback] = useState('');

  const {
    items: flashcardsData,
    loading: loadingCards,
    error: cardsError,
    reload: reloadCards,
  } = usePublishedContent('flashcards', { limit: 500 });
  const { items: allMarkdownTopics } = usePublishedContent('materials', { limit: 500 });

  const cardsById = useMemo(() => {
    const map = new Map();
    for (const c of flashcardsData) {
      map.set(c.id, c);
    }
    return map;
  }, [flashcardsData]);

  const subjects = useMemo(() => {
    const set = new Set(flashcardsData.map((c) => c.subject).filter(Boolean));
    return Array.from(set).sort();
  }, [flashcardsData]);

  const topicMapById = useMemo(() => {
    const map = new Map();
    for (const t of allMarkdownTopics) {
      map.set(t.id, t);
    }
    return map;
  }, [allMarkdownTopics]);

  const getTopicsForSubject = useCallback(
    (subj) => {
      const relevantTopicIds = new Set();
      for (const card of flashcardsData) {
        if (!card.relatedTopicId) continue;
        if (subj !== 'all' && !matchesSubject(card.subject, subj)) continue;
        relevantTopicIds.add(card.relatedTopicId);
      }
      return Array.from(relevantTopicIds)
        .map((id) => ({
          id,
          title: topicMapById.get(id)?.title || id
        }))
        .sort((a, b) => a.title.localeCompare(b.title));
    },
    [flashcardsData, topicMapById]
  );

  const setupTopics = useMemo(
    () => getTopicsForSubject(setupSubject),
    [getTopicsForSubject, setupSubject]
  );

  const browseTopics = useMemo(
    () => getTopicsForSubject(selectedSubject),
    [getTopicsForSubject, selectedSubject]
  );

  const refreshLocalSnapshot = useCallback(() => {
    setSchedulesMap(getFlashcardSrsMap());
    setLocalLogs(getFlashcardLocalLogs());
    setPausedBannerSession(getActiveFlashcardSession());
  }, []);

  const hydrateFromCloud = useCallback(async () => {
    if (!isAuthenticated) {
      setServerStats(null);
      setCloudHistory([]);
      setCloudError('');
      return;
    }

    setLoadingCloud(true);
    setCloudError('');
    try {
      const [statsRes, historyRes] = await Promise.all([
        flashcardApi.getStats(),
        flashcardApi.getHistory(1, 'all', 40)
      ]);
      if (statsRes?.schedules) {
        const merged = applyServerFlashcardSchedules(statsRes.schedules);
        setSchedulesMap(merged);
      }
      if (statsRes?.stats) {
        setServerStats(statsRes.stats);
      }
      if (Array.isArray(historyRes?.logs)) {
        setCloudHistory(historyRes.logs);
      }
      if (statsRes?.activeSession) {
        setPausedBannerSession((prev) => prev || statsRes.activeSession);
      }
    } catch {
      setCloudError('Could not refresh cloud spaced-repetition data. Local browser schedules remain active.');
    } finally {
      setLoadingCloud(false);
    }
  }, [isAuthenticated]);

  const syncPendingOffline = useCallback(async () => {
    if (!isAuthenticated || syncingOffline) return;
    const pending = getPendingFlashcardReviews();
    if (pending.length === 0) return;

    setSyncingOffline(true);
    try {
      const res = await flashcardApi.syncReviews(pending);
      if (res) {
        removePendingFlashcardReviews(pending.map((p) => p.clientEventId));
        refreshLocalSnapshot();
        await hydrateFromCloud();
      }
    } catch {
      setCloudError('Offline sync failed temporarily. Queued reviews remain safely stored locally.');
    } finally {
      setSyncingOffline(false);
    }
  }, [hydrateFromCloud, isAuthenticated, refreshLocalSnapshot, syncingOffline]);

  useEffect(() => {
    hydrateFromCloud();
  }, [hydrateFromCloud]);

  const startReviewSession = useCallback(
    async ({
      subject = 'all',
      topicId = 'all',
      mode = 'due',
      shuffle = false
    } = {}) => {
      const queue = buildReviewQueue({
        cards: flashcardsData,
        progressMap: getFlashcardSrsMap(),
        subject,
        topicId,
        mode,
        maxNew: mode === 'all' ? 50 : 15,
        shuffle,
        matchesSubjectFn: matchesSubject
      });

      const sessionObj = {
        sessionId: createSessionId(),
        subject,
        topicId,
        mode,
        cardIds: queue.map((c) => c.id),
        completedIds: [],
        currentIndex: 0,
        status: 'active',
        createdAt: new Date().toISOString()
      };

      saveActiveFlashcardSession(sessionObj);
      setPausedBannerSession(sessionObj);
      setActiveSession(sessionObj);
      setActiveTab('session');

      if (isAuthenticated && sessionObj.cardIds.length > 0) {
        try {
          await flashcardApi.startSession({
            sessionId: sessionObj.sessionId,
            subject,
            topicId,
            mode,
            cardIds: sessionObj.cardIds
          });
        } catch {
          // Session runs locally if API fails
        }
      }
    },
    [flashcardsData, isAuthenticated]
  );

  // Handle deep-link ?mode=review&subject=...&topic=...&filter=...
  useEffect(() => {
    if (deepLinkHandledRef.current || flashcardsData.length === 0) return;
    const modeParam = searchParams.get('mode');
    const subjectParam = searchParams.get('subject');
    const topicParam = searchParams.get('topic');
    const filterParam = searchParams.get('filter');

    if (!modeParam && !subjectParam && !topicParam && !filterParam) return;
    deepLinkHandledRef.current = true;

    const matchedSubject = subjectParam
      ? (subjects.find((s) => matchesSubject(s, subjectParam)) || subjectParam)
      : null;

    if (matchedSubject) {
      setSelectedSubject(matchedSubject);
      setSetupSubject(matchedSubject);
    }
    if (topicParam) {
      setSelectedTopicId(topicParam);
      setSetupTopicId(topicParam);
    }
    if (filterParam) {
      setStatusFilter(filterParam);
      setSetupMode(filterParam === 'forgotten' ? 'forgotten' : 'due');
    }

    if (modeParam === 'review') {
      startReviewSession({
        subject: matchedSubject || 'all',
        topicId: topicParam || 'all',
        mode: filterParam === 'forgotten' ? 'forgotten' : 'due'
      });
    } else if (matchedSubject || topicParam || filterParam) {
      setActiveTab('browse');
    }
  }, [searchParams, startReviewSession, subjects]);

  const localStats = useMemo(() => {
    const streak = getStreakData();
    return computeRevisionDashboardStats({
      cards: flashcardsData,
      progressMap: schedulesMap,
      reviewLogs: localLogs,
      currentStreak: streak.currentStreak || 0
    });
  }, [flashcardsData, localLogs, schedulesMap]);

  // Keep user's local/merged schedule stats accurate while adopting cloud streak if higher
  const dashboardStats = useMemo(() => {
    if (!serverStats) return localStats;
    return {
      ...localStats,
      currentStreak: Math.max(localStats.currentStreak || 0, serverStats.currentStreak || 0)
    };
  }, [localStats, serverStats]);

  const setupQueuePreview = useMemo(() => {
    return buildReviewQueue({
      cards: flashcardsData,
      progressMap: schedulesMap,
      subject: setupSubject,
      topicId: setupTopicId,
      mode: setupMode,
      maxNew: setupMode === 'all' ? 50 : 15,
      shuffle: false,
      matchesSubjectFn: matchesSubject
    }).length;
  }, [flashcardsData, schedulesMap, setupMode, setupSubject, setupTopicId]);

  const filteredBrowseCards = useMemo(() => {
    const result = flashcardsData.filter((card) => {
      if (selectedSubject !== 'all' && !matchesSubject(card.subject, selectedSubject)) {
        return false;
      }
      if (selectedTopicId !== 'all' && card.relatedTopicId !== selectedTopicId) {
        return false;
      }
      if (
        selectedDifficulty !== 'all' &&
        String(card.difficulty || 'medium').toLowerCase() !== selectedDifficulty
      ) {
        return false;
      }
      if (statusFilter !== 'all') {
        const sched = schedulesMap[card.id] || null;
        const bucket = classifyCardSchedule(sched);
        if (statusFilter === 'due' && bucket !== 'due_today' && bucket !== 'overdue') {
          return false;
        }
        if (statusFilter === 'overdue' && bucket !== 'overdue') {
          return false;
        }
        if (statusFilter === 'new' && bucket !== 'new') {
          return false;
        }
        if (statusFilter === 'forgotten' && !isFrequentlyForgotten(sched)) {
          return false;
        }
        if (statusFilter === 'mastered' && sched?.status !== 'mastered') {
          return false;
        }
      }
      return true;
    });

    if (shuffleSeed > 0) {
      const copy = [...result];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = (i * 9301 + shuffleSeed * 49297) % (i + 1);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }
    return result;
  }, [
    flashcardsData,
    schedulesMap,
    selectedDifficulty,
    selectedSubject,
    selectedTopicId,
    shuffleSeed,
    statusFilter
  ]);

  useEffect(() => {
    setFocusIndex(0);
    setVisibleGridCount(GRID_PAGE_SIZE);
  }, [selectedSubject, selectedTopicId, selectedDifficulty, statusFilter, shuffleSeed]);

  // Keyboard navigation in Browse Focus Mode
  useEffect(() => {
    if (activeTab !== 'browse' || browseLayout !== 'focus' || filteredBrowseCards.length <= 1) {
      return undefined;
    }
    const handleKey = (e) => {
      if (e.target && e.target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowLeft') {
        setFocusIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        setFocusIndex((prev) => Math.min(filteredBrowseCards.length - 1, prev + 1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeTab, browseLayout, filteredBrowseCards.length]);

  const handleBrowseRate = useCallback(
    async (rating, card) => {
      if (!card) return;
      const clientEventId = generateFlashcardEventId();
      const reviewedAt = new Date().toISOString();
      let serverReview = null;
      let synced = false;

      if (isAuthenticated) {
        try {
          const res = await flashcardApi.submitReview({
            flashcardId: card.id,
            rating,
            clientEventId
          });
          if (res?.review) {
            serverReview = res.review;
            synced = true;
          }
        } catch {
          // Local queue handles retry cleanly
        }
      }

      recordLocalFlashcardReview(card, rating, {
        queueForCloud: isAuthenticated && !synced,
        serverReview,
        clientEventId,
        reviewedAt
      });

      refreshLocalSnapshot();
      setBrowseFeedback(`Recorded "${rating}" rating for "${card.question.slice(0, 48)}${card.question.length > 48 ? '…' : ''}".`);
      if (synced) {
        hydrateFromCloud();
      }
    },
    [hydrateFromCloud, isAuthenticated, refreshLocalSnapshot]
  );

  const combinedHistoryLogs = useMemo(() => {
    const merged = new Map();
    for (const row of cloudHistory) {
      const key = row.clientEventId || row._id;
      if (key) merged.set(key, { ...row, syncStatus: 'verified' });
    }
    for (const row of localLogs) {
      const key = row.id || row.clientEventId;
      if (key && !merged.has(key)) {
        merged.set(key, row);
      }
    }
    return Array.from(merged.values()).sort(
      (a, b) => new Date(b.reviewedAt || b.createdAt) - new Date(a.reviewedAt || a.createdAt)
    );
  }, [cloudHistory, localLogs]);

  const pendingOfflineCount = getPendingFlashcardReviews().length;
  const activeFocusCard = filteredBrowseCards[focusIndex] || null;
  const visibleGridCards = filteredBrowseCards.slice(0, visibleGridCount);

  const handleResetBrowseFilters = () => {
    setSelectedSubject('all');
    setSelectedTopicId('all');
    setSelectedDifficulty('all');
    setStatusFilter('all');
    setShuffleSeed(0);
    setBrowseFeedback('');
  };

  return (
    <div className="fc-page">
      <header className="page-header">
        <div className="page-header-meta">
          <h1 className="page-title">Flashcards & Spaced Repetition</h1>
          <p className="page-subtitle">
            Build long-term technical recall with SM-2 intervals across {flashcardsData.length} curated flashcards and {subjects.length} subjects.
          </p>
        </div>

        <div className="fc-header-actions">
          <span
            className={`fc-sync-badge ${isAuthenticated ? 'fc-sync-badge--online' : 'fc-sync-badge--offline'}`}
          >
            {isAuthenticated ? <Cloud size={14} aria-hidden="true" /> : <HardDrive size={14} aria-hidden="true" />}
            {isAuthenticated ? 'Cloud Sync Active' : 'Local Mode'}
          </span>

          <Link to="/revision" className="btn-secondary">
            <Compass size={16} /> Revision Hub
          </Link>

          <button
            type="button"
            className="btn-primary"
            onClick={() => startReviewSession({ subject: 'all', mode: 'due' })}
          >
            <Play size={16} /> Start Today&apos;s Review ({dashboardStats.dueNowTotal})
          </button>
        </div>
      </header>

      {cloudError && (
        <div className="status-banner status-banner--warning" role="status">
          <span>{cloudError}</span>
        </div>
      )}

      {activeTab !== 'session' && (
        <div className="tab-strip" role="tablist" aria-label="Flashcard workspace sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'dashboard'}
            className={`tab-btn${activeTab === 'dashboard' ? ' active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard size={15} /> Revision Dashboard
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'browse'}
            className={`tab-btn${activeTab === 'browse' ? ' active' : ''}`}
            onClick={() => setActiveTab('browse')}
          >
            <Layers size={15} /> Browse Decks ({flashcardsData.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            className={`tab-btn${activeTab === 'history' ? ' active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            <History size={15} /> Review History ({combinedHistoryLogs.length})
          </button>
        </div>
      )}

      {loadingCards && flashcardsData.length === 0 && (
        <div className="surface-card" aria-busy="true" aria-label="Loading published flashcards">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div className="route-loader-bar" style={{ width: '40%', height: '22px' }} />
            <div className="route-loader-card" style={{ height: '180px' }} />
          </div>
        </div>
      )}

      {cardsError && flashcardsData.length === 0 && (
        <EmptyState
          type="content"
          title="Unable to load published flashcards"
          description={cardsError}
          actionText="Retry"
          onAction={reloadCards}
        />
      )}

      {activeTab === 'session' && activeSession && (
        <FlashcardReviewSession
          initialSession={activeSession}
          cardsById={cardsById}
          schedulesMap={schedulesMap}
          isAuthenticated={isAuthenticated}
          onReviewRecorded={() => {
            refreshLocalSnapshot();
            if (isAuthenticated) {
              hydrateFromCloud();
            }
          }}
          onExit={(nextTab = 'dashboard', opts = {}) => {
            if (!opts.paused) {
              clearActiveFlashcardSession();
              setActiveSession(null);
            }
            refreshLocalSnapshot();
            if (opts.filter) {
              setStatusFilter(opts.filter);
            }
            if (searchParams.get('mode') === 'review') {
              setSearchParams({});
            }
            setActiveTab(nextTab);
          }}
        />
      )}

      {activeTab === 'dashboard' && (
        <>
          <FlashcardStatsGrid
            stats={dashboardStats}
            loadingCloud={loadingCloud}
            pausedBannerSession={pausedBannerSession}
            pendingOfflineCount={pendingOfflineCount}
            syncingOffline={syncingOffline}
            isAuthenticated={isAuthenticated}
            onSyncPending={syncPendingOffline}
            onResumeSession={(sess) => {
              setActiveSession(sess);
              setActiveTab('session');
            }}
            onDiscardSession={() => {
              clearActiveFlashcardSession();
              setPausedBannerSession(null);
            }}
          />

          <FlashcardSessionSetup
            subjects={subjects}
            topicsForSubject={setupTopics}
            setupSubject={setupSubject}
            setupTopicId={setupTopicId}
            setupMode={setupMode}
            setupShuffle={setupShuffle}
            previewCount={setupQueuePreview}
            onSubjectChange={(subj) => {
              setSetupSubject(subj);
              setSetupTopicId('all');
            }}
            onTopicChange={setSetupTopicId}
            onModeChange={setSetupMode}
            onShuffleChange={setSetupShuffle}
            onStartSession={startReviewSession}
          />

          <section aria-labelledby="fc-subject-perf-heading">
            <div className="fc-section-header" style={{ marginBottom: 'var(--space-4)' }}>
              <div>
                <h2 id="fc-subject-perf-heading" className="fc-section-title">
                  Subject-Wise Revision Performance
                </h2>
                <p className="fc-section-subtitle">
                  Track mastered cards, overdue items, and average SM-2 ease across all {dashboardStats.subjectBreakdown.length} active decks.
                </p>
              </div>
            </div>

            <div className="fc-subject-grid">
              {dashboardStats.subjectBreakdown.map((item) => (
                <article key={item.subject} className="surface-card fc-subject-card">
                  <div>
                    <div className="fc-subject-top">
                      <div>
                        <h3 className="fc-subject-name">{item.subject}</h3>
                        <p className="fc-subject-sub">
                          {item.totalCards} cards · Avg Ease {Number(item.avgEaseFactor || 2.5).toFixed(2)}
                        </p>
                      </div>
                      <span className="fc-pill fc-pill--success">
                        {item.masteredCards}/{item.totalCards}
                      </span>
                    </div>

                    <div className="fc-subject-badges" style={{ margin: 'var(--space-3) 0' }}>
                      {item.overdue > 0 && (
                        <span className="fc-pill fc-pill--danger">{item.overdue} overdue</span>
                      )}
                      {item.dueToday > 0 && (
                        <span className="fc-pill fc-pill--info">{item.dueToday} due today</span>
                      )}
                      {item.newCards > 0 && (
                        <span className="fc-pill">{item.newCards} new</span>
                      )}
                    </div>

                    <ProgressBar
                      progress={item.masteryPercent}
                      height={7}
                      showLabel
                      ariaLabel={`${item.subject} flashcard mastery`}
                    />
                  </div>

                  <div className="fc-subject-actions">
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => {
                        setSelectedSubject(item.subject);
                        setSelectedTopicId('all');
                        setActiveTab('browse');
                      }}
                    >
                      Browse Deck
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() =>
                        startReviewSession({
                          subject: item.subject,
                          mode: item.dueTotal > 0 || item.newCards > 0 ? 'due' : 'all'
                        })
                      }
                    >
                      <Play size={14} /> Review
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      )}

      {activeTab === 'browse' && (
        <>
          <section className="surface-card fc-toolbar" aria-label="Browse flashcard filters">
            <div className="fc-filter-grid">
              <div className="form-field">
                <label htmlFor="fc-browse-subject">Subject</label>
                <select
                  id="fc-browse-subject"
                  className="form-select"
                  value={selectedSubject}
                  onChange={(e) => {
                    setSelectedSubject(e.target.value);
                    setSelectedTopicId('all');
                  }}
                >
                  <option value="all">All Subjects ({subjects.length})</option>
                  {subjects.map((subject) => (
                    <option key={subject} value={subject}>
                      {subject}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="fc-browse-topic">Topic</label>
                <select
                  id="fc-browse-topic"
                  className="form-select"
                  value={selectedTopicId}
                  onChange={(e) => setSelectedTopicId(e.target.value)}
                  disabled={browseTopics.length === 0}
                >
                  <option value="all">All Topics ({browseTopics.length})</option>
                  {browseTopics.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="fc-browse-difficulty">Difficulty</label>
                <select
                  id="fc-browse-difficulty"
                  className="form-select"
                  value={selectedDifficulty}
                  onChange={(e) => setSelectedDifficulty(e.target.value)}
                >
                  <option value="all">All Difficulties</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="fc-browse-status">Schedule Status</label>
                <select
                  id="fc-browse-status"
                  className="form-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Statuses</option>
                  <option value="due">Due & Overdue</option>
                  <option value="overdue">Overdue Only</option>
                  <option value="new">New Cards</option>
                  <option value="forgotten">Frequently Forgotten</option>
                  <option value="mastered">Mastered</option>
                </select>
              </div>
            </div>

            <div className="fc-toolbar-bottom">
              <div className="fc-toolbar-meta">
                <span>
                  Showing <strong>{filteredBrowseCards.length}</strong> of {flashcardsData.length} cards
                </span>
                {browseFeedback && (
                  <span className="fc-pill fc-pill--success">{browseFeedback}</span>
                )}
              </div>

              <div className="fc-browse-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShuffleSeed((s) => s + 1)}
                  disabled={filteredBrowseCards.length <= 1}
                >
                  <Shuffle size={15} /> Shuffle
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={handleResetBrowseFilters}
                >
                  <RotateCcw size={15} /> Reset
                </button>

                <div className="tab-strip" role="group" aria-label="Browse card layout">
                  <button
                    type="button"
                    className={`tab-btn${browseLayout === 'focus' ? ' active' : ''}`}
                    aria-pressed={browseLayout === 'focus'}
                    onClick={() => setBrowseLayout('focus')}
                  >
                    <Square size={14} /> Focus
                  </button>
                  <button
                    type="button"
                    className={`tab-btn${browseLayout === 'grid' ? ' active' : ''}`}
                    aria-pressed={browseLayout === 'grid'}
                    onClick={() => setBrowseLayout('grid')}
                  >
                    <LayoutGrid size={14} /> Grid
                  </button>
                </div>
              </div>
            </div>
          </section>

          {filteredBrowseCards.length === 0 ? (
            <EmptyState
              type="content"
              title="No matching flashcards found"
              description="Try clearing your subject, difficulty, or schedule status filters to view available cards."
              actionText="Reset Filters"
              onAction={handleResetBrowseFilters}
            />
          ) : browseLayout === 'focus' && activeFocusCard ? (
            <div className="fc-focus-wrap">
              <Flashcard
                card={activeFocusCard}
                schedule={schedulesMap[activeFocusCard.id] || null}
                onRate={handleBrowseRate}
              />

              <div className="fc-focus-nav">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={focusIndex === 0}
                  onClick={() => setFocusIndex((i) => Math.max(0, i - 1))}
                >
                  <ArrowLeft size={16} /> Previous
                </button>

                <div className="fc-focus-counter">
                  <strong>
                    Card {focusIndex + 1} of {filteredBrowseCards.length}
                  </strong>
                  <span>Use Left / Right arrows to browse</span>
                </div>

                <button
                  type="button"
                  className="btn-secondary"
                  disabled={focusIndex >= filteredBrowseCards.length - 1}
                  onClick={() => setFocusIndex((i) => Math.min(filteredBrowseCards.length - 1, i + 1))}
                >
                  Next <ArrowRight size={16} />
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="fc-grid-cards">
                {visibleGridCards.map((card) => (
                  <Flashcard
                    key={card.id}
                    card={card}
                    schedule={schedulesMap[card.id] || null}
                    onRate={handleBrowseRate}
                    compact
                  />
                ))}
              </div>
              {visibleGridCount < filteredBrowseCards.length && (
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setVisibleGridCount((c) => c + GRID_PAGE_SIZE)}
                  >
                    Load More Cards ({filteredBrowseCards.length - visibleGridCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {activeTab === 'history' && (
        <FlashcardHistoryPanel
          logs={combinedHistoryLogs}
          cardsById={cardsById}
          loading={loadingCloud}
          isAuthenticated={isAuthenticated}
          onStartReview={() => startReviewSession({ subject: 'all', mode: 'due' })}
        />
      )}
    </div>
  );
}
