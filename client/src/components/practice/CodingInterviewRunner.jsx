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
  AlertTriangle,
  Trash2
} from 'lucide-react';
import { codingApi } from '../../services/api';
import { usePublishedContent } from '../../hooks/usePublishedContent';
import { CAREER_ROLES } from '../../../../shared/data/curriculumCatalog.js';
import {
  getActiveCodingInterview,
  saveActiveCodingInterview,
  clearActiveCodingInterview
} from '../../utils/storage';
import ProgressBar from '../common/ProgressBar';
import CodeEditorPane from './CodeEditorPane';
import DifficultyBadge from '../common/DifficultyBadge';

export default function CodingInterviewRunner({ onSolvedRefresh }) {
  const { items: codingProblemsData } = usePublishedContent('coding', { limit: 100 });
  const [config, setConfig] = useState({
    targetRoleId: 'swe',
    difficulty: 'all',
    problemCount: 2,
    durationMinutes: 45
  });

  const [session, setSession] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [activeProbIdx, setActiveProbIdx] = useState(0);
  const [mobilePane, setMobilePane] = useState('problem'); // problem | editor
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
    setLoadingHistory(true);
    codingApi
      .listInterviews()
      .then((res) => {
        if (Array.isArray(res?.sessions)) setHistory(res.sessions);
      })
      .catch(() => {})
      .finally(() => setLoadingHistory(false));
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
        code: fullProblem?.starterCode?.javascript || ''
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
    setMobilePane('problem');
    try {
      const res = await codingApi.startInterview(config);
      if (res?.session) {
        setSession(res.session);
        setActiveProbIdx(0);
        saveActiveCodingInterview(res.session);
      }
    } catch {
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
          subject: p.subject
        })),
        draftsByProblem: drafts,
        submissionsByProblem: {},
        status: 'in_progress',
        startedAt: new Date().toISOString(),
        finalScore: 0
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
          [problemId]: { language: nextLang, code: nextCode }
        }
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
        errorMessage: 'Offline coding interview draft saved locally; live server sandbox unavailable.'
      });
      setSubmitting(false);
      return;
    }

    try {
      const res = await codingApi.updateInterview(session.sessionId, {
        submitProblemId: activeProblemMeta.problemId,
        submitLanguage: currentDraft.language,
        submitCode: currentDraft.code,
        elapsedSeconds
      });
      if (res?.session) {
        setSession(res.session);
        saveActiveCodingInterview(res.session);
        setLatestFeedback(res.latestSubmission || null);
        if (
          res.latestSubmission?.status === 'Accepted' &&
          res.latestSubmission?.isVerifiedExecution &&
          onSolvedRefresh
        ) {
          onSolvedRefresh();
        }
      }
    } catch (err) {
      setLatestFeedback({
        status: 'Execution Unavailable',
        errorMessage: err.message || 'Could not submit solution to server.'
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
          elapsedSeconds
        });
        if (res?.session) {
          saveActiveCodingInterview(res.session);
          setRecoverable(res.session);
          setSession(null);
          return;
        }
      } catch {
        // Fallback below preserves local recovery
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
          elapsedSeconds
        });
        if (res?.session) {
          clearActiveCodingInterview();
          setSession(res.session);
          setHistory((prev) => [
            res.session,
            ...prev.filter((x) => x.sessionId !== res.session.sessionId)
          ]);
          return;
        }
      } catch {
        // Fallback below preserves session completion locally
      }
    }
    clearActiveCodingInterview();
    setSession((prev) => ({
      ...prev,
      status: 'completed',
      completedAt: new Date().toISOString()
    }));
  };

  // ==================== COMPLETED SESSION REPORT ====================
  if (session?.status === 'completed') {
    const subs = session.submissionsByProblem || {};
    const totalProblemsCount = session.problems?.length || 0;
    const submittedCount = Object.keys(subs).length;

    return (
      <div className="surface-card cd-workspace-stack">
        <div className="cd-interview-bar">
          <div>
            <span className="cd-pill cd-pill--success" style={{ marginBottom: 'var(--space-2)' }}>
              <Award size={14} aria-hidden="true" /> Timed Coding Interview Completed
            </span>
            <h2 className="cd-problem-title">
              Role: {session.targetRoleId?.toUpperCase()} · {totalProblemsCount} Problems
            </h2>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div className="kpi-value" style={{ color: 'var(--accent-primary)' }}>
              {session.finalScore ?? 0}%
            </div>
            <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-secondary)' }}>
              Verified Score ({submittedCount}/{totalProblemsCount} submitted)
            </div>
          </div>
        </div>

        <div className="cd-sub-list">
          {(session.problems || []).map((prob, idx) => {
            const sub = subs[prob.problemId];
            return (
              <div key={prob.problemId} className="cd-sub-row">
                <div className="cd-sub-row-top">
                  <strong>
                    Problem {idx + 1}: {prob.title} ({prob.difficulty?.toUpperCase()})
                  </strong>
                  <span
                    className={`cd-pill ${
                      sub?.status === 'Accepted'
                        ? 'cd-pill--success'
                        : sub
                          ? 'cd-pill--warning'
                          : ''
                    }`}
                  >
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
            className="btn-primary"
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
    const totalSeconds = (session.durationMinutes || 45) * 60;
    const remaining = Math.max(0, totalSeconds - elapsedSeconds);
    const submittedInRound = Object.keys(session.submissionsByProblem || {}).length;
    const roundTotal = session.problems?.length || 1;
    const roundProgressPct = Math.round((submittedInRound / roundTotal) * 100);

    return (
      <div className="cd-workspace-stack">
        <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <div className="cd-interview-bar">
            <div className="cd-header-actions" role="tablist" aria-label="Interview problems">
              {(session.problems || []).map((prob, idx) => {
                const sub = session.submissionsByProblem?.[prob.problemId];
                const isCurrent = idx === activeProbIdx;
                return (
                  <button
                    key={prob.problemId}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    className={`tab-btn${isCurrent ? ' active' : ''}`}
                    style={{ border: '1px solid var(--border-color)' }}
                    onClick={() => {
                      setActiveProbIdx(idx);
                      setLatestFeedback(null);
                    }}
                  >
                    {sub?.status === 'Accepted' && (
                      <CheckCircle2 size={13} style={{ color: 'var(--status-success-text)' }} aria-hidden="true" />
                    )}
                    <span>
                      P{idx + 1}: {prob.title.length > 20 ? `${prob.title.slice(0, 18)}…` : prob.title}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="cd-header-actions">
              <span
                className={`cd-timer-pill${remaining < 300 ? ' cd-timer-pill--urgent' : ''}`}
                role="status"
                aria-live="off"
              >
                {remaining === 0 ? <AlertTriangle size={14} aria-hidden="true" /> : <Clock size={14} aria-hidden="true" />}
                <span>{remaining === 0 ? 'Time Up (00:00)' : `Remaining: ${formatClock(remaining)}`}</span>
              </span>

              <button type="button" className="btn-secondary" onClick={handlePause}>
                <PauseCircle size={15} aria-hidden="true" /> Pause
              </button>

              <button type="button" className="btn-primary" onClick={handleComplete}>
                <Flag size={15} aria-hidden="true" /> Finish Interview
              </button>
            </div>
          </div>

          <ProgressBar
            progress={roundProgressPct}
            height={7}
            ariaLabel={`Problems submitted in timed round: ${submittedInRound} of ${roundTotal}`}
          />
        </div>

        {/* Mobile Switcher inside Active Interview */}
        <div className="tab-strip cd-mobile-switcher" role="tablist" aria-label="Interview workspace panes">
          <button
            type="button"
            role="tab"
            aria-selected={mobilePane === 'problem'}
            className={`tab-btn${mobilePane === 'problem' ? ' active' : ''}`}
            onClick={() => setMobilePane('problem')}
          >
            Problem Statement
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobilePane === 'editor'}
            className={`tab-btn${mobilePane === 'editor' ? ' active' : ''}`}
            onClick={() => setMobilePane('editor')}
          >
            Code &amp; Submit
          </button>
        </div>

        <div className="cd-split-panes">
          <section
            className={`cd-pane${mobilePane !== 'problem' ? ' cd-pane--mobile-hidden' : ''}`}
            aria-label="Timed interview problem details"
          >
            <div className="cd-problem-title-row">
              <h3 className="cd-problem-title">{fullProblem.title}</h3>
              <DifficultyBadge difficulty={fullProblem.difficulty} />
            </div>

            <p className="cd-desc-text">{fullProblem.description}</p>

            {Array.isArray(fullProblem.examples) && fullProblem.examples.length > 0 ? (
              fullProblem.examples.map((ex, i) => (
                <div key={i} className="cd-spec-box">
                  <div className="cd-spec-title">Example {i + 1}</div>
                  <pre className="cd-mono-pre">Input: {ex.input}</pre>
                  <pre className="cd-mono-pre">Output: {ex.output}</pre>
                </div>
              ))
            ) : fullProblem.example ? (
              <div className="cd-spec-box">
                <div className="cd-spec-title">Example</div>
                <pre className="cd-mono-pre">{fullProblem.example}</pre>
              </div>
            ) : null}

            <div className="cd-spec-box">
              <div className="cd-spec-title">Constraints</div>
              <pre className="cd-mono-pre">{fullProblem.constraints}</pre>
            </div>
          </section>

          <section
            className={`cd-pane${mobilePane !== 'editor' ? ' cd-pane--mobile-hidden' : ''}`}
            aria-label="Timed interview code editor"
          >
            <CodeEditorPane
              language={currentDraft.language}
              supportedLanguages={fullProblem.supportedLanguages}
              onLanguageChange={(nextLang) =>
                updateLocalDraft(
                  activeProblemMeta.problemId,
                  nextLang,
                  fullProblem.starterCode?.[nextLang] || currentDraft.code
                )
              }
              code={currentDraft.code}
              onCodeChange={(val) =>
                updateLocalDraft(activeProblemMeta.problemId, currentDraft.language, val)
              }
              onResetTemplate={() =>
                updateLocalDraft(
                  activeProblemMeta.problemId,
                  currentDraft.language,
                  fullProblem.starterCode?.[currentDraft.language] || ''
                )
              }
              onRunShortcut={handleSubmitProblem}
            />

            <div className="cd-run-bar">
              <span className="cd-run-hint">Drafts auto-save locally while navigating problems.</span>
              <button
                type="button"
                className="btn-primary"
                onClick={handleSubmitProblem}
                disabled={submitting}
              >
                {submitting ? (
                  <Loader2 size={15} className="cd-spin" aria-hidden="true" />
                ) : (
                  <Send size={15} aria-hidden="true" />
                )}
                <span>{submitting ? 'Submitting...' : 'Submit Problem Solution'}</span>
              </button>
            </div>

            {latestFeedback && (
              <div
                className={`status-banner ${
                  latestFeedback.status === 'Accepted'
                    ? 'status-banner--success'
                    : 'status-banner--warning'
                }`}
                role="status"
                aria-live="polite"
              >
                <div>
                  <strong>Verdict: {latestFeedback.status}</strong>
                  {latestFeedback.errorMessage && (
                    <div style={{ marginTop: '0.25rem' }}>{latestFeedback.errorMessage}</div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  // ==================== TIMED CODING INTERVIEW SETUP ====================
  return (
    <div className="cd-workspace-stack">
      {recoverable && (
        <div className="status-banner status-banner--info">
          <div className="cd-interview-bar" style={{ width: '100%' }}>
            <div>
              <strong>Paused Coding Interview Ready</strong>
              <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-secondary)' }}>
                Role: {recoverable.targetRoleId?.toUpperCase()} · {recoverable.problems?.length || 0} problems
              </div>
            </div>
            <div className="cd-header-actions">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  clearActiveCodingInterview();
                  setRecoverable(null);
                }}
              >
                <Trash2 size={14} aria-hidden="true" /> Discard
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={async () => {
                  if (!recoverable.offlineOnly) {
                    try {
                      const res = await codingApi.updateInterview(recoverable.sessionId, {
                        status: 'in_progress'
                      });
                      if (res?.session) {
                        setElapsedSeconds(res.session.elapsedSeconds || 0);
                        setSession(res.session);
                        setRecoverable(null);
                        return;
                      }
                    } catch {
                      // Fallback below resumes locally
                    }
                  }
                  setElapsedSeconds(recoverable.elapsedSeconds || 0);
                  setSession({ ...recoverable, status: 'in_progress' });
                  setRecoverable(null);
                }}
              >
                <Play size={14} aria-hidden="true" /> Resume Timed Interview
              </button>
            </div>
          </div>
        </div>
      )}

      <section className="surface-card cd-workspace-stack" aria-labelledby="cd-interview-setup-title">
        <div>
          <h2 id="cd-interview-setup-title" className="cd-problem-title">
            Start Timed Coding Interview
          </h2>
          <p className="cd-desc-text" style={{ fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)' }}>
            Practice under interview time pressure with server-tracked problem selection, draft recovery, and final scoring.
          </p>
        </div>

        <div className="cd-setup-grid">
          <div className="form-field">
            <label htmlFor="cd-int-role">Target Role</label>
            <select
              id="cd-int-role"
              className="form-select"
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

          <div className="form-field">
            <label htmlFor="cd-int-diff">Difficulty</label>
            <select
              id="cd-int-diff"
              className="form-select"
              value={config.difficulty}
              onChange={(e) => setConfig((c) => ({ ...c, difficulty: e.target.value }))}
            >
              <option value="all">Mixed Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="cd-int-count">Number of Problems</label>
            <select
              id="cd-int-count"
              className="form-select"
              value={config.problemCount}
              onChange={(e) => setConfig((c) => ({ ...c, problemCount: Number(e.target.value) }))}
            >
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n} Problem{n > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="cd-int-duration">Time Limit</label>
            <select
              id="cd-int-duration"
              className="form-select"
              value={config.durationMinutes}
              onChange={(e) => setConfig((c) => ({ ...c, durationMinutes: Number(e.target.value) }))}
            >
              {[30, 45, 60, 90].map((m) => (
                <option key={m} value={m}>
                  {m} Minutes
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={handleStart}
            disabled={starting}
          >
            {starting ? (
              <Loader2 size={15} className="cd-spin" aria-hidden="true" />
            ) : (
              <Play size={15} aria-hidden="true" />
            )}
            <span>{starting ? 'Starting Session...' : 'Start Timed Coding Round'}</span>
          </button>
        </div>
      </section>

      <section className="surface-card cd-workspace-stack" aria-labelledby="cd-int-history-title">
        <h3 id="cd-int-history-title" className="cd-catalog-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
          <History size={16} aria-hidden="true" /> Recent Coding Interview Sessions
        </h3>

        {loadingHistory ? (
          <div className="cd-sub-row">Loading coding interview history...</div>
        ) : history.length === 0 ? (
          <p className="cd-desc-text" style={{ fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)' }}>
            No timed coding interview rounds recorded yet.
          </p>
        ) : (
          <div className="cd-sub-list">
            {history.map((h) => (
              <div key={h.sessionId} className="cd-sub-row">
                <div className="cd-sub-row-top">
                  <strong>
                    {h.targetRoleId?.toUpperCase()} · {h.status}
                  </strong>
                  <span className={`cd-pill ${h.status === 'completed' ? 'cd-pill--info' : ''}`}>
                    {h.status === 'completed'
                      ? `${h.finalScore ?? 0}% verified score`
                      : `${h.problemCount} problems`}
                  </span>
                </div>
                <div className="cd-sub-row-meta">
                  {new Date(h.updatedAt || h.startedAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
