import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Send,
  CheckCircle2,
  BookOpen,
  History,
  Lightbulb,
  Loader2,
  ShieldAlert,
  Lock,
  Bookmark,
  Search
} from 'lucide-react';
import { codingApi } from '../../services/api';
import { codingProblemsData } from '../../data/codingProblems';
import { getCodingDraft, saveCodingDraft } from '../../utils/storage';
import DifficultyBadge from '../common/DifficultyBadge';
import CodeEditorPane from './CodeEditorPane';
import CodingExecutionPanel from './CodingExecutionPanel';

function getStatusPillClass(status) {
  if (status === 'Accepted' || status === 'Passed') return 'cd-pill--success';
  if (status === 'Execution Unavailable') return 'cd-pill--warning';
  return 'cd-pill--danger';
}

export default function CodingWorkspace({
  initialProblemId = null,
  solvedIds = [],
  forReviewIds = [],
  onProgressRefresh
}) {
  const [problems, setProblems] = useState(codingProblemsData);
  const [selectedId, setSelectedId] = useState(
    initialProblemId || codingProblemsData[0]?.id || 'code_1'
  );
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [sandboxStatus, setSandboxStatus] = useState({ available: false, mode: 'unavailable' });

  const [leftTab, setLeftTab] = useState('description'); // description | submissions
  const [mobilePane, setMobilePane] = useState('problem'); // problem | editor
  const [showSolution, setShowSolution] = useState(false);

  const [submissions, setSubmissions] = useState([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [execOutput, setExecOutput] = useState(null);
  const [aiReview, setAiReview] = useState(null);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [offlineBanner, setOfflineBanner] = useState(false);

  const eventIdRef = useRef(null);

  useEffect(() => {
    if (initialProblemId) {
      setSelectedId(initialProblemId);
    }
  }, [initialProblemId]);

  const activeProblem =
    problems.find((p) => p.id === selectedId) || problems[0] || codingProblemsData[0];

  const sidebarProblems = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return problems;
    return problems.filter((p) =>
      [p.title, p.subject, ...(p.tags || [])].join(' ').toLowerCase().includes(q)
    );
  }, [problems, sidebarSearch]);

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
    let active = true;
    const saved = getCodingDraft(activeProblem.id, language);
    const starter = activeProblem.starterCode?.[language] || '';
    setCode(saved !== null ? saved : starter);
    setExecOutput(null);
    setAiReview(null);
    setShowSolution(false);
    eventIdRef.current = null;
    setLoadingSubmissions(true);

    codingApi
      .getProblemDetail(activeProblem.id)
      .then((res) => {
        if (!active) return;
        if (Array.isArray(res?.submissions)) {
          setSubmissions(res.submissions);
        } else {
          setSubmissions([]);
        }
        if (res?.sandboxStatus) {
          setSandboxStatus(res.sandboxStatus);
        }
      })
      .catch(() => {
        if (active) setSubmissions([]);
      })
      .finally(() => {
        if (active) setLoadingSubmissions(false);
      });

    return () => {
      active = false;
    };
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
        includeAiReview: false
      });
      setExecOutput(res?.result || null);
      setAiReview(res?.aiReview || null);
      setOfflineBanner(false);
    } catch {
      setOfflineBanner(true);
      setExecOutput({
        status: 'Execution Unavailable',
        executionMode: 'unavailable',
        isVerifiedExecution: false,
        sandboxAvailable: false,
        publicResults: [],
        errorMessage:
          'Offline or unauthenticated: connect to backend sandbox API to execute tests cleanly.'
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
        includeAiReview: true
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
          memoryKb: res.submission.memoryKb,
          errorMessage: res.submission.errorMessage
        });
        setAiReview(res.submission.aiReview || null);
        setSubmissions((prev) => [
          res.submission,
          ...prev.filter((s) => s.submissionId !== res.submission.submissionId)
        ]);
        eventIdRef.current = null;
        setOfflineBanner(false);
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
        errorMessage: 'Cannot reach backend submission evaluator while offline.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cd-workspace-stack">
      {/* Mobile Pane Switcher */}
      <div className="tab-strip cd-mobile-switcher" role="tablist" aria-label="Workspace view panes">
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
          Code &amp; Tests
        </button>
      </div>

      {/* Sandbox Status Notice */}
      {!sandboxStatus?.available && (
        <div className="status-banner status-banner--warning" role="status">
          <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          <div>
            <strong>Sandbox Execution Not Active:</strong> Untrusted submissions are never run directly on the Express host.{' '}
            {sandboxStatus?.setupInstructions ||
              'Configure Docker (CODE_EXECUTION_PROVIDER=docker & CODE_EXECUTION_DOCKER_ENABLED=true) or a remote sandbox URL to run verified test suites. Draft editing and advisory review remain active.'}
            {offlineBanner && ' (Currently in offline browser mode.)'}
          </div>
        </div>
      )}

      <div className="cd-ide-shell">
        {/* Problem Navigator Sidebar */}
        <aside className="cd-sidebar" aria-label="Coding Problem Selector">
          <div className="cd-sidebar-head">
            <span className="cd-sidebar-title">Problems ({problems.length})</span>
            <label htmlFor="cd-sidebar-search" className="sr-only">
              Filter problems
            </label>
            <div style={{ position: 'relative' }}>
              <Search
                size={14}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '9px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none'
                }}
              />
              <input
                id="cd-sidebar-search"
                type="search"
                className="form-input"
                style={{ minHeight: '34px', paddingLeft: '1.85rem', fontSize: 'var(--text-meta)' }}
                placeholder="Filter list..."
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="cd-prob-list">
            {sidebarProblems.map((prob) => {
              const solved = solvedIds.includes(prob.id);
              const inReview = forReviewIds.includes(prob.id);
              const active = activeProblem?.id === prob.id;
              const numIndex = problems.findIndex((x) => x.id === prob.id) + 1;
              return (
                <button
                  key={prob.id}
                  type="button"
                  className={`cd-prob-btn${active ? ' active' : ''}`}
                  aria-current={active ? 'true' : undefined}
                  onClick={() => setSelectedId(prob.id)}
                >
                  <div className="cd-prob-btn-top">
                    <span className="cd-prob-btn-title">
                      {numIndex}. {prob.title}
                    </span>
                    {solved ? (
                      <CheckCircle2
                        size={14}
                        style={{ color: 'var(--status-success-text)', flexShrink: 0 }}
                        aria-label="Solved"
                      />
                    ) : inReview ? (
                      <Bookmark
                        size={14}
                        style={{ color: 'var(--status-warning-text)', flexShrink: 0 }}
                        aria-label="Marked for review"
                      />
                    ) : null}
                  </div>
                  <div className="cd-prob-btn-meta">
                    <span>{prob.difficulty.toUpperCase()}</span>
                    <span aria-hidden="true">·</span>
                    <span>{prob.tags?.[0] || prob.subject}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Split Problem & Editor Workspace */}
        {activeProblem && (
          <div className="cd-split-panes">
            {/* Left Pane: Problem Details & Submission History */}
            <section
              className={`cd-pane${mobilePane !== 'problem' ? ' cd-pane--mobile-hidden' : ''}`}
              aria-label="Problem specification"
            >
              <div className="cd-problem-header">
                <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                  <div className="cd-problem-title-row">
                    <h2 className="cd-problem-title">{activeProblem.title}</h2>
                    <DifficultyBadge difficulty={activeProblem.difficulty} />
                    {solvedIds.includes(activeProblem.id) && (
                      <span className="cd-pill cd-pill--success">
                        <CheckCircle2 size={12} aria-hidden="true" /> Solved
                      </span>
                    )}
                    {forReviewIds.includes(activeProblem.id) && (
                      <span className="cd-pill cd-pill--warning">For Review</span>
                    )}
                  </div>

                  <div className="cd-tags-row">
                    <span className="cd-pill">{activeProblem.subject}</span>
                    {(activeProblem.tags || []).map((tag) => (
                      <span key={tag} className="cd-pill cd-pill--info">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {activeProblem.relatedTopicId && (
                  <Link to={`/topic/${activeProblem.relatedTopicId}`} className="cd-guide-link">
                    <BookOpen size={14} aria-hidden="true" /> Study Guide
                  </Link>
                )}
              </div>

              <div className="tab-strip" role="tablist" aria-label="Problem detail sections">
                <button
                  type="button"
                  role="tab"
                  aria-selected={leftTab === 'description'}
                  className={`tab-btn${leftTab === 'description' ? ' active' : ''}`}
                  onClick={() => setLeftTab('description')}
                >
                  Description
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={leftTab === 'submissions'}
                  className={`tab-btn${leftTab === 'submissions' ? ' active' : ''}`}
                  onClick={() => setLeftTab('submissions')}
                >
                  <History size={14} aria-hidden="true" /> Submissions ({submissions.length})
                </button>
              </div>

              {leftTab === 'description' ? (
                <div className="cd-workspace-stack">
                  <p className="cd-desc-text">{activeProblem.description}</p>

                  {activeProblem.inputFormat && (
                    <div className="cd-spec-box">
                      <div>
                        <strong>Input Format:</strong> {activeProblem.inputFormat}
                      </div>
                      <div>
                        <strong>Output Format:</strong> {activeProblem.outputFormat}
                      </div>
                    </div>
                  )}

                  {(activeProblem.examples || []).map((ex, i) => (
                    <div key={i} className="cd-spec-box">
                      <div className="cd-spec-title">Example {i + 1}</div>
                      <pre className="cd-mono-pre">Input: {ex.input}</pre>
                      <pre className="cd-mono-pre">Output: {ex.output}</pre>
                      {ex.explanation && (
                        <div style={{ color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                          {ex.explanation}
                        </div>
                      )}
                    </div>
                  ))}

                  <div className="cd-spec-box">
                    <div className="cd-spec-title">Constraints &amp; Target Complexity</div>
                    <pre className="cd-mono-pre">{activeProblem.constraints}</pre>
                    {activeProblem.expectedComplexity && (
                      <div className="cd-complexity-note">
                        Target Time: {activeProblem.expectedComplexity.time} · Space:{' '}
                        {activeProblem.expectedComplexity.space}
                      </div>
                    )}
                  </div>

                  {Array.isArray(activeProblem.hints) && activeProblem.hints.length > 0 && (
                    <details className="cd-disclosure">
                      <summary>
                        <Lightbulb size={15} aria-hidden="true" />
                        <span>Progressive Hints ({activeProblem.hints.length})</span>
                      </summary>
                      <ul className="cd-hint-list">
                        {activeProblem.hints.map((hint, idx) => (
                          <li key={idx}>{hint}</li>
                        ))}
                      </ul>
                    </details>
                  )}

                  <details
                    className="cd-disclosure"
                    open={showSolution}
                    onToggle={(e) => setShowSolution(e.currentTarget.open)}
                  >
                    <summary>
                      <span>View Reference Approach &amp; Solution</span>
                    </summary>
                    <div style={{ marginTop: 'var(--space-3)' }}>
                      <p className="cd-desc-text" style={{ fontSize: 'var(--text-supporting)' }}>
                        {activeProblem.expectedApproach}
                      </p>
                      <pre className="cd-code-block">{activeProblem.solution}</pre>
                    </div>
                  </details>
                </div>
              ) : (
                <div className="cd-sub-list">
                  {loadingSubmissions ? (
                    <div className="cd-sub-row">Loading recorded submissions...</div>
                  ) : submissions.length === 0 ? (
                    <p className="cd-desc-text" style={{ fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)' }}>
                      No recorded submissions for this problem yet. Run or submit a solution to view execution history.
                    </p>
                  ) : (
                    submissions.map((sub) => (
                      <div key={sub.submissionId} className="cd-sub-row">
                        <div className="cd-sub-row-top">
                          <span className={`cd-pill ${getStatusPillClass(sub.status)}`}>
                            {sub.status}
                          </span>
                          <span className="cd-sub-row-meta">
                            {sub.language?.toUpperCase()} · {sub.runtimeMs || 0} ms ·{' '}
                            {sub.isVerifiedExecution ? 'Verified' : sub.executionMode}
                          </span>
                        </div>
                        <div className="cd-sub-row-meta">
                          {new Date(sub.createdAt).toLocaleString()} · Passed {sub.totalPassed ?? 0}/
                          {sub.totalTests ?? 0} tests
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>

            {/* Right Pane: Code Editor, Controls & Test Results */}
            <section
              className={`cd-pane${mobilePane !== 'editor' ? ' cd-pane--mobile-hidden' : ''}`}
              aria-label="Code editor and execution results"
            >
              <CodeEditorPane
                language={language}
                onLanguageChange={setLanguage}
                supportedLanguages={activeProblem.supportedLanguages}
                code={code}
                onCodeChange={handleCodeChange}
                onResetTemplate={handleResetTemplate}
                onRunShortcut={handleRunCode}
              />

              <div className="cd-run-bar">
                <span className="cd-run-hint">
                  <Lock size={13} aria-hidden="true" />
                  <span>
                    {activeProblem.publicTestCases?.length || 0} public +{' '}
                    {activeProblem.hiddenTestCount ?? 2} hidden tests · Ctrl+Enter runs
                  </span>
                </span>

                <div className="cd-run-buttons">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleRunCode}
                    disabled={running || submitting}
                  >
                    {running ? (
                      <Loader2 size={15} className="cd-spin" aria-hidden="true" />
                    ) : (
                      <Play size={15} aria-hidden="true" />
                    )}
                    <span>{running ? 'Running...' : 'Run Code'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleSubmitSolution}
                    disabled={running || submitting}
                  >
                    {submitting ? (
                      <Loader2 size={15} className="cd-spin" aria-hidden="true" />
                    ) : (
                      <Send size={15} aria-hidden="true" />
                    )}
                    <span>{submitting ? 'Submitting...' : 'Submit Solution'}</span>
                  </button>
                </div>
              </div>

              <CodingExecutionPanel
                publicTestCases={activeProblem.publicTestCases || []}
                hiddenTestCount={activeProblem.hiddenTestCount ?? 2}
                execOutput={execOutput}
                aiReview={aiReview}
              />
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
