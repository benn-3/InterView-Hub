import React, { useState, useEffect } from 'react';
import {
  Play,
  Clock,
  PauseCircle,
  Flag,
  CheckCircle2,
  Send,
  Loader2,
  History,
  Award,
} from 'lucide-react';
import { codingApi } from '../../services/api';
import { codingProblemsData } from '../../data/codingProblems';
import { CAREER_ROLES } from '../../../../shared/data/curriculumCatalog';
import {
  getActiveCodingInterview,
  saveActiveCodingInterview,
  clearActiveCodingInterview,
} from '../../utils/storage';
import CodeEditorPane from './CodeEditorPane';
import DifficultyBadge from '../common/DifficultyBadge';

export default function CodingInterviewRunner({ onSolvedRefresh }) {
  const [config, setConfig] = useState({
    targetRoleId: 'swe',
    difficulty: 'all',
    problemCount: 2,
    durationMinutes: 45,
  });

  const [session, setSession] = useState(null);
  const [history, setHistory] = useState([]);
  const [activeProbIdx, setActiveProbIdx] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [latestFeedback, setLatestFeedback] = useState(null);
  const [recoverable, setRecoverable] = useState(null);

  useEffect(() => {
    const saved = getActiveCodingInterview();
    if (saved && saved.status !== 'completed') {
      setRecoverable(saved);
    }
    codingApi
      .listInterviews()
      .then((res) => {
        if (Array.isArray(res?.sessions)) setHistory(res.sessions);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!session || session.status !== 'in_progress') return undefined;
    const t = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [session?.sessionId, session?.status]);

  const activeProblemMeta = session?.problems?.[activeProbIdx] || null;
  const fullProblem = activeProblemMeta
    ? codingProblemsData.find((p) => p.id === activeProblemMeta.problemId)
    : null;

  const currentDraft = activeProblemMeta
    ? session?.draftsByProblem?.[activeProblemMeta.problemId] || {
        language: 'javascript',
        code: fullProblem?.starterCode?.javascript || '',
      }
    : { language: 'javascript', code: '' };

  const formatClock = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleStart = async () => {
    setStarting(true);
    setLatestFeedback(null);
    setElapsedSeconds(0);
    try {
      const res = await codingApi.startInterview(config);
      if (res?.session) {
        setSession(res.session);
        setActiveProbIdx(0);
        saveActiveCodingInterview(res.session);
      }
    } catch {
      // Offline fallback session
      let pool = codingProblemsData;
      if (config.difficulty !== 'all') {
        const filtered = pool.filter((p) => p.difficulty === config.difficulty);
        if (filtered.length > 0) pool = filtered;
      }
      const chosen = pool.slice(0, config.problemCount);
      const drafts = {};
      chosen.forEach((p) => {
        drafts[p.id] = { language: 'javascript', code: p.starterCode?.javascript || '' };
      });
      const localSess = {
        sessionId: `offline_civ_${Date.now()}`,
        offlineOnly: true,
        ...config,
        problems: chosen.map((p) => ({
          problemId: p.id,
          title: p.title,
          difficulty: p.difficulty,
          subject: p.subject,
        })),
        draftsByProblem: drafts,
        submissionsByProblem: {},
        status: 'in_progress',
        startedAt: new Date().toISOString(),
        finalScore: 0,
      };
      setSession(localSess);
      setActiveProbIdx(0);
      saveActiveCodingInterview(localSess);
    } finally {
      setStarting(false);
    }
  };

  const updateLocalDraft = (problemId, nextLang, nextCode) => {
    setSession((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        draftsByProblem: {
          ...(prev.draftsByProblem || {}),
          [problemId]: { language: nextLang, code: nextCode },
        },
      };
      saveActiveCodingInterview(updated);
      return updated;
    });
  };

  const handleSubmitProblem = async () => {
    if (!session || !activeProblemMeta || submitting) return;
    setSubmitting(true);
    setLatestFeedback(null);

    if (session.offlineOnly) {
      setLatestFeedback({
        status: 'Execution Unavailable',
        errorMessage: 'Offline coding interview draft saved locally; live server sandbox unavailable.',
      });
      setSubmitting(false);
      return;
    }

    try {
      const res = await codingApi.updateInterview(session.sessionId, {
        submitProblemId: activeProblemMeta.problemId,
        submitLanguage: currentDraft.language,
        submitCode: currentDraft.code,
        elapsedSeconds,
      });
      if (res?.session) {
        setSession(res.session);
        saveActiveCodingInterview(res.session);
        setLatestFeedback(res.latestSubmission || null);
        if (res.latestSubmission?.status === 'Accepted' && res.latestSubmission?.isVerifiedExecution && onSolvedRefresh) {
          onSolvedRefresh();
        }
      }
    } catch (err) {
      setLatestFeedback({
        status: 'Execution Unavailable',
        errorMessage: err.message || 'Could not submit solution to server.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePause = async () => {
    if (!session) return;
    if (!session.offlineOnly) {
      try {
        const res = await codingApi.updateInterview(session.sessionId, {
          status: 'paused',
          draftProblemId: activeProblemMeta?.problemId,
          draftLanguage: currentDraft.language,
          draftCode: currentDraft.code,
          elapsedSeconds,
        });
        if (res?.session) {
          saveActiveCodingInterview(res.session);
          setRecoverable(res.session);
          setSession(null);
          return;
        }
      } catch {
        // fallback below
      }
    }
    const paused = { ...session, status: 'paused', elapsedSeconds };
    saveActiveCodingInterview(paused);
    setRecoverable(paused);
    setSession(null);
  };

  const handleComplete = async () => {
    if (!session) return;
    if (!session.offlineOnly) {
      try {
        const res = await codingApi.updateInterview(session.sessionId, {
          status: 'completed',
          elapsedSeconds,
        });
        if (res?.session) {
          clearActiveCodingInterview();
          setSession(res.session);
          setHistory((prev) => [res.session, ...prev.filter((x) => x.sessionId !== res.session.sessionId)]);
          return;
        }
      } catch {
        // fallback below
      }
    }
    clearActiveCodingInterview();
    setSession((prev) => ({ ...prev, status: 'completed', completedAt: new Date().toISOString() }));
  };

  // ==================== COMPLETED SESSION REPORT ====================
  if (session?.status === 'completed') {
    const subs = session.submissionsByProblem || {};
    return (
      <div className="coding-pane" style={{ gap: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span className="badge badge-easy" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.4rem' }}>
              <Award size={14} /> Timed Coding Interview Completed
            </span>
            <h2 style={{ fontSize: '1.35rem', margin: 0 }}>
              Role: {session.targetRoleId?.toUpperCase()} • {session.problems?.length || 0} Problems
            </h2>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
              {session.finalScore ?? 0}%
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Verified Score</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {(session.problems || []).map((p, idx) => {
            const sub = subs[p.problemId];
            return (
              <div key={p.problemId} className="coding-test-row">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <strong>Problem {idx + 1}: {p.title} ({p.difficulty})</strong>
                  <span>
                    {sub ? `${sub.status} (${sub.totalPassed}/${sub.totalTests} tests)` : 'Not Submitted'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div>
          <button
            type="button"
            className="interview-btn-primary"
            onClick={() => setSession(null)}
          >
            Back to Timed Interview Setup
          </button>
        </div>
      </div>
    );
  }

  // ==================== ACTIVE TIMED SESSION ====================
  if (session && activeProblemMeta && fullProblem) {
    const remaining = Math.max(0, (session.durationMinutes || 45) * 60 - elapsedSeconds);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div className="coding-pane" style={{ padding: '0.95rem 1.2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {(session.problems || []).map((p, idx) => {
                const sub = session.submissionsByProblem?.[p.problemId];
                return (
                  <button
                    key={p.problemId}
                    type="button"
                    className={`coding-tab-btn ${idx === activeProbIdx ? 'active' : ''}`}
                    style={{ border: '1px solid var(--border-color)' }}
                    onClick={() => {
                      setActiveProbIdx(idx);
                      setLatestFeedback(null);
                    }}
                  >
                    P{idx + 1}: {p.title.slice(0, 18)} {sub?.status === 'Accepted' ? '✓' : ''}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 700, color: remaining < 300 ? '#fb7185' : 'var(--text-primary)' }}>
                <Clock size={15} /> Remaining: {formatClock(remaining)}
              </span>
              <button type="button" className="interview-btn-secondary" onClick={handlePause}>
                <PauseCircle size={15} /> Pause
              </button>
              <button type="button" className="interview-btn-primary" onClick={handleComplete}>
                <Flag size={15} /> Finish Interview
              </button>
            </div>
          </div>
        </div>

        <div className="coding-split-panes">
          <div className="coding-pane">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>{fullProblem.title}</h3>
              <DifficultyBadge difficulty={fullProblem.difficulty} />
            </div>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.6 }}>{fullProblem.description}</p>
            <pre style={{ padding: '0.75rem', borderRadius: '10px', background: 'var(--bg-primary)', fontSize: '0.8rem', whiteSpace: 'pre-wrap' }}>
              {fullProblem.example}
            </pre>
            <pre style={{ padding: '0.75rem', borderRadius: '10px', background: 'var(--bg-primary)', fontSize: '0.8rem', whiteSpace: 'pre-wrap' }}>
              {fullProblem.constraints}
            </pre>
          </div>

          <div className="coding-pane">
            <CodeEditorPane
              language={currentDraft.language}
              onLanguageChange={(nextLang) =>
                updateLocalDraft(
                  activeProblemMeta.problemId,
                  nextLang,
                  fullProblem.starterCode?.[nextLang] || currentDraft.code
                )
              }
              code={currentDraft.code}
              onCodeChange={(val) => updateLocalDraft(activeProblemMeta.problemId, currentDraft.language, val)}
              onResetTemplate={() =>
                updateLocalDraft(
                  activeProblemMeta.problemId,
                  currentDraft.language,
                  fullProblem.starterCode?.[currentDraft.language] || ''
                )
              }
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button
                type="button"
                className="interview-btn-primary"
                onClick={handleSubmitProblem}
                disabled={submitting}
              >
                {submitting ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
                {submitting ? 'Submitting...' : 'Submit Problem Solution'}
              </button>
            </div>

            {latestFeedback && (
              <div className={`coding-banner ${latestFeedback.status === 'Accepted' ? 'success' : 'warning'}`}>
                <div>
                  <strong>Verdict: {latestFeedback.status}</strong>
                  {latestFeedback.errorMessage && <div style={{ marginTop: '0.25rem' }}>{latestFeedback.errorMessage}</div>}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== TIMED CODING INTERVIEW SETUP ====================
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {recoverable && (
        <div className="coding-pane" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <strong>Paused Coding Interview Ready</strong>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Role: {recoverable.targetRoleId?.toUpperCase()} • {recoverable.problems?.length || 0} problems
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="interview-btn-secondary"
              onClick={() => {
                clearActiveCodingInterview();
                setRecoverable(null);
              }}
            >
              Discard
            </button>
            <button
              type="button"
              className="interview-btn-primary"
              onClick={async () => {
                if (!recoverable.offlineOnly) {
                  try {
                    const res = await codingApi.updateInterview(recoverable.sessionId, { status: 'in_progress' });
                    if (res?.session) {
                      setElapsedSeconds(res.session.elapsedSeconds || 0);
                      setSession(res.session);
                      setRecoverable(null);
                      return;
                    }
                  } catch {
                    // fallback below
                  }
                }
                setElapsedSeconds(recoverable.elapsedSeconds || 0);
                setSession({ ...recoverable, status: 'in_progress' });
                setRecoverable(null);
              }}
            >
              Resume Timed Interview
            </button>
          </div>
        </div>
      )}

      <div className="coding-pane">
        <h2 style={{ fontSize: '1.2rem', margin: 0 }}>Start Timed Coding Interview</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.82rem', fontWeight: 600 }}>
            Target Role
            <select
              className="interview-select"
              value={config.targetRoleId}
              onChange={(e) => setConfig((c) => ({ ...c, targetRoleId: e.target.value }))}
            >
              {CAREER_ROLES.map((r) => (
                <option key={r.id} value={r.id}>{r.title}</option>
              ))}
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.82rem', fontWeight: 600 }}>
            Difficulty
            <select
              className="interview-select"
              value={config.difficulty}
              onChange={(e) => setConfig((c) => ({ ...c, difficulty: e.target.value }))}
            >
              <option value="all">Mixed Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.82rem', fontWeight: 600 }}>
            Number of Problems
            <select
              className="interview-select"
              value={config.problemCount}
              onChange={(e) => setConfig((c) => ({ ...c, problemCount: Number(e.target.value) }))}
            >
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>{n} Problem{n > 1 ? 's' : ''}</option>
              ))}
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.82rem', fontWeight: 600 }}>
            Time Limit
            <select
              className="interview-select"
              value={config.durationMinutes}
              onChange={(e) => setConfig((c) => ({ ...c, durationMinutes: Number(e.target.value) }))}
            >
              {[30, 45, 60, 90].map((m) => (
                <option key={m} value={m}>{m} Minutes</option>
              ))}
            </select>
          </label>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="interview-btn-primary" onClick={handleStart} disabled={starting}>
            {starting ? <Loader2 size={15} className="spin" /> : <Play size={15} />}
            {starting ? 'Starting Session...' : 'Start Timed Coding Round'}
          </button>
        </div>
      </div>

      {history.length > 0 && (
        <div className="coding-pane">
          <h3 style={{ fontSize: '1rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <History size={16} /> Recent Coding Interview Sessions
          </h3>
          {history.map((h) => (
            <div key={h.sessionId} className="coding-test-row">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <strong>{h.targetRoleId?.toUpperCase()} • {h.status}</strong>
                <span>{h.status === 'completed' ? `${h.finalScore}%` : `${h.problemCount} problems`}</span>
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                {new Date(h.updatedAt || h.startedAt).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
