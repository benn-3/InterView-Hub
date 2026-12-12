import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Send,
  SkipForward,
  PauseCircle,
  CheckCircle2,
  Sparkles,
  Bot,
  MessageSquare,
  Clock,
  WifiOff,
  Loader2,
  AlertCircle,
  ArrowRight,
  Flag,
} from 'lucide-react';
import { interviewApi } from '../../services/api';
import {
  CANONICAL_SUBJECTS,
  CAREER_ROLES,
  normalizeSubjectSlug,
} from '../../../../shared/data/curriculumCatalog';
import { companiesData, getCompanyById } from '../../data/companiesData';
import { interviewQuestionsData } from '../../data/interviewQuestions';
import { codingProblemsData } from '../../data/codingProblems';
import { sqlProblemsData } from '../../data/sqlProblems';
import {
  INTERVIEW_TYPES,
  DIFFICULTY_LEVELS,
  EXPERIENCE_LEVELS,
  RUBRIC_DIMENSIONS,
  BEHAVIORAL_PROMPT_TEMPLATES,
  mapDifficultyToQuestionLevel,
  evaluateAnswerRuleBased,
  selectNextAdaptiveQuestion,
  computeWeightedRubricScore,
} from '../../../../shared/utils/interviewSimulationEngine';
import {
  getActiveInterviewSession,
  saveActiveInterviewSession,
  clearActiveInterviewSession,
  saveLocalInterviewSessionRecord,
  saveMockResult,
} from '../../utils/storage';
import ProgressBar from '../common/ProgressBar';
import DifficultyBadge from '../common/DifficultyBadge';
import InterviewReportPanel from './InterviewReportPanel';

function buildClientOfflinePool({ interviewType, targetRoleId, subject, companyId }) {
  if (interviewType === 'hr') {
    return BEHAVIORAL_PROMPT_TEMPLATES.hr.map((q) => ({ ...q, sourceType: 'behavioral' }));
  }
  if (interviewType === 'managerial') {
    return BEHAVIORAL_PROMPT_TEMPLATES.managerial.map((q) => ({ ...q, sourceType: 'behavioral' }));
  }
  const typeSubjects = {
    coding: ['dsa', 'oop'],
    system_design: ['system-design'],
    fullstack: ['webdev', 'oop', 'dsa', 'dbms', 'sql', 'networks', 'system-design'],
    devops: ['devops', 'docker', 'kubernetes', 'terraform', 'linux', 'aws', 'devsecops'],
    cloud_support: ['aws', 'networks', 'linux', 'os', 'docker', 'devsecops'],
  };
  const roleObj = CAREER_ROLES.find((r) => r.id === targetRoleId);
  const normSubj = subject && subject !== 'all' ? normalizeSubjectSlug(subject) : null;
  let allowed = null;
  if (normSubj) allowed = new Set([normSubj]);
  else if (typeSubjects[interviewType]) allowed = new Set(typeSubjects[interviewType]);
  else if (roleObj?.requiredSubjects?.length) allowed = new Set(roleObj.requiredSubjects);

  const pool = [];
  const seen = new Set();
  const pushItem = (it) => {
    if (!it || seen.has(it.id)) return;
    seen.add(it.id);
    pool.push(it);
  };

  if (companyId && companyId !== 'none') {
    const c = getCompanyById(companyId);
    if (c?.questions?.length) {
      for (const cq of c.questions) {
        pushItem({
          id: cq.id,
          subject: cq.topic || 'General',
          category: `${c.name} — ${cq.round || 'Interview'}`,
          difficulty: cq.difficulty || 'medium',
          interviewerPrompt: cq.question,
          idealAnswer: cq.answer,
          keyPoints: [cq.answer?.slice(0, 120) || ''],
          expectedConcepts: [cq.topic, cq.round || 'Architecture', 'Trade-offs'],
          sourceType: 'company',
          companyName: c.name,
        });
      }
    }
  }
  if (interviewType === 'coding' || (!normSubj && roleObj?.codingRequired)) {
    for (const p of codingProblemsData) {
      pushItem({
        id: p.id,
        subject: p.subject || 'DSA',
        category: 'Coding Challenge',
        difficulty: p.difficulty || 'medium',
        interviewerPrompt: `${p.title}: ${p.description}\nExample: ${p.example}`,
        idealAnswer: p.expectedApproach,
        keyPoints: [p.expectedApproach, 'Complexity & edge cases'],
        expectedConcepts: [p.subject || 'Algorithm', 'Time Complexity', 'Space Complexity', 'Edge Cases'],
        relatedTopicId: 'dsa_arrays-and-memory',
        sourceType: 'coding',
      });
    }
  }
  if (!allowed || allowed.has('sql') || allowed.has('dbms')) {
    for (const s of sqlProblemsData) {
      pushItem({
        id: s.id,
        subject: 'SQL',
        category: 'SQL Query Design',
        difficulty: s.difficulty || 'medium',
        interviewerPrompt: `${s.title}: ${s.question}\nSchema:\n${s.schema}`,
        idealAnswer: `${s.explanation}\n\n${s.expectedQuery}`,
        keyPoints: [s.explanation],
        expectedConcepts: ['SQL', 'Aggregation', 'Joins', 'Edge Cases'],
        relatedTopicId: 'sql_joins',
        sourceType: 'sql',
      });
    }
  }
  for (const q of interviewQuestionsData) {
    if (!allowed || allowed.has(normalizeSubjectSlug(q.subject))) {
      pushItem({ ...q, sourceType: 'canonical' });
    }
  }
  if (pool.length < 3) {
    for (const q of interviewQuestionsData) {
      pushItem({ ...q, sourceType: 'canonical' });
      if (pool.length >= 10) break;
    }
  }
  return pool;
}

export default function AIInterviewRunner({
  resumeSession = null,
  onSessionComplete,
  onSessionPaused,
}) {
  // Configuration State
  const [config, setConfig] = useState({
    targetRoleId: 'swe',
    companyId: 'none',
    interviewType: 'technical',
    difficulty: 'intermediate',
    durationMinutes: 30,
    questionCount: 5,
    subject: 'all',
    experienceLevel: 'mid',
  });

  // Active Session State
  const [session, setSession] = useState(null);
  const [completedReport, setCompletedReport] = useState(null);
  const [recoverableLocal, setRecoverableLocal] = useState(null);
  const [answerText, setAnswerText] = useState('');
  const [followUpAnswer, setFollowUpAnswer] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittingFollowUp, setSubmittingFollowUp] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [offlineMode, setOfflineMode] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Idempotency key per active unanswered question
  const submissionEventRef = useRef(null);

  // Sync external resumeSession prop (from History tab)
  useEffect(() => {
    if (resumeSession && resumeSession.sessionId) {
      if (resumeSession.status === 'completed') {
        setCompletedReport(resumeSession);
        setSession(null);
      } else {
        setSession(resumeSession);
        setCompletedReport(null);
        const answeredCount = (resumeSession.answers || []).length;
        const maxIdx = Math.max(0, (resumeSession.questions || []).length - 1);
        setActiveIndex(Math.min(answeredCount, maxIdx));
        setAnswerText('');
        setFollowUpAnswer('');
        submissionEventRef.current = null;
      }
    }
  }, [resumeSession]);

  // Check local interrupted session recovery on mount
  useEffect(() => {
    const localSaved = getActiveInterviewSession();
    if (localSaved && localSaved.status !== 'completed') {
      setRecoverableLocal(localSaved);
    }
  }, []);

  // Session elapsed timer
  useEffect(() => {
    if (!session || session.status !== 'in_progress') return undefined;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [session?.sessionId, session?.status]);

  const formatDurationClock = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleStartSession = async () => {
    setStarting(true);
    setErrorMsg('');
    setCompletedReport(null);
    setElapsedSeconds(0);
    setOfflineMode(false);
    submissionEventRef.current = null;

    const payload = {
      targetRoleId: config.targetRoleId,
      companyId: config.companyId === 'none' ? null : config.companyId,
      interviewType: config.interviewType,
      difficulty: config.difficulty,
      durationMinutes: Number(config.durationMinutes),
      questionCount: Number(config.questionCount),
      subject: config.subject,
      experienceLevel: config.experienceLevel,
    };

    try {
      const res = await interviewApi.startSession(payload);
      if (res?.session) {
        setSession(res.session);
        setActiveIndex(0);
        setAnswerText('');
        saveActiveInterviewSession(res.session);
      }
    } catch {
      // Graceful offline fallback preview
      const pool = buildClientOfflinePool(payload);
      const roleObj = CAREER_ROLES.find((r) => r.id === payload.targetRoleId) || CAREER_ROLES[0];
      const firstSel = selectNextAdaptiveQuestion({
        pool,
        usedQuestionIds: [],
        currentDifficulty: mapDifficultyToQuestionLevel(payload.difficulty),
        previousEvaluations: [],
        targetSubjectSlugs: roleObj.requiredSubjects || [],
        weakSubjectSlugs: [],
      });

      if (!firstSel.question) {
        setErrorMsg('Unable to initialize interview questions for this configuration.');
        setStarting(false);
        return;
      }

      const compObj = payload.companyId ? getCompanyById(payload.companyId) : null;
      const offlineSession = {
        sessionId: `offline_ivs_${Date.now()}`,
        offlineOnly: true,
        targetRoleId: payload.targetRoleId,
        companyId: payload.companyId,
        companyName: compObj?.name || null,
        config: {
          ...payload,
          currentQuestionDifficulty: firstSel.nextDifficulty,
        },
        questions: [
          {
            index: 0,
            questionId: firstSel.question.id,
            subject: firstSel.question.subject,
            category: firstSel.question.category || 'Core',
            difficulty: firstSel.question.difficulty || 'medium',
            interviewerPrompt: firstSel.question.interviewerPrompt,
            relatedTopicId: firstSel.question.relatedTopicId || null,
            sourceType: firstSel.question.sourceType || 'canonical',
            companyName: firstSel.question.companyName || null,
            adaptationReason: firstSel.adaptationReason,
            _offlineQuestionRef: firstSel.question,
          },
        ],
        answers: [],
        identifiedGaps: [],
        startedAt: new Date().toISOString(),
        finalScore: 0,
        rubricAverages: {
          technicalCorrectness: 0,
          conceptualUnderstanding: 0,
          completeness: 0,
          practicalApplication: 0,
          communicationClarity: 0,
        },
        status: 'in_progress',
      };
      setOfflineMode(true);
      setSession(offlineSession);
      setActiveIndex(0);
      setAnswerText('');
      saveActiveInterviewSession(offlineSession);
    } finally {
      setStarting(false);
    }
  };

  const handleResumeLocal = async () => {
    if (!recoverableLocal) return;
    setErrorMsg('');
    if (!recoverableLocal.offlineOnly) {
      try {
        const res = await interviewApi.getSession(recoverableLocal.sessionId);
        if (res?.session) {
          if (res.session.status === 'paused') {
            await interviewApi.updateStatus(res.session.sessionId, 'in_progress');
            res.session.status = 'in_progress';
          }
          setSession(res.session);
          const idx = Math.min(
            (res.session.answers || []).length,
            Math.max(0, (res.session.questions || []).length - 1)
          );
          setActiveIndex(idx);
          setRecoverableLocal(null);
          return;
        }
      } catch {
        // fallback to local snapshot if offline
      }
    }
    setOfflineMode(Boolean(recoverableLocal.offlineOnly));
    setSession({ ...recoverableLocal, status: 'in_progress' });
    const idx = Math.min(
      (recoverableLocal.answers || []).length,
      Math.max(0, (recoverableLocal.questions || []).length - 1)
    );
    setActiveIndex(idx);
    setRecoverableLocal(null);
  };

  const applyOfflineEvaluationAndNext = (currentSession, question, text, skipped) => {
    const qRef = question._offlineQuestionRef || question;
    const evaluation = skipped
      ? {
          evaluationSource: 'rule_based_fallback',
          providerName: 'deterministic_rubric',
          aiUnavailableReason: 'Skipped offline.',
          overallScore: 0,
          rubricScores: {
            technicalCorrectness: 0,
            conceptualUnderstanding: 0,
            completeness: 0,
            practicalApplication: 0,
            communicationClarity: 0,
          },
          correctConcepts: [],
          missingConcepts: qRef.expectedConcepts || [],
          incorrectStatements: [],
          strengths: [],
          improvementAreas: ['Skipped prompt — review concepts.'],
          suggestedAnswer: qRef.idealAnswer || '',
          followUpQuestion: '',
          difficultyAdjustment: 'decrease',
          feedbackSummary: 'Skipped (0/10).',
        }
      : evaluateAnswerRuleBased({
          question: qRef,
          answerText: text,
          interviewType: currentSession.config.interviewType,
        });

    const newAnswer = {
      questionId: question.questionId,
      answerText: text.trim(),
      skipped,
      submittedAt: new Date().toISOString(),
      followUpPrompt: evaluation.followUpQuestion || null,
      followUpAnswer: null,
      followUpFeedback: null,
      evaluation,
    };

    const nextAnswers = [...(currentSession.answers || []), newAnswer];
    const nextQuestions = [...(currentSession.questions || [])];
    const gaps = Array.from(
      new Set([...(currentSession.identifiedGaps || []), ...(evaluation.missingConcepts || [])])
    );

    if (nextAnswers.length < (currentSession.config.questionCount || 5)) {
      const pool = buildClientOfflinePool(currentSession.config);
      const sel = selectNextAdaptiveQuestion({
        pool,
        usedQuestionIds: nextQuestions.map((q) => q.questionId),
        currentDifficulty: currentSession.config.currentQuestionDifficulty || 'medium',
        previousEvaluations: nextAnswers.map((a) => a.evaluation),
        targetSubjectSlugs: [],
        weakSubjectSlugs: [],
      });
      if (sel.question) {
        nextQuestions.push({
          index: nextQuestions.length,
          questionId: sel.question.id,
          subject: sel.question.subject,
          category: sel.question.category || 'Core',
          difficulty: sel.question.difficulty || 'medium',
          interviewerPrompt: sel.question.interviewerPrompt,
          relatedTopicId: sel.question.relatedTopicId || null,
          sourceType: sel.question.sourceType || 'canonical',
          adaptationReason: sel.adaptationReason,
          _offlineQuestionRef: sel.question,
        });
      }
    }

    const avgScore =
      Math.round(
        (nextAnswers.reduce((s, a) => s + (a.evaluation?.overallScore || 0), 0) /
          Math.max(1, nextAnswers.length)) *
          10
      ) / 10;

    const dims = [
      'technicalCorrectness',
      'conceptualUnderstanding',
      'completeness',
      'practicalApplication',
      'communicationClarity',
    ];
    const rubricAverages = {};
    for (const d of dims) {
      rubricAverages[d] =
        Math.round(
          (nextAnswers.reduce((s, a) => s + (a.evaluation?.rubricScores?.[d] || 0), 0) /
            Math.max(1, nextAnswers.length)) *
            10
        ) / 10;
    }

    const updated = {
      ...currentSession,
      offlineOnly: true,
      questions: nextQuestions,
      answers: nextAnswers,
      identifiedGaps: gaps,
      finalScore: avgScore,
      rubricAverages,
    };
    saveActiveInterviewSession(updated);
    return updated;
  };

  const currentQuestion = session?.questions?.[activeIndex] || null;
  const currentAnswer =
    currentQuestion &&
    (session?.answers || []).find((a) => a.questionId === currentQuestion.questionId);

  const handleSubmitAnswer = async () => {
    if (!session || !currentQuestion || submitting || currentAnswer) return;
    if (!answerText.trim()) {
      setErrorMsg('Please enter your interview response before submitting.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    if (!submissionEventRef.current) {
      submissionEventRef.current = `ev_${currentQuestion.questionId}_${Date.now()}`;
    }

    if (offlineMode || session.offlineOnly) {
      const updated = applyOfflineEvaluationAndNext(session, currentQuestion, answerText, false);
      setSession(updated);
      submissionEventRef.current = null;
      setSubmitting(false);
      return;
    }

    try {
      const res = await interviewApi.submitAnswer(session.sessionId, {
        questionId: currentQuestion.questionId,
        answerText: answerText.trim(),
        submissionEventId: submissionEventRef.current,
      });
      if (res?.session) {
        setSession(res.session);
        saveActiveInterviewSession(res.session);
        submissionEventRef.current = null;
      }
    } catch (err) {
      if (err?.status >= 400 && err?.status < 500) {
        setErrorMsg(err.message || 'Unable to submit answer.');
      } else {
        setOfflineMode(true);
        const updated = applyOfflineEvaluationAndNext(session, currentQuestion, answerText, false);
        setSession(updated);
        submissionEventRef.current = null;
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSkipQuestion = async () => {
    if (!session || !currentQuestion || submitting || currentAnswer) return;
    setSubmitting(true);
    setErrorMsg('');
    if (!submissionEventRef.current) {
      submissionEventRef.current = `skip_${currentQuestion.questionId}_${Date.now()}`;
    }

    if (offlineMode || session.offlineOnly) {
      const updated = applyOfflineEvaluationAndNext(session, currentQuestion, '', true);
      setSession(updated);
      submissionEventRef.current = null;
      setSubmitting(false);
      return;
    }

    try {
      const res = await interviewApi.skipQuestion(session.sessionId, {
        questionId: currentQuestion.questionId,
        submissionEventId: submissionEventRef.current,
      });
      if (res?.session) {
        setSession(res.session);
        saveActiveInterviewSession(res.session);
        submissionEventRef.current = null;
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to skip question.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitFollowUp = async () => {
    if (!session || !currentQuestion || !currentAnswer || submittingFollowUp) return;
    if (!followUpAnswer.trim()) {
      setErrorMsg('Please enter your response to the follow-up question.');
      return;
    }

    setSubmittingFollowUp(true);
    setErrorMsg('');

    if (offlineMode || session.offlineOnly) {
      const words = followUpAnswer.trim().split(/\s+/).filter(Boolean).length;
      const updatedAnswers = session.answers.map((a) =>
        a.questionId === currentQuestion.questionId
          ? {
              ...a,
              followUpAnswer: followUpAnswer.trim(),
              followUpFeedback: {
                evaluationSource: 'rule_based_fallback',
                clarityScore: words >= 20 ? 8 : 6,
                feedbackSummary: 'Recorded locally in offline mode.',
              },
            }
          : a
      );
      const updated = { ...session, answers: updatedAnswers };
      setSession(updated);
      saveActiveInterviewSession(updated);
      setFollowUpAnswer('');
      setSubmittingFollowUp(false);
      return;
    }

    try {
      const res = await interviewApi.submitFollowUp(session.sessionId, {
        questionId: currentQuestion.questionId,
        followUpAnswer: followUpAnswer.trim(),
      });
      if (res?.session) {
        setSession(res.session);
        saveActiveInterviewSession(res.session);
        setFollowUpAnswer('');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Could not submit follow-up response.');
    } finally {
      setSubmittingFollowUp(false);
    }
  };

  const handlePauseSession = async () => {
    if (!session || updatingStatus) return;
    setUpdatingStatus(true);
    setErrorMsg('');
    try {
      if (!offlineMode && !session.offlineOnly) {
        const res = await interviewApi.updateStatus(session.sessionId, 'paused');
        if (res?.session) {
          saveActiveInterviewSession(res.session);
          setSession(null);
          if (onSessionPaused) onSessionPaused(res.session);
          setUpdatingStatus(false);
          return;
        }
      }
      const paused = { ...session, status: 'paused', pausedAt: new Date().toISOString() };
      saveActiveInterviewSession(paused);
      setRecoverableLocal(paused);
      setSession(null);
      if (onSessionPaused) onSessionPaused(paused);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to pause session.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleCompleteSession = async () => {
    if (!session || updatingStatus) return;
    setUpdatingStatus(true);
    setErrorMsg('');
    try {
      if (!offlineMode && !session.offlineOnly) {
        const res = await interviewApi.updateStatus(session.sessionId, 'completed');
        if (res?.session) {
          clearActiveInterviewSession();
          saveLocalInterviewSessionRecord(res.session);
          setCompletedReport(res.session);
          setSession(null);
          if (onSessionComplete) onSessionComplete(res.session);
          setUpdatingStatus(false);
          return;
        }
      }
      const completed = {
        ...session,
        status: 'completed',
        completedAt: new Date().toISOString(),
        offlineOnly: true,
      };
      clearActiveInterviewSession();
      saveLocalInterviewSessionRecord(completed);
      const rawScores = (completed.answers || []).map((a) => Number(a.evaluation?.overallScore || 0));
      if (rawScores.length > 0) {
        saveMockResult(completed.sessionId, rawScores, completed.config?.subject || 'all');
      }
      setCompletedReport(completed);
      setSession(null);
      if (onSessionComplete) onSessionComplete(completed);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to finalize interview session.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleNextQuestion = () => {
    if (!session) return;
    const targetTotal = session.config?.questionCount || 5;
    if ((session.answers || []).length >= targetTotal || activeIndex + 1 >= session.questions.length) {
      handleCompleteSession();
      return;
    }
    setActiveIndex((prev) => prev + 1);
    setAnswerText('');
    setFollowUpAnswer('');
    submissionEventRef.current = null;
  };

  // ==================== VIEW 1: COMPLETED REPORT ====================
  if (completedReport) {
    return (
      <InterviewReportPanel
        session={completedReport}
        onStartNew={() => {
          setCompletedReport(null);
          setSession(null);
        }}
      />
    );
  }

  // ==================== VIEW 2: ACTIVE INTERVIEWER ====================
  if (session && currentQuestion) {
    const totalQ = session.config?.questionCount || session.questions.length;
    const answeredCount = (session.answers || []).length;
    const isLastQuestion =
      answeredCount >= totalQ || (Boolean(currentAnswer) && activeIndex + 1 >= session.questions.length);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Active Session Status Bar */}
        <div className="interview-panel">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
              flexWrap: 'wrap',
              marginBottom: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
                Question {activeIndex + 1} of {totalQ}
              </span>
              <span className="interview-badge neutral" style={{ background: 'rgba(99, 102, 241, 0.14)', color: '#a5b4fc' }}>
                {currentQuestion.subject} • {currentQuestion.category}
              </span>
              <DifficultyBadge difficulty={currentQuestion.difficulty} />
              {(offlineMode || session.offlineOnly) && (
                <span className="interview-badge offline">
                  <WifiOff size={13} /> Offline Rule-Based Preview
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                <Clock size={14} /> {formatDurationClock(elapsedSeconds)} / {session.config?.durationMinutes || 30}m
              </span>
              <button
                type="button"
                className="interview-btn-secondary"
                onClick={handlePauseSession}
                disabled={updatingStatus || submitting}
              >
                <PauseCircle size={15} /> Pause
              </button>
              <button
                type="button"
                className="interview-btn-secondary"
                onClick={handleCompleteSession}
                disabled={updatingStatus || submitting}
              >
                <Flag size={15} /> Finish Interview
              </button>
            </div>
          </div>

          <ProgressBar progress={(answeredCount / Math.max(1, totalQ)) * 100} height={6} />

          {currentQuestion.adaptationReason && (
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.55rem' }}>
              Adaptive Engine: {currentQuestion.adaptationReason}
            </div>
          )}
        </div>

        {errorMsg && (
          <div
            className="interview-panel"
            style={{ borderColor: 'rgba(244, 63, 94, 0.4)', color: '#fb7185', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <AlertCircle size={18} /> {errorMsg}
          </div>
        )}

        {/* Question & Answer Card */}
        <div className="interview-panel">
          <h2 style={{ fontSize: '1.15rem', lineHeight: 1.5, marginBottom: '1rem', whiteSpace: 'pre-wrap' }}>
            {currentQuestion.interviewerPrompt}
          </h2>

          {!currentAnswer ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <textarea
                className="interview-textarea"
                placeholder="Write a structured technical answer: define core concepts, explain how it works, give practical examples, and discuss trade-offs or complexity..."
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                disabled={submitting}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Word count: {answerText.trim() ? answerText.trim().split(/\s+/).length : 0}
                </span>
                <div style={{ display: 'flex', gap: '0.65rem' }}>
                  <button
                    type="button"
                    className="interview-btn-secondary"
                    onClick={handleSkipQuestion}
                    disabled={submitting}
                  >
                    <SkipForward size={15} /> Skip Question
                  </button>
                  <button
                    type="button"
                    className="interview-btn-primary"
                    onClick={handleSubmitAnswer}
                    disabled={submitting || !answerText.trim()}
                  >
                    {submitting ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
                    {submitting ? 'Evaluating Answer...' : 'Submit Answer'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Candidate Answer Snapshot */}
              <div
                style={{
                  background: 'var(--bg-primary)',
                  padding: '0.85rem',
                  borderRadius: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                  Your Submitted Answer {currentAnswer.skipped ? '(Skipped)' : ''}
                </div>
                <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.9rem' }}>
                  {currentAnswer.answerText || 'No answer provided (question skipped).'}
                </div>
              </div>

              {/* Evaluation Feedback Box */}
              {currentAnswer.evaluation && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {currentAnswer.evaluation.evaluationSource === 'ai_provider' ? (
                        <span className="interview-badge ai">
                          <Sparkles size={13} /> AI Provider Evaluation
                        </span>
                      ) : (
                        <span className="interview-badge fallback">
                          <Bot size={13} /> Rule-Based Rubric Evaluation
                        </span>
                      )}
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        Next Difficulty: <strong>{currentAnswer.evaluation.difficultyAdjustment?.toUpperCase()}</strong>
                      </span>
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
                      {Number(currentAnswer.evaluation.overallScore || 0).toFixed(1)}/10
                    </div>
                  </div>

                  <p style={{ fontSize: '0.9rem' }}>{currentAnswer.evaluation.feedbackSummary}</p>

                  <div className="interview-rubric-grid">
                    {RUBRIC_DIMENSIONS.map((dim) => {
                      const val = Number(currentAnswer.evaluation.rubricScores?.[dim.key] || 0);
                      return (
                        <div key={dim.key} className="interview-rubric-cell">
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '0.3rem' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>{dim.label}</span>
                            <strong>{val.toFixed(1)}</strong>
                          </div>
                          <ProgressBar progress={(val / 10) * 100} height={5} />
                        </div>
                      );
                    })}
                  </div>

                  {(currentAnswer.evaluation.correctConcepts?.length > 0 ||
                    currentAnswer.evaluation.missingConcepts?.length > 0) && (
                    <div className="interview-concept-chips">
                      {(currentAnswer.evaluation.correctConcepts || []).map((c) => (
                        <span key={`ok_${c}`} className="interview-chip good">✓ {c}</span>
                      ))}
                      {(currentAnswer.evaluation.missingConcepts || []).map((m) => (
                        <span key={`miss_${m}`} className="interview-chip missing">Missing: {m}</span>
                      ))}
                    </div>
                  )}

                  {currentAnswer.evaluation.suggestedAnswer && (
                    <details>
                      <summary style={{ cursor: 'pointer', fontSize: '0.86rem', fontWeight: 600, color: 'var(--accent-primary)' }}>
                        Reveal Model / Suggested Answer
                      </summary>
                      <div
                        style={{
                          marginTop: '0.5rem',
                          padding: '0.85rem',
                          background: 'var(--bg-primary)',
                          borderRadius: '10px',
                          fontSize: '0.87rem',
                          whiteSpace: 'pre-wrap',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {currentAnswer.evaluation.suggestedAnswer}
                      </div>
                    </details>
                  )}

                  {/* Conversational Follow-up Section */}
                  {!currentAnswer.skipped &&
                    (currentAnswer.followUpPrompt || currentAnswer.evaluation.followUpQuestion) && (
                      <div
                        style={{
                          background: 'var(--bg-primary)',
                          padding: '1rem',
                          borderRadius: '12px',
                          borderLeft: '3px solid var(--accent-primary)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.65rem',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.9rem' }}>
                          <MessageSquare size={16} color="var(--accent-primary)" /> Interviewer Follow-Up Question
                        </div>
                        <p style={{ fontSize: '0.89rem', color: 'var(--text-primary)' }}>
                          {currentAnswer.followUpPrompt || currentAnswer.evaluation.followUpQuestion}
                        </p>

                        {!currentAnswer.followUpAnswer ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            <textarea
                              className="interview-textarea"
                              style={{ minHeight: '85px' }}
                              placeholder="Respond to the interviewer's follow-up probe..."
                              value={followUpAnswer}
                              onChange={(e) => setFollowUpAnswer(e.target.value)}
                              disabled={submittingFollowUp}
                            />
                            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                              <button
                                type="button"
                                className="interview-btn-secondary"
                                onClick={handleSubmitFollowUp}
                                disabled={submittingFollowUp || !followUpAnswer.trim()}
                              >
                                {submittingFollowUp ? 'Checking Follow-Up...' : 'Submit Follow-Up Answer'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                            <div style={{ color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                              <strong>Your Follow-Up:</strong> {currentAnswer.followUpAnswer}
                            </div>
                            {currentAnswer.followUpFeedback?.feedbackSummary && (
                              <div style={{ color: '#34d399' }}>
                                <CheckCircle2 size={14} style={{ verticalAlign: 'middle' }} />{' '}
                                {currentAnswer.followUpFeedback.feedbackSummary}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                </div>
              )}

              {/* Advance Button */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.35rem' }}>
                <button
                  type="button"
                  className="interview-btn-primary"
                  onClick={handleNextQuestion}
                  disabled={updatingStatus}
                >
                  {isLastQuestion ? 'Finish & Generate Interview Report' : 'Next Adaptive Question'}
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== VIEW 3: INTERVIEW CONFIGURATION ====================
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {recoverableLocal && (
        <div
          className="interview-panel"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
            borderColor: 'rgba(99, 102, 241, 0.45)',
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
              Interrupted Session Available
            </div>
            <p style={{ fontSize: '0.85rem' }}>
              Resume your {recoverableLocal.config?.interviewType?.replace('_', ' ')} session ({(recoverableLocal.answers || []).length}/{recoverableLocal.config?.questionCount || 5} answered).
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <button
              type="button"
              className="interview-btn-secondary"
              onClick={() => {
                clearActiveInterviewSession();
                setRecoverableLocal(null);
              }}
            >
              Discard
            </button>
            <button
              type="button"
              className="interview-btn-primary"
              onClick={handleResumeLocal}
            >
              Resume Session
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="interview-panel" style={{ borderColor: 'rgba(244, 63, 94, 0.4)', color: '#fb7185' }}>
          {errorMsg}
        </div>
      )}

      {/* Interview Type Selection */}
      <div className="interview-panel">
        <h3 style={{ fontSize: '1.05rem', marginBottom: '0.75rem' }}>
          1. Select Interview Round Type
        </h3>
        <div className="interview-type-pills">
          {INTERVIEW_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`interview-type-card ${config.interviewType === t.id ? 'selected' : ''}`}
              onClick={() => setConfig((c) => ({ ...c, interviewType: t.id }))}
            >
              <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{t.label}</strong>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{t.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Role, Company, Difficulty, Subject, Length */}
      <div className="interview-panel">
        <h3 style={{ fontSize: '1.05rem', marginBottom: '0.9rem' }}>
          2. Configure Adaptive Parameters
        </h3>
        <div className="interview-config-grid">
          <div className="interview-field">
            <label htmlFor="cfg-role">Target Role</label>
            <select
              id="cfg-role"
              className="interview-select"
              value={config.targetRoleId}
              onChange={(e) => setConfig((c) => ({ ...c, targetRoleId: e.target.value }))}
            >
              {CAREER_ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>

          <div className="interview-field">
            <label htmlFor="cfg-company">Target Company (Optional)</label>
            <select
              id="cfg-company"
              className="interview-select"
              value={config.companyId}
              onChange={(e) => setConfig((c) => ({ ...c, companyId: e.target.value }))}
            >
              <option value="none">Any / General Role Prep</option>
              {companiesData.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="interview-field">
            <label htmlFor="cfg-subject">Technical Subject</label>
            <select
              id="cfg-subject"
              className="interview-select"
              value={config.subject}
              onChange={(e) => setConfig((c) => ({ ...c, subject: e.target.value }))}
            >
              <option value="all">Adaptive Mix (Role & Weak Areas)</option>
              {CANONICAL_SUBJECTS.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div className="interview-field">
            <label htmlFor="cfg-diff">Starting Difficulty</label>
            <select
              id="cfg-diff"
              className="interview-select"
              value={config.difficulty}
              onChange={(e) => setConfig((c) => ({ ...c, difficulty: e.target.value }))}
            >
              {Object.values(DIFFICULTY_LEVELS).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="interview-field">
            <label htmlFor="cfg-exp">Experience Level</label>
            <select
              id="cfg-exp"
              className="interview-select"
              value={config.experienceLevel}
              onChange={(e) => setConfig((c) => ({ ...c, experienceLevel: e.target.value }))}
            >
              {EXPERIENCE_LEVELS.map((lvl) => (
                <option key={lvl.id} value={lvl.id}>
                  {lvl.label}
                </option>
              ))}
            </select>
          </div>

          <div className="interview-field">
            <label htmlFor="cfg-qcount">Number of Questions</label>
            <select
              id="cfg-qcount"
              className="interview-select"
              value={config.questionCount}
              onChange={(e) => setConfig((c) => ({ ...c, questionCount: Number(e.target.value) }))}
            >
              {[3, 5, 7, 10].map((n) => (
                <option key={n} value={n}>
                  {n} Questions
                </option>
              ))}
            </select>
          </div>

          <div className="interview-field">
            <label htmlFor="cfg-dur">Target Duration</label>
            <select
              id="cfg-dur"
              className="interview-select"
              value={config.durationMinutes}
              onChange={(e) => setConfig((c) => ({ ...c, durationMinutes: Number(e.target.value) }))}
            >
              {[15, 30, 45, 60].map((mins) => (
                <option key={mins} value={mins}>
                  {mins} Minutes
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          style={{
            marginTop: '1.25rem',
            paddingTop: '1rem',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <p style={{ fontSize: '0.84rem' }}>
            Questions adapt dynamically to your responses and weak concepts. Evaluations use the configured backend AI provider or deterministic 5-dimension rubric fallback.
          </p>
          <button
            type="button"
            className="interview-btn-primary"
            onClick={handleStartSession}
            disabled={starting}
          >
            {starting ? <Loader2 size={16} className="spin" /> : <Play size={16} />}
            {starting ? 'Preparing Interviewer...' : 'Start Adaptive Mock Interview'}
          </button>
        </div>
      </div>
    </div>
  );
}
