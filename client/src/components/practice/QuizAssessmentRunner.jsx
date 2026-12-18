import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { CURRICULUM_SUBJECTS, matchesSubject } from '../../contentRegistry';
import { usePublishedContent } from '../../hooks/usePublishedContent';
import { quizApi } from '../../services/api';
import {
  recordAssessmentLocalProgress,
  getActiveAssessmentSession,
  saveActiveAssessmentSession,
  clearActiveAssessmentSession,
  enqueuePendingQuizSubmission,
  removePendingQuizSubmission,
} from '../../utils/storage';
import {
  buildAssessmentSession,
  buildAssessmentResults,
  prepareQuestionOptions,
  generateSubmissionId,
  computeRemainingSeconds,
  computeElapsedSeconds,
} from '../../utils/quizEngine';
import QuizConfigPanel from './QuizConfigPanel';
import QuizActiveStage from './QuizActiveStage';
import QuizResultsView from './QuizResultsView';
import '../../styles/mcqs.css';

export default function QuizAssessmentRunner({
  initialSubject = 'all',
  presetSession = null,
  mcqs: mcqsProp = null,
  subjects: subjectsProp = null,
  onAssessmentComplete,
  onExit,
}) {
  const publishedMcqsRes = usePublishedContent('mcqs', {
    limit: 500,
    enabled: !Array.isArray(mcqsProp),
  });
  const publishedSubjectsRes = usePublishedContent('subjects', {
    limit: 100,
    enabled: !Array.isArray(subjectsProp),
  });

  const mcqsData = useMemo(
    () => (Array.isArray(mcqsProp) ? mcqsProp : publishedMcqsRes.items),
    [mcqsProp, publishedMcqsRes.items]
  );

  const subjectList = useMemo(() => {
    const raw = Array.isArray(subjectsProp) ? subjectsProp : publishedSubjectsRes.items;
    if (raw.length > 0) {
      return raw.map((s) => ({
        slug: s.slug || s.id || s.itemId,
        shortTitle: s.shortTitle || s.title,
        title: s.title,
        category: s.category,
      }));
    }
    return CURRICULUM_SUBJECTS;
  }, [subjectsProp, publishedSubjectsRes.items]);

  const contentLoading = !Array.isArray(mcqsProp) && publishedMcqsRes.loading;
  const contentError = !Array.isArray(mcqsProp) ? publishedMcqsRes.error : '';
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
    if (mcqsData.length === 0) return;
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
      difficulty: presetSession.difficultyFilter || 'all',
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
  }, [presetSession, mcqsData]);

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
      session,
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
    difficulty,
  ]);

  const availableCount = useMemo(() => {
    return mcqsData.filter((q) => {
      if (subjectSlug !== 'all' && !matchesSubject(q.subject, subjectSlug)) return false;
      if (difficulty !== 'all' && q.difficulty !== difficulty) return false;
      return true;
    }).length;
  }, [mcqsData, subjectSlug, difficulty]);

  const selectedSubjectLabel = useMemo(() => {
    if (subjectSlug === 'all') return 'All Subjects';
    const found = subjectList.find(
      (s) => s.slug === subjectSlug || matchesSubject(s.slug, subjectSlug)
    );
    return found ? found.shortTitle : subjectSlug;
  }, [subjectList, subjectSlug]);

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
        selectedOption: Number(currentSelections[q.id]),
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
      answers: answersPayload,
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
      serverAttempt,
    });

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
          serverAttempt: res.attempt,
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
      matchesSubjectFn: matchesSubject,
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
      difficulty,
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
      session: enrichedSession,
    });

    quizApi
      .startSession({
        submissionId: nextSubmissionId,
        subject: selectedSubjectLabel,
        mode: built.timeLimitSeconds > 0 ? 'timed' : 'assessment',
        difficultyFilter: difficulty,
        timeLimitSeconds: built.timeLimitSeconds,
        questionIds: built.questions.map((q) => q.id),
      })
      .catch(() => {});
  };

  const handleSelectOption = (questionId, originalIndex) => {
    if (submittingRef.current || isSubmitting) return;
    setSelections((prev) => ({
      ...prev,
      [questionId]: originalIndex,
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

  if (phase === 'config') {
    if (contentLoading && mcqsData.length === 0) {
      return (
        <section className="surface-card" aria-busy="true" aria-label="Loading published questions">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div className="route-loader-bar" style={{ width: '42%', height: '22px' }} />
            <div className="route-loader-bar" style={{ width: '75%' }} />
            <div className="route-loader-card" style={{ height: '140px' }} />
          </div>
        </section>
      );
    }

    if (contentError && mcqsData.length === 0) {
      return (
        <section className="surface-card" role="alert">
          <h3 style={{ marginBottom: '0.4rem' }}>Unable to load published assessment questions</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>{contentError}</p>
          <button type="button" className="btn-primary" onClick={publishedMcqsRes.reload}>
            Retry
          </button>
        </section>
      );
    }

    return (
      <QuizConfigPanel
        mcqsData={mcqsData}
        subjects={subjectList}
        subjectSlug={subjectSlug}
        difficulty={difficulty}
        questionCount={questionCount}
        randomizeQuestions={randomizeQuestions}
        randomizeOptions={randomizeOptions}
        secondsPerQuestion={secondsPerQuestion}
        availableCount={availableCount}
        onSubjectChange={setSubjectSlug}
        onDifficultyChange={setDifficulty}
        onQuestionCountChange={setQuestionCount}
        onRandomizeQuestionsChange={setRandomizeQuestions}
        onRandomizeOptionsChange={setRandomizeOptions}
        onSecondsPerQuestionChange={setSecondsPerQuestion}
        onStartAssessment={handleStartAssessment}
        onExit={onExit}
      />
    );
  }

  if (phase === 'active' && session) {
    return (
      <QuizActiveStage
        session={session}
        selectedSubjectLabel={selectedSubjectLabel}
        currentIdx={currentIdx}
        selections={selections}
        flaggedIds={flaggedIds}
        remainingSeconds={remainingSeconds}
        elapsedSeconds={elapsedSeconds}
        isSubmitting={isSubmitting}
        confirmOpen={confirmOpen}
        onSelectIdx={setCurrentIdx}
        onSelectOption={handleSelectOption}
        onToggleFlag={handleToggleFlag}
        onOpenConfirm={() => setConfirmOpen(true)}
        onCloseConfirm={() => setConfirmOpen(false)}
        onSubmitAssessment={submitAssessment}
      />
    );
  }

  if (phase === 'results' && results) {
    return (
      <QuizResultsView
        results={results}
        selectedSubjectLabel={selectedSubjectLabel}
        submitNotice={submitNotice}
        pendingSyncPayload={pendingSyncPayload}
        isSyncingOffline={isSyncingOffline}
        onRetryOfflineSync={handleRetryOfflineSync}
        onRetake={handleStartAssessment}
        onResetToConfig={resetToConfig}
        onExit={onExit}
      />
    );
  }

  return null;
}
