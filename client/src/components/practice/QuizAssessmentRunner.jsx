import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ShieldCheck,
  WifiOff,
  RotateCcw,
  SlidersHorizontal,
  BookOpen,
  ArrowRight,
  Award,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { mcqsData } from '../../data/mcqs';
import { CURRICULUM_SUBJECTS, matchesSubject, getTopicById } from '../../contentRegistry';
import { quizApi } from '../../services/api';
import {
  recordAssessmentLocalProgress,
  getActiveAssessmentSession,
  saveActiveAssessmentSession,
  clearActiveAssessmentSession,
  enqueuePendingQuizSubmission,
  removePendingQuizSubmission
} from '../../utils/storage';
import {
  buildAssessmentSession,
  buildAssessmentResults,
  prepareQuestionOptions,
  formatTimer,
  generateSubmissionId,
  computeRemainingSeconds,
  computeElapsedSeconds
} from '../../utils/quizEngine';
import DifficultyBadge from '../common/DifficultyBadge';
import ProgressBar from '../common/ProgressBar';
import ConfirmModal from '../common/ConfirmModal';

const QUESTION_COUNTS = [5, 10, 15, 20];
const TIMER_MODES = [
  { value: 0, label: 'Untimed (Self-Paced)' },
  { value: 30, label: '30 seconds / question' },
  { value: 60, label: '60 seconds / question' }
];

export default function QuizAssessmentRunner({
  initialSubject = 'all',
  presetSession = null,
  onAssessmentComplete,
  onExit
}) {
  // Phase: 'config' | 'active' | 'results'
  const [phase, setPhase] = useState('config');

  // Configuration state
  const [subjectSlug, setSubjectSlug] = useState(initialSubject || 'all');
  const [difficulty, setDifficulty] = useState('all');
  const [questionCount, setQuestionCount] = useState(10);
  const [randomizeQuestions, setRandomizeQuestions] = useState(true);
  const [randomizeOptions, setRandomizeOptions] = useState(true);
  const [secondsPerQuestion, setSecondsPerQuestion] = useState(30);

  // Active assessment state
  const [session, setSession] = useState(null);
  const [submissionId, setSubmissionId] = useState(null);
  const [startedAt, setStartedAt] = useState(null);
  const [expiresAt, setExpiresAt] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selections, setSelections] = useState({});
  const [flaggedIds, setFlaggedIds] = useState(() => new Set());
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Results state
  const [results, setResults] = useState(null);
  const [submitNotice, setSubmitNotice] = useState('');
  const [pendingSyncPayload, setPendingSyncPayload] = useState(null);
  const [isSyncingOffline, setIsSyncingOffline] = useState(false);

  // Ref guards to strictly prevent duplicate submissions (double click or timer+click race)
  const submittingRef = useRef(false);
  const elapsedRef = useRef(0);
  const selectionsRef = useRef({});
  const sessionRef = useRef(null);
  const submissionIdRef = useRef(null);
  const startedAtRef = useRef(null);

  useEffect(() => {
    setSubjectSlug(initialSubject || 'all');
  }, [initialSubject]);

  useEffect(() => {
    selectionsRef.current = selections;
  }, [selections]);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    submissionIdRef.current = submissionId;
  }, [submissionId]);

  useEffect(() => {
    startedAtRef.current = startedAt;
  }, [startedAt]);

  useEffect(() => {
    elapsedRef.current = elapsedSeconds;
  }, [elapsedSeconds]);

  // Launch directly when caller provides a tracked presetSession (e.g. Diagnostic Assessment)
  useEffect(() => {
    if (!presetSession || !Array.isArray(presetSession.questionIds) || presetSession.questionIds.length === 0) {
      return;
    }
    const idSet = new Set(presetSession.questionIds);
    const byId = new Map(mcqsData.map((q) => [q.id, q]));
    const resolved = presetSession.questionIds
      .map((id) => byId.get(id))
      .filter((q) => q && idSet.has(q.id))
      .map((q) => prepareQuestionOptions(q, true));

    if (resolved.length === 0) return;

    const nextSubmissionId = presetSession.submissionId || generateSubmissionId();
    const nowIso = presetSession.startedAt || new Date().toISOString();
    const enrichedSession = {
      questions: resolved,
      totalQuestions: resolved.length,
      timeLimitSeconds: 0,
      secondsPerQuestion: 0,
      submissionId: nextSubmissionId,
      startedAt: nowIso,
      subjectLabel: presetSession.subject || 'Diagnostic Assessment',
      difficulty: presetSession.difficultyFilter || 'all'
    };

    submittingRef.current = false;
    setIsSubmitting(false);
    setSession(enrichedSession);
    sessionRef.current = enrichedSession;
    setSubmissionId(nextSubmissionId);
    submissionIdRef.current = nextSubmissionId;
    setStartedAt(nowIso);
    startedAtRef.current = nowIso;
    setExpiresAt(null);
    setCurrentIdx(0);
    setSelections({});
    selectionsRef.current = {};
    setFlaggedIds(new Set());
    setElapsedSeconds(0);
    elapsedRef.current = 0;
    setRemainingSeconds(0);
    setResults(null);
    setPendingSyncPayload(null);
    setSubmitNotice('');
    setPhase('active');
  }, [presetSession]);

  // Restore active assessment state across browser refreshes
  useEffect(() => {
    const saved = getActiveAssessmentSession();
    if (!saved || !saved.session?.questions?.length) return;
    if ((saved.initialSubject || 'all') !== (initialSubject || 'all')) return;

    const restoredSession = saved.session;
    const restoredSelections = saved.selections || {};
    const restoredFlags = Array.isArray(saved.flaggedIds) ? saved.flaggedIds : [];
    const restoredStartedAt = saved.startedAt || restoredSession.startedAt || new Date().toISOString();
    const restoredExpiresAt = saved.expiresAt || null;
    const restoredSubId = saved.submissionId || restoredSession.submissionId || generateSubmissionId();

    submittingRef.current = false;
    setIsSubmitting(false);
    if (saved.subjectSlug) setSubjectSlug(saved.subjectSlug);
    if (saved.difficulty) setDifficulty(saved.difficulty);

    setSession(restoredSession);
    sessionRef.current = restoredSession;
    setSubmissionId(restoredSubId);
    submissionIdRef.current = restoredSubId;
    setStartedAt(restoredStartedAt);
    startedAtRef.current = restoredStartedAt;
    setExpiresAt(restoredExpiresAt);
    setSelections(restoredSelections);
    selectionsRef.current = restoredSelections;
    setFlaggedIds(new Set(restoredFlags));
    setCurrentIdx(
      Math.min(
        Math.max(0, Number(saved.currentIdx) || 0),
        restoredSession.questions.length - 1
      )
    );

    const restoredElapsed = computeElapsedSeconds(restoredStartedAt);
    setElapsedSeconds(restoredElapsed);
    elapsedRef.current = restoredElapsed;

    if (restoredSession.timeLimitSeconds > 0 && restoredExpiresAt) {
      setRemainingSeconds(computeRemainingSeconds(restoredExpiresAt));
    } else {
      setRemainingSeconds(restoredSession.timeLimitSeconds || 0);
    }

    setResults(null);
    setPendingSyncPayload(null);
    setSubmitNotice('');
    setPhase('active');
  }, [initialSubject]);

  // Persist active assessment progress into sessionStorage
  useEffect(() => {
    if (phase !== 'active' || !session || !submissionId || !startedAt) return;
    saveActiveAssessmentSession({
      initialSubject: initialSubject || 'all',
      subjectSlug,
      difficulty,
      submissionId,
      startedAt,
      expiresAt,
      currentIdx,
      selections,
      flaggedIds: Array.from(flaggedIds),
      session
    });
  }, [
    phase,
    session,
    submissionId,
    startedAt,
    expiresAt,
    currentIdx,
    selections,
    flaggedIds,
    initialSubject,
    subjectSlug,
    difficulty
  ]);

  // Available matching question count for live configuration feedback
  const availableCount = useMemo(() => {
    return mcqsData.filter((q) => {
      if (subjectSlug !== 'all' && !matchesSubject(q.subject, subjectSlug)) return false;
      if (difficulty !== 'all' && q.difficulty !== difficulty) return false;
      return true;
    }).length;
  }, [subjectSlug, difficulty]);

  const selectedSubjectLabel = useMemo(() => {
    if (subjectSlug === 'all') return 'All Subjects';
    const found = CURRICULUM_SUBJECTS.find(
      (s) => s.slug === subjectSlug || matchesSubject(s.slug, subjectSlug)
    );
    return found ? found.shortTitle : subjectSlug;
  }, [subjectSlug]);

  const submitAssessment = useCallback(async (timedOut = false) => {
    if (submittingRef.current) return;
    const activeSession = sessionRef.current;
    if (!activeSession || activeSession.questions.length === 0) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    setConfirmOpen(false);
    clearActiveAssessmentSession();

    const currentSelections = selectionsRef.current;
    const activeSubmissionId =
      submissionIdRef.current || activeSession.submissionId || generateSubmissionId();
    const activeStartedAt =
      startedAtRef.current || activeSession.startedAt || new Date().toISOString();

    const rawElapsed = computeElapsedSeconds(activeStartedAt);
    const durationTaken =
      activeSession.timeLimitSeconds > 0
        ? Math.min(rawElapsed, activeSession.timeLimitSeconds)
        : rawElapsed;

    const answersPayload = activeSession.questions
      .filter((q) => currentSelections[q.id] !== undefined && currentSelections[q.id] !== null)
      .map((q) => ({
        questionId: q.id,
        selectedOption: Number(currentSelections[q.id])
      }));

    const isTimed = activeSession.timeLimitSeconds > 0;
    const mode = isTimed ? 'timed' : 'assessment';
    const effectiveTimedOut = Boolean(timedOut && isTimed);
    const sessionSubject = activeSession.subjectLabel || selectedSubjectLabel;
    const sessionDifficulty = activeSession.difficulty || difficulty;
    const quizId = `assess_${subjectSlug}_${sessionDifficulty}_${activeSubmissionId}`;

    const attemptPayload = {
      submissionId: activeSubmissionId,
      quizId,
      subject: sessionSubject,
      mode,
      difficultyFilter: sessionDifficulty,
      timeLimitSeconds: activeSession.timeLimitSeconds,
      startedAt: activeStartedAt,
      timedOut: effectiveTimedOut,
      questionIds: activeSession.questions.map((q) => q.id),
      totalQuestions: activeSession.totalQuestions,
      durationSeconds: durationTaken,
      answers: answersPayload
    };

    let serverAttempt = null;
    let offlineMessage = '';
    let queuedPayload = null;

    try {
      const res = await quizApi.saveAttempt(attemptPayload);

      if (res?.success && res.attempt) {
        serverAttempt = res.attempt;
        removePendingQuizSubmission(activeSubmissionId);
      }
    } catch (err) {
      enqueuePendingQuizSubmission(attemptPayload);
      queuedPayload = attemptPayload;
      offlineMessage =
        err?.status === 401
          ? 'Session expired or not signed in. Results graded locally and saved for sync when signed in.'
          : 'Backend unreachable (offline mode). Results graded locally and queued for sync.';
    }

    const computedResults = buildAssessmentResults({
      sessionQuestions: activeSession.questions,
      selections: currentSelections,
      durationSeconds: durationTaken,
      timedOut: effectiveTimedOut,
      serverAttempt
    });

    // Preserve localStorage MCQ progress compatibility
    recordAssessmentLocalProgress(computedResults.reviewItems);

    setPendingSyncPayload(queuedPayload);
    setResults(computedResults);
    setSubmitNotice(offlineMessage);
    setPhase('results');
    setIsSubmitting(false);

    if (onAssessmentComplete) {
      onAssessmentComplete(computedResults);
    }
  }, [difficulty, onAssessmentComplete, selectedSubjectLabel, subjectSlug]);

  const handleRetryOfflineSync = async () => {
    if (!pendingSyncPayload || isSyncingOffline) return;
    try {
      setIsSyncingOffline(true);
      const res = await quizApi.saveAttempt(pendingSyncPayload);
      if (res?.success && res.attempt && sessionRef.current) {
        removePendingQuizSubmission(pendingSyncPayload.submissionId);
        const syncedResults = buildAssessmentResults({
          sessionQuestions: sessionRef.current.questions,
          selections: selectionsRef.current,
          durationSeconds: pendingSyncPayload.durationSeconds,
          timedOut: pendingSyncPayload.timedOut,
          serverAttempt: res.attempt
        });
        setResults(syncedResults);
        setPendingSyncPayload(null);
        setSubmitNotice('');
        if (onAssessmentComplete) {
          onAssessmentComplete(syncedResults);
        }
      }
    } catch (err) {
      setSubmitNotice(
        err?.status === 401
          ? 'Still not signed in. Sign in with Google, then click Sync Pending Result.'
          : 'Still unable to reach backend. Result remains safely queued in local storage.'
      );
    } finally {
      setIsSyncingOffline(false);
    }
  };

  // Timestamp-driven countdown & elapsed timer during active assessment
  useEffect(() => {
    if (phase !== 'active' || !session || !startedAt) return undefined;

    const syncClock = () => {
      const nextElapsed = computeElapsedSeconds(startedAt);
      setElapsedSeconds(nextElapsed);
      elapsedRef.current = nextElapsed;

      if (session.timeLimitSeconds > 0 && expiresAt) {
        const rem = computeRemainingSeconds(expiresAt);
        setRemainingSeconds(rem);
        if (rem <= 0) {
          submitAssessment(true);
          return true;
        }
      }
      return false;
    };

    if (syncClock()) return undefined;

    const timer = setInterval(() => {
      if (syncClock()) {
        clearInterval(timer);
      }
    }, 500);

    return () => clearInterval(timer);
  }, [phase, session, startedAt, expiresAt, submitAssessment]);

  const handleStartAssessment = (e) => {
    if (e) e.preventDefault();
    if (availableCount === 0) return;

    const built = buildAssessmentSession({
      questions: mcqsData,
      subjectSlug,
      difficulty,
      count: questionCount,
      randomizeQuestions,
      randomizeOptions,
      secondsPerQuestion,
      matchesSubjectFn: matchesSubject
    });

    if (built.questions.length === 0) return;

    const nextSubmissionId = generateSubmissionId();
    const nowIso = new Date().toISOString();
    const nextExpiresAt =
      built.timeLimitSeconds > 0 ? Date.now() + built.timeLimitSeconds * 1000 : null;

    const enrichedSession = {
      ...built,
      submissionId: nextSubmissionId,
      startedAt: nowIso,
      subjectLabel: selectedSubjectLabel,
      difficulty
    };

    submittingRef.current = false;
    setIsSubmitting(false);
    setSession(enrichedSession);
    sessionRef.current = enrichedSession;
    setSubmissionId(nextSubmissionId);
    submissionIdRef.current = nextSubmissionId;
    setStartedAt(nowIso);
    startedAtRef.current = nowIso;
    setExpiresAt(nextExpiresAt);
    setCurrentIdx(0);
    setSelections({});
    selectionsRef.current = {};
    setFlaggedIds(new Set());
    setElapsedSeconds(0);
    elapsedRef.current = 0;
    setRemainingSeconds(built.timeLimitSeconds);
    setResults(null);
    setPendingSyncPayload(null);
    setSubmitNotice('');
    setPhase('active');

    saveActiveAssessmentSession({
      initialSubject: initialSubject || 'all',
      subjectSlug,
      difficulty,
      submissionId: nextSubmissionId,
      startedAt: nowIso,
      expiresAt: nextExpiresAt,
      currentIdx: 0,
      selections: {},
      flaggedIds: [],
      session: enrichedSession
    });

    // Register server-side session for idempotency & elapsed timer enforcement (non-blocking if offline)
    quizApi
      .startSession({
        submissionId: nextSubmissionId,
        subject: selectedSubjectLabel,
        mode: built.timeLimitSeconds > 0 ? 'timed' : 'assessment',
        difficultyFilter: difficulty,
        timeLimitSeconds: built.timeLimitSeconds,
        questionIds: built.questions.map((q) => q.id)
      })
      .catch(() => {
        // Offline or unauthenticated sessions degrade gracefully and sync via /attempts
      });
  };

  const handleSelectOption = (questionId, originalIndex) => {
    if (submittingRef.current || isSubmitting) return;
    setSelections((prev) => ({
      ...prev,
      [questionId]: originalIndex
    }));
  };

  const handleToggleFlag = (questionId) => {
    setFlaggedIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  };

  const resetToConfig = () => {
    clearActiveAssessmentSession();
    submittingRef.current = false;
    setIsSubmitting(false);
    setSession(null);
    sessionRef.current = null;
    setSubmissionId(null);
    submissionIdRef.current = null;
    setStartedAt(null);
    startedAtRef.current = null;
    setExpiresAt(null);
    setPendingSyncPayload(null);
    setResults(null);
    setSubmitNotice('');
    setPhase('config');
  };

  // ==================== PHASE 1: CONFIGURATION ====================
  if (phase === 'config') {
    return (
      <div className="glass-panel" style={{ padding: '2rem', maxWidth: '780px', margin: '0 auto', width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent-primary-light)',
              color: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <SlidersHorizontal size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0 }}>Configure MCQ Assessment</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
                Customize topic scope, difficulty, randomization, and timer settings
              </p>
            </div>
          </div>

          {onExit && (
            <button
              onClick={onExit}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-secondary)',
                fontSize: '0.825rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Back to Browse
            </button>
          )}
        </div>

        <form onSubmit={handleStartAssessment} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            {/* Subject */}
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Subject Domain
              </label>
              <select
                value={subjectSlug}
                onChange={(e) => setSubjectSlug(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.875rem'
                }}
              >
                <option value="all">All Subjects ({mcqsData.length} MCQs)</option>
                {CURRICULUM_SUBJECTS.map((subj) => {
                  const count = mcqsData.filter((m) => matchesSubject(m.subject, subj.slug)).length;
                  return (
                    <option key={subj.slug} value={subj.slug}>
                      {subj.shortTitle} ({count} MCQs)
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Difficulty */}
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Difficulty Level
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.875rem'
                }}
              >
                <option value="all">All Difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            {/* Timer */}
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Timer Mode
              </label>
              <select
                value={secondsPerQuestion}
                onChange={(e) => setSecondsPerQuestion(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.875rem'
                }}
              >
                {TIMER_MODES.map((tm) => (
                  <option key={tm.value} value={tm.value}>
                    {tm.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Question Count Pills */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
              Number of Questions ({availableCount} matching available)
            </label>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              {QUESTION_COUNTS.map((cnt) => {
                const isSelected = questionCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    style={{
                      padding: '0.5rem 1.1rem',
                      borderRadius: 'var(--radius-md)',
                      background: isSelected ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                      color: isSelected ? '#ffffff' : 'var(--text-primary)',
                      border: `1px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                      fontWeight: 700,
                      fontSize: '0.875rem',
                      cursor: 'pointer'
                    }}
                  >
                    {cnt} Questions
                  </button>
                );
              })}
            </div>
            {availableCount > 0 && availableCount < questionCount && (
              <p style={{ fontSize: '0.78rem', color: 'var(--accent-warning)', marginTop: '0.4rem', marginBottom: 0 }}>
                This filter currently has {availableCount} questions, so the assessment will include all {availableCount}.
              </p>
            )}
          </div>

          {/* Randomization Toggles */}
          <div style={{
            display: 'flex',
            gap: '1.5rem',
            flexWrap: 'wrap',
            padding: '1rem',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-color)'
          }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={randomizeQuestions}
                onChange={(e) => setRandomizeQuestions(e.target.checked)}
              />
              <span>Randomize Question Order</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={randomizeOptions}
                onChange={(e) => setRandomizeOptions(e.target.checked)}
              />
              <span>Randomize Answer Options</span>
            </label>
          </div>

          {availableCount === 0 && (
            <div style={{
              padding: '0.85rem 1rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: 'var(--accent-danger)',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <AlertCircle size={16} />
              <span>No questions match this subject and difficulty combination. Try choosing &quot;All Difficulties&quot;.</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', paddingTop: '0.5rem' }}>
            <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
              {secondsPerQuestion > 0 && availableCount > 0
                ? `Total Time Limit: ${formatTimer(Math.min(questionCount, availableCount) * secondsPerQuestion)}`
                : 'No time limit'}
            </div>

            <button
              type="submit"
              disabled={availableCount === 0}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.75rem 1.5rem',
                borderRadius: 'var(--radius-md)',
                background: availableCount === 0 ? 'var(--bg-tertiary)' : 'var(--accent-primary)',
                color: availableCount === 0 ? 'var(--text-muted)' : '#ffffff',
                border: 'none',
                fontWeight: 700,
                fontSize: '0.95rem',
                cursor: availableCount === 0 ? 'not-allowed' : 'pointer'
              }}
            >
              <Play size={17} fill="currentColor" />
              <span>Start Assessment</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ==================== PHASE 2: ACTIVE ASSESSMENT ====================
  if (phase === 'active' && session) {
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
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Top Status Bar */}
        <div className="glass-panel" style={{ padding: '1rem 1.35rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase' }}>
              {selectedSubjectLabel} • {session.timeLimitSeconds > 0 ? 'Timed Assessment' : 'Assessment Mode'}
            </div>
            <div style={{ fontSize: '1rem', fontWeight: 800 }}>
              Question {currentIdx + 1} of {total}
            </div>
          </div>

          <div style={{ flex: '1 1 200px', maxWidth: '300px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '0.3rem', color: 'var(--text-secondary)' }}>
              <span>Answered: {answeredCount}/{total}</span>
              <span>Flagged: {flaggedCount}</span>
            </div>
            <ProgressBar progress={(answeredCount / total) * 100} height={8} color="var(--accent-primary)" />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.5rem 0.9rem',
              borderRadius: 'var(--radius-md)',
              background: isLowTime ? 'rgba(239, 68, 68, 0.12)' : 'var(--bg-tertiary)',
              border: `1px solid ${isLowTime ? 'rgba(239, 68, 68, 0.4)' : 'var(--border-color)'}`,
              color: isLowTime ? 'var(--accent-danger)' : 'var(--text-primary)',
              fontWeight: 800,
              fontSize: '0.95rem',
              fontFamily: 'var(--font-mono)'
            }}>
              <Clock size={16} />
              <span>
                {session.timeLimitSeconds > 0
                  ? formatTimer(remainingSeconds)
                  : `Elapsed ${formatTimer(elapsedSeconds)}`}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={isSubmitting}
              style={{
                padding: '0.55rem 1.1rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--accent-success)',
                color: '#ffffff',
                border: 'none',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: isSubmitting ? 'not-allowed' : 'pointer'
              }}
            >
              {isSubmitting ? 'Submitting...' : 'Finish & Submit'}
            </button>
          </div>
        </div>

        {/* Main Responsive Layout: Question Card + Navigator */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1.5rem',
          alignItems: 'flex-start'
        }}>
          {/* Active Question Panel */}
          <div className="glass-panel" style={{ padding: '1.75rem', flex: '2 1 460px', minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.15rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  padding: '0.2rem 0.6rem',
                  borderRadius: 'var(--radius-full)',
                  background: 'var(--accent-primary-light)',
                  color: 'var(--accent-primary)'
                }}>
                  {currentQ.subject}
                </span>
                <DifficultyBadge difficulty={currentQ.difficulty} />
              </div>

              <button
                type="button"
                onClick={() => handleToggleFlag(currentQ.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.4rem 0.8rem',
                  borderRadius: 'var(--radius-md)',
                  background: isFlagged ? 'var(--accent-warning-light)' : 'var(--bg-tertiary)',
                  color: isFlagged ? 'var(--accent-warning)' : 'var(--text-secondary)',
                  border: `1px solid ${isFlagged ? 'rgba(245, 158, 11, 0.4)' : 'var(--border-color)'}`,
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <Flag size={14} fill={isFlagged ? 'currentColor' : 'none'} />
                <span>{isFlagged ? 'Flagged for Review' : 'Mark for Review'}</span>
              </button>
            </div>

            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, lineHeight: 1.5, marginBottom: '1.35rem' }}>
              {currentQ.question}
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
              {currentQ.displayOptions.map((opt, displayIdx) => {
                const isSelected = selectedOriginal === opt.originalIndex;
                return (
                  <button
                    key={`${currentQ.id}_${opt.originalIndex}`}
                    type="button"
                    onClick={() => handleSelectOption(currentQ.id, opt.originalIndex)}
                    disabled={isSubmitting}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.85rem',
                      padding: '0.9rem 1.15rem',
                      borderRadius: 'var(--radius-md)',
                      background: isSelected ? 'var(--accent-primary-light)' : 'var(--bg-tertiary)',
                      border: `1px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                      color: 'var(--text-primary)',
                      fontSize: '0.925rem',
                      textAlign: 'left',
                      lineHeight: 1.4,
                      cursor: isSubmitting ? 'not-allowed' : 'pointer'
                    }}
                  >
                    <span style={{
                      width: '26px',
                      height: '26px',
                      borderRadius: 'var(--radius-full)',
                      background: isSelected ? 'var(--accent-primary)' : 'rgba(255, 255, 255, 0.06)',
                      color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      flexShrink: 0
                    }}>
                      {String.fromCharCode(65 + displayIdx)}
                    </span>
                    <span>{opt.text}</span>
                  </button>
                );
              })}
            </div>

            {/* Previous / Next Navigation */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                disabled={currentIdx === 0}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.55rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: currentIdx === 0 ? 'var(--text-muted)' : 'var(--text-primary)',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: currentIdx === 0 ? 'not-allowed' : 'pointer'
                }}
              >
                <ChevronLeft size={16} />
                <span>Previous</span>
              </button>

              {currentIdx < total - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(total - 1, i + 1))}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.55rem 1.15rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--accent-primary)',
                    border: 'none',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
                >
                  <span>Next Question</span>
                  <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  disabled={isSubmitting}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.55rem 1.15rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--accent-success)',
                    border: 'none',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: isSubmitting ? 'not-allowed' : 'pointer'
                  }}
                >
                  <span>Submit Assessment</span>
                </button>
              )}
            </div>
          </div>

          {/* Question Navigator Panel */}
          <div className="glass-panel" style={{ padding: '1.35rem', flex: '1 1 260px', minWidth: 0 }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 800, marginBottom: '0.85rem' }}>
              Question Navigator
            </h4>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
              gap: '0.5rem',
              marginBottom: '1rem'
            }}>
              {session.questions.map((q, idx) => {
                const isCurr = idx === currentIdx;
                const isAns = selections[q.id] !== undefined && selections[q.id] !== null;
                const isFlag = flaggedIds.has(q.id);

                let bg = 'var(--bg-tertiary)';
                let border = 'var(--border-color)';
                let color = 'var(--text-secondary)';

                if (isFlag) {
                  bg = 'var(--accent-warning-light)';
                  border = 'rgba(245, 158, 11, 0.55)';
                  color = 'var(--accent-warning)';
                } else if (isAns) {
                  bg = 'var(--accent-success-light)';
                  border = 'rgba(16, 185, 129, 0.5)';
                  color = 'var(--accent-success)';
                }

                if (isCurr) {
                  border = 'var(--accent-primary)';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    style={{
                      height: '38px',
                      borderRadius: 'var(--radius-sm)',
                      background: bg,
                      border: `2px solid ${border}`,
                      color,
                      fontWeight: 800,
                      fontSize: '0.825rem',
                      cursor: 'pointer',
                      position: 'relative'
                    }}
                    title={`Question ${idx + 1}${isFlag ? ' (Flagged)' : isAns ? ' (Answered)' : ' (Unanswered)'}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.78rem', color: 'var(--text-secondary)', borderTop: '1px solid var(--border-color)', paddingTop: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>🟢 Answered</span>
                <strong>{answeredCount}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>⚪ Unanswered</span>
                <strong>{unansweredCount}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>🟠 Flagged for Review</span>
                <strong>{flaggedCount}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Submission Confirmation Modal */}
        <ConfirmModal
          isOpen={confirmOpen}
          title="Submit Assessment?"
          message={`You have answered ${answeredCount} of ${total} questions (${unansweredCount} unanswered, ${flaggedCount} flagged for review). Ready to grade and submit?`}
          confirmText={isSubmitting ? 'Submitting...' : 'Submit Now'}
          cancelText="Continue Reviewing"
          onConfirm={() => submitAssessment(false)}
          onCancel={() => setConfirmOpen(false)}
        />

        {isSubmitting && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
            <Loader2 size={18} />
            <span>Grading assessment on server...</span>
          </div>
        )}
      </div>
    );
  }

  // ==================== PHASE 3: RESULTS & REVIEW ====================
  if (phase === 'results' && results) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
        {/* Summary Card */}
        <div className="glass-panel" style={{ padding: '2rem', borderTop: `4px solid ${results.scorePercentage >= 70 ? 'var(--accent-success)' : 'var(--accent-warning)'}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem', fontSize: '0.78rem', fontWeight: 700, padding: '0.25rem 0.65rem', borderRadius: 'var(--radius-full)', background: results.isServerVerified ? 'var(--accent-success-light)' : 'var(--accent-warning-light)', color: results.isServerVerified ? 'var(--accent-success)' : 'var(--accent-warning)' }}>
                {results.isServerVerified ? <ShieldCheck size={14} /> : <WifiOff size={14} />}
                <span>
                  {results.isServerVerified
                    ? 'Server-Verified Result'
                    : 'Offline / Unverified Local Preview'}
                </span>
              </div>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>
                {results.timedOut ? 'Time Expired — Assessment Submitted' : 'Assessment Complete'}
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0.25rem 0 0 0' }}>
                {selectedSubjectLabel} • Completed in {formatTimer(results.durationSeconds)}
              </p>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 900, lineHeight: 1, color: results.scorePercentage >= 70 ? 'var(--accent-success)' : 'var(--accent-primary)' }}>
                {results.scorePercentage}%
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                {results.correctCount} / {results.totalQuestions} Correct
              </div>
            </div>
          </div>

          {submitNotice && (
            <div style={{
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              color: 'var(--accent-warning)',
              fontSize: '0.825rem',
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              flexWrap: 'wrap'
            }}>
              <span>{submitNotice}</span>
              {pendingSyncPayload && (
                <button
                  type="button"
                  onClick={handleRetryOfflineSync}
                  disabled={isSyncingOffline}
                  style={{
                    padding: '0.4rem 0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--accent-warning)',
                    color: '#111827',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    cursor: isSyncingOffline ? 'not-allowed' : 'pointer'
                  }}
                >
                  {isSyncingOffline ? 'Syncing...' : 'Sync Pending Result'}
                </button>
              )}
            </div>
          )}

          {/* Metric Strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.85rem', marginBottom: '1.5rem' }}>
            <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--accent-success)', fontWeight: 700 }}>CORRECT</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>{results.correctCount}</div>
            </div>
            <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--accent-danger)', fontWeight: 700 }}>INCORRECT</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>{results.incorrectCount}</div>
            </div>
            <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>UNANSWERED</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>{results.unansweredCount}</div>
            </div>
            <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--accent-secondary)', fontWeight: 700 }}>TIME TAKEN</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>{formatTimer(results.durationSeconds)}</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleStartAssessment}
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
                fontSize: '0.875rem',
                cursor: 'pointer'
              }}
            >
              <RotateCcw size={16} />
              <span>Retake New Set</span>
            </button>

            <button
              type="button"
              onClick={resetToConfig}
              style={{
                padding: '0.65rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-tertiary)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                fontWeight: 600,
                fontSize: '0.875rem',
                cursor: 'pointer'
              }}
            >
              Change Configuration
            </button>

            {onExit && (
              <button
                type="button"
                onClick={onExit}
                style={{
                  padding: '0.65rem 1.25rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-color)',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  cursor: 'pointer'
                }}
              >
                Back to Browse
              </button>
            )}
          </div>
        </div>

        {/* Question-by-Question Review */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
            <Award size={20} color="var(--accent-primary)" />
            <span>Question-by-Question Review</span>
          </h3>

          {results.reviewItems.map((item, idx) => {
            const topic = item.relatedTopicId ? getTopicById(item.relatedTopicId) : null;
            const statusColor = item.isUnanswered
              ? 'var(--text-muted)'
              : item.isCorrect
                ? 'var(--accent-success)'
                : 'var(--accent-danger)';

            return (
              <div
                key={item.questionId}
                className="glass-panel"
                style={{
                  padding: '1.5rem',
                  borderLeft: `4px solid ${statusColor}`
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Q{idx + 1}</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '0.15rem 0.55rem', borderRadius: 'var(--radius-full)', background: 'var(--accent-primary-light)', color: 'var(--accent-primary)' }}>
                      {item.subject}
                    </span>
                    <DifficultyBadge difficulty={item.difficulty} />
                  </div>

                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.825rem', fontWeight: 700, color: statusColor }}>
                    {item.isUnanswered ? <HelpCircle size={16} /> : item.isCorrect ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                    <span>{item.isUnanswered ? 'Unanswered' : item.isCorrect ? 'Correct' : 'Incorrect'}</span>
                  </span>
                </div>

                <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.85rem', lineHeight: 1.45 }}>
                  {item.question}
                </h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginBottom: '1rem', fontSize: '0.875rem' }}>
                  {!item.isUnanswered && (
                    <div style={{ color: item.isCorrect ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
                      <strong>Your Answer: </strong>{item.selectedText}
                    </div>
                  )}
                  <div style={{ color: 'var(--accent-success)' }}>
                    <strong>Correct Answer: </strong>{item.correctText}
                  </div>
                </div>

                <div style={{ padding: '0.9rem 1rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  <strong style={{ color: 'var(--text-primary)' }}>Explanation: </strong>
                  {item.explanation}
                </div>

                {topic && (
                  <Link
                    to={`/topic/${topic.id}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      marginTop: '0.75rem',
                      fontSize: '0.825rem',
                      fontWeight: 700,
                      color: 'var(--accent-primary)',
                      textDecoration: 'none'
                    }}
                  >
                    <BookOpen size={14} />
                    <span>Review Related Lesson: {topic.title}</span>
                    <ArrowRight size={13} />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
}
