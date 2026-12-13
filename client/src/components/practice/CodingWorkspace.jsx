import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Send,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  BookOpen,
  History,
  Sparkles,
  Bot,
  Clock,
  Lightbulb,
  Loader2,
  ShieldAlert,
  Lock,
} from 'lucide-react';
import { codingApi } from '../../services/api';
import { codingProblemsData } from '../../data/codingProblems';
import { getCodingDraft, saveCodingDraft } from '../../utils/storage';
import DifficultyBadge from '../common/DifficultyBadge';
import CodeEditorPane from './CodeEditorPane';

export default function CodingWorkspace({
  solvedIds = [],
  forReviewIds = [],
  onProgressRefresh,
}) {
  const [problems, setProblems] = useState(codingProblemsData);
  const [selectedId, setSelectedId] = useState(codingProblemsData[0]?.id || 'code_1');
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [sandboxStatus, setSandboxStatus] = useState({ available: false, mode: 'unavailable' });

  const [leftTab, setLeftTab] = useState('description'); // description | submissions
  const [mobilePane, setMobilePane] = useState('problem'); // problem | editor
  const [showSolution, setShowSolution] = useState(false);

  const [submissions, setSubmissions] = useState([]);
  const [execOutput, setExecOutput] = useState(null);
  const [aiReview, setAiReview] = useState(null);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [offlineBanner, setOfflineBanner] = useState(false);

  const eventIdRef = useRef(null);

  const activeProblem =
    problems.find((p) => p.id === selectedId) || problems[0] || codingProblemsData[0];

  // Fetch public problem metadata + sandbox status once
  useEffect(() => {
    let active = true;
    codingApi
      .listProblems()
      .then((res) => {
        if (!active) return;
        if (Array.isArray(res?.problems) && res.problems.length > 0) {
          setProblems(res.problems);
        }
        if (res?.sandboxStatus) {
          setSandboxStatus(res.sandboxStatus);
        }
        setOfflineBanner(false);
      })
      .catch(() => {
        if (active) setOfflineBanner(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load draft or starter template + problem submission history on selection change
  useEffect(() => {
    if (!activeProblem) return;
    const saved = getCodingDraft(activeProblem.id, language);
    const starter = activeProblem.starterCode?.[language] || '';
    setCode(saved !== null ? saved : starter);
    setExecOutput(null);
    setAiReview(null);
    setShowSolution(false);
    eventIdRef.current = null;

    codingApi
      .getProblemDetail(activeProblem.id)
      .then((res) => {
        if (Array.isArray(res?.submissions)) {
          setSubmissions(res.submissions);
        }
        if (res?.sandboxStatus) {
          setSandboxStatus(res.sandboxStatus);
        }
      })
      .catch(() => {
        setSubmissions([]);
      });
  }, [activeProblem?.id, language]);

  const handleCodeChange = (nextCode) => {
    setCode(nextCode);
    if (activeProblem) {
      saveCodingDraft(activeProblem.id, language, nextCode);
    }
    eventIdRef.current = null;
  };

  const handleResetTemplate = () => {
    if (!activeProblem) return;
    const starter = activeProblem.starterCode?.[language] || '';
    setCode(starter);
    saveCodingDraft(activeProblem.id, language, starter);
    eventIdRef.current = null;
  };

  const handleRunCode = async () => {
    if (!activeProblem || running || submitting) return;
    setRunning(true);
    setMobilePane('editor');
    try {
      const res = await codingApi.executeCode({
        problemId: activeProblem.id,
        language,
        sourceCode: code,
        includeAiReview: false,
      });
      setExecOutput(res?.result || null);
      setAiReview(res?.aiReview || null);
    } catch {
      setOfflineBanner(true);
      setExecOutput({
        status: 'Execution Unavailable',
        executionMode: 'unavailable',
        isVerifiedExecution: false,
        sandboxAvailable: false,
        publicResults: [],
        errorMessage:
          'Offline or unauthenticated: connect to backend sandbox API to execute tests cleanly.',
      });
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitSolution = async () => {
    if (!activeProblem || running || submitting) return;
    setSubmitting(true);
    setMobilePane('editor');
    if (!eventIdRef.current) {
      eventIdRef.current = `csub_${activeProblem.id}_${Date.now()}`;
    }

    try {
      const res = await codingApi.submitSolution({
        problemId: activeProblem.id,
        language,
        sourceCode: code,
        submissionEventId: eventIdRef.current,
        includeAiReview: true,
      });
      if (res?.submission) {
        setExecOutput({
          status: res.submission.status,
          executionMode: res.submission.executionMode,
          isVerifiedExecution: res.submission.isVerifiedExecution,
          publicResults: res.submission.publicResults || [],
          hiddenPassed: res.submission.hiddenPassed,
          hiddenTotal: res.submission.hiddenTotal,
          totalPassed: res.submission.totalPassed,
          totalTests: res.submission.totalTests,
          runtimeMs: res.submission.runtimeMs,
          errorMessage: res.submission.errorMessage,
        });
        setAiReview(res.submission.aiReview || null);
        setSubmissions((prev) => [res.submission, ...prev.filter((s) => s.submissionId !== res.submission.submissionId)]);
        eventIdRef.current = null;
        if (res.markedSolved && onProgressRefresh) {
          onProgressRefresh();
        }
      }
    } catch {
      setOfflineBanner(true);
      setExecOutput({
        status: 'Execution Unavailable',
        executionMode: 'unavailable',
        isVerifiedExecution: false,
        publicResults: [],
        errorMessage: 'Cannot reach backend submission evaluator while offline.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const statusTone = (status) => {
    if (status === 'Accepted' || status === 'Passed') return 'success';
    if (status === 'Execution Unavailable') return 'warning';
    return 'error';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Mobile Pane Toggle */}
      <div className="coding-mobile-switcher">
        <button
          type="button"
          className={`coding-tab-btn ${mobilePane === 'problem' ? 'active' : ''}`}
          style={{ border: '1px solid var(--border-color)', flex: 1 }}
          onClick={() => setMobilePane('problem')}
        >
          Problem Statement
        </button>
        <button
          type="button"
          className={`coding-tab-btn ${mobilePane === 'editor' ? 'active' : ''}`}
          style={{ border: '1px solid var(--border-color)', flex: 1 }}
          onClick={() => setMobilePane('editor')}
        >
          Code Editor & Results
        </button>
      </div>

      {/* Sandbox Status Notice */}
      {!sandboxStatus?.available && (
        <div className="coding-banner warning">
          <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>Sandbox Execution Not Active:</strong> Untrusted submissions are never run directly on the Express host.{' '}
            {sandboxStatus?.setupInstructions ||
              'Configure Docker (CODE_EXECUTION_PROVIDER=docker & CODE_EXECUTION_DOCKER_ENABLED=true) or a remote sandbox URL to run verified test suites. Draft editing and advisory AI/rule-based review remain active.'}
            {offlineBanner && ' (Currently in offline browser mode.)'}
          </div>
        </div>
      )}

      <div className="coding-ide-shell">
        {/* Left Problem Selector */}
        <aside className="coding-sidebar" aria-label="Coding Problem List">
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', padding: '0 0.25rem' }}>
            Problems ({problems.length})
          </div>
          {problems.map((p, idx) => {
            const solved = solvedIds.includes(p.id);
            const active = activeProblem?.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                className={`coding-prob-nav-btn ${active ? 'active' : ''}`}
                onClick={() => setSelectedId(p.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {idx + 1}. {p.title}
                  </span>
                  {solved && <CheckCircle2 size={14} color="#34d399" />}
                </div>
                <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                  <span>{p.difficulty.toUpperCase()}</span>
                  <span>•</span>
                  <span>{p.tags?.[0] || p.subject}</span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Split Panel Workspace */}
        {activeProblem && (
          <div className="coding-split-panes">
            {/* Problem Detail & Submissions History Pane */}
            <section className={`coding-pane ${mobilePane !== 'problem' ? 'hidden-mobile' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                    <h2 style={{ fontSize: '1.25rem', margin: 0 }}>{activeProblem.title}</h2>
                    <DifficultyBadge difficulty={activeProblem.difficulty} />
                    {solvedIds.includes(activeProblem.id) && (
                      <span className="badge badge-easy">Solved ✓</span>
                    )}
                    {forReviewIds.includes(activeProblem.id) && (
                      <span className="badge badge-medium">For Review</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    {(activeProblem.tags || []).map((t) => (
                      <span
                        key={t}
                        style={{
                          fontSize: '0.74rem',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '999px',
                          background: 'rgba(99, 102, 241, 0.14)',
                          color: '#a5b4fc',
                          fontWeight: 600,
                        }}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {activeProblem.relatedTopicId && (
                  <Link
                    to={`/topic/${activeProblem.relatedTopicId}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                    }}
                  >
                    <BookOpen size={14} /> Study Guide
                  </Link>
                )}
              </div>

              <div className="coding-mode-tabs" style={{ width: 'fit-content' }}>
                <button
                  type="button"
                  className={`coding-tab-btn ${leftTab === 'description' ? 'active' : ''}`}
                  onClick={() => setLeftTab('description')}
                >
                  Description
                </button>
                <button
                  type="button"
                  className={`coding-tab-btn ${leftTab === 'submissions' ? 'active' : ''}`}
                  onClick={() => setLeftTab('submissions')}
                >
                  <History size={14} /> History ({submissions.length})
                </button>
              </div>

              {leftTab === 'description' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                  <p style={{ fontSize: '0.92rem', lineHeight: 1.65 }}>{activeProblem.description}</p>

                  {activeProblem.inputFormat && (
                    <div style={{ background: 'var(--bg-primary)', padding: '0.75rem', borderRadius: '10px', fontSize: '0.83rem' }}>
                      <div><strong>Input Format:</strong> {activeProblem.inputFormat}</div>
                      <div style={{ marginTop: '0.25rem' }}><strong>Output Format:</strong> {activeProblem.outputFormat}</div>
                    </div>
                  )}

                  {(activeProblem.examples || []).map((ex, i) => (
                    <div
                      key={i}
                      style={{
                        background: 'var(--bg-primary)',
                        padding: '0.75rem',
                        borderRadius: '10px',
                        fontSize: '0.82rem',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      <div style={{ fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Example {i + 1}</div>
                      <div>Input: {ex.input}</div>
                      <div>Output: {ex.output}</div>
                      {ex.explanation && (
                        <div style={{ fontFamily: 'var(--font-sans)', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                          {ex.explanation}
                        </div>
                      )}
                    </div>
                  ))}

                  <div style={{ background: 'var(--bg-primary)', padding: '0.75rem', borderRadius: '10px', fontSize: '0.82rem' }}>
                    <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Constraints & Target Complexity</div>
                    <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--font-mono)', margin: 0 }}>
                      {activeProblem.constraints}
                    </pre>
                    {activeProblem.expectedComplexity && (
                      <div style={{ marginTop: '0.45rem', color: '#34d399', fontWeight: 600 }}>
                        Target Time: {activeProblem.expectedComplexity.time} • Space: {activeProblem.expectedComplexity.space}
                      </div>
                    )}
                  </div>

                  {activeProblem.hints?.length > 0 && (
                    <details>
                      <summary style={{ cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-primary)' }}>
                        <Lightbulb size={14} style={{ verticalAlign: 'middle' }} /> Progressive Hints ({activeProblem.hints.length})
                      </summary>
                      <ul style={{ marginTop: '0.5rem', paddingLeft: '1.2rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        {activeProblem.hints.map((h, i) => (
                          <li key={i} style={{ marginBottom: '0.3rem' }}>{h}</li>
                        ))}
                      </ul>
                    </details>
                  )}

                  <details open={showSolution} onToggle={(e) => setShowSolution(e.currentTarget.open)}>
                    <summary style={{ cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-primary)' }}>
                      View Reference Approach & Solution
                    </summary>
                    <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <p style={{ fontSize: '0.85rem' }}>{activeProblem.expectedApproach}</p>
                      <pre
                        style={{
                          padding: '0.75rem',
                          borderRadius: '10px',
                          background: 'var(--bg-code, #0d1117)',
                          color: 'var(--text-code, #f1f5f9)',
                          fontSize: '0.8rem',
                          overflowX: 'auto',
                        }}
                      >
                        {activeProblem.solution}
                      </pre>
                    </div>
                  </details>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {submissions.length === 0 ? (
                    <p style={{ fontSize: '0.86rem' }}>No recorded submissions for this problem yet.</p>
                  ) : (
                    submissions.map((s) => (
                      <div key={s.submissionId} className="coding-test-row">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                          <strong>{s.status}</strong>
                          <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                            {s.language.toUpperCase()} • {s.runtimeMs || 0} ms •{' '}
                            {s.isVerifiedExecution ? 'Verified' : s.executionMode}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {new Date(s.createdAt).toLocaleString()} • Public+Hidden Passed: {s.totalPassed}/{s.totalTests}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>

            {/* Right Pane: Code Editor + Action Controls + Results + Advisory Review */}
            <section className={`coding-pane ${mobilePane !== 'editor' ? 'hidden-mobile' : ''}`}>
              <CodeEditorPane
                language={language}
                onLanguageChange={setLanguage}
                code={code}
                onCodeChange={handleCodeChange}
                onResetTemplate={handleResetTemplate}
                onRunShortcut={handleRunCode}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Lock size={13} /> {activeProblem.publicTestCases?.length || 0} public +{' '}
                  {activeProblem.hiddenTestCount ?? 2} hidden server tests • Ctrl+Enter to run
                </span>

                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleRunCode}
                    disabled={running || submitting}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.55rem 1rem',
                      borderRadius: '10px',
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      fontWeight: 600,
                      fontSize: '0.86rem',
                    }}
                  >
                    {running ? <Loader2 size={15} className="spin" /> : <Play size={15} />}
                    {running ? 'Running...' : 'Run Code'}
                  </button>

                  <button
                    type="button"
                    onClick={handleSubmitSolution}
                    disabled={running || submitting}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.55rem 1.15rem',
                      borderRadius: '10px',
                      background: 'var(--accent-primary)',
                      color: '#ffffff',
                      fontWeight: 600,
                      fontSize: '0.86rem',
                    }}
                  >
                    {submitting ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
                    {submitting ? 'Submitting...' : 'Submit Solution'}
                  </button>
                </div>
              </div>

              {/* Execution Result Verdict */}
              {execOutput && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <div className={`coding-banner ${statusTone(execOutput.status)}`}>
                    {execOutput.status === 'Accepted' ? (
                      <CheckCircle2 size={18} />
                    ) : execOutput.status === 'Execution Unavailable' ? (
                      <AlertTriangle size={18} />
                    ) : (
                      <XCircle size={18} />
                    )}
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                        <strong>Verdict: {execOutput.status}</strong>
                        <span style={{ fontSize: '0.78rem' }}>
                          {execOutput.isVerifiedExecution ? 'Verified Sandbox' : execOutput.executionMode}
                          {execOutput.runtimeMs ? ` • ${execOutput.runtimeMs} ms` : ''}
                        </span>
                      </div>
                      {execOutput.errorMessage && (
                        <div style={{ marginTop: '0.3rem', fontSize: '0.8rem' }}>{execOutput.errorMessage}</div>
                      )}
                      {typeof execOutput.hiddenTotal === 'number' && execOutput.hiddenTotal > 0 && (
                        <div style={{ marginTop: '0.25rem', fontSize: '0.78rem' }}>
                          Hidden Server Tests Passed: {execOutput.hiddenPassed} / {execOutput.hiddenTotal} (inputs hidden)
                        </div>
                      )}
                    </div>
                  </div>

                  {(execOutput.publicResults || []).map((tc, i) => (
                    <div key={tc.id || i} className="coding-test-row">
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                        <span>Public Test {i + 1}: {tc.status}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-secondary)' }}>
                          <Clock size={12} /> {tc.runtimeMs || 0} ms
                        </span>
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                        <div>Input: {tc.input}</div>
                        <div>Expected: {tc.expectedOutput}</div>
                        {tc.actualOutput && <div>Actual: {tc.actualOutput}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Advisory AI / Static Code Review */}
              {aiReview && (
                <div
                  style={{
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '12px',
                    padding: '0.9rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.45rem',
                    fontSize: '0.84rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      {aiReview.evaluationSource === 'ai_provider' ? <Sparkles size={15} color="#34d399" /> : <Bot size={15} color="#fbbf24" />}
                      Advisory Code Review ({aiReview.evaluationSource === 'ai_provider' ? 'AI Provider' : 'Rule-Based Heuristic'})
                    </strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Does not override test verdicts
                    </span>
                  </div>
                  <p style={{ margin: 0 }}>{aiReview.summary}</p>
                  <div style={{ color: 'var(--text-secondary)' }}>
                    <strong>Complexity Estimate:</strong> Time {aiReview.estimatedTimeComplexity} • Space {aiReview.estimatedSpaceComplexity} • Readability {aiReview.readabilityScore}/10
                  </div>
                  {aiReview.optimizationOpportunities?.length > 0 && (
                    <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--text-secondary)' }}>
                      {aiReview.optimizationOpportunities.map((opt, idx) => (
                        <li key={idx}>{opt}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
