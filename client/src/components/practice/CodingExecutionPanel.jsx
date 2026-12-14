import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Cpu,
  Sparkles,
  Bot,
  FlaskConical,
  Lock
} from 'lucide-react';

function getBannerVariant(status) {
  if (status === 'Accepted' || status === 'Passed') return 'success';
  if (status === 'Execution Unavailable') return 'warning';
  return 'danger';
}

function formatMemory(memoryKb) {
  if (!Number.isFinite(memoryKb) || memoryKb <= 0) return null;
  if (memoryKb >= 1024) {
    return `${(memoryKb / 1024).toFixed(1)} MB`;
  }
  return `${Math.round(memoryKb)} KB`;
}

export default function CodingExecutionPanel({
  publicTestCases = [],
  hiddenTestCount = 0,
  execOutput = null,
  aiReview = null
}) {
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);

  useEffect(() => {
    setSelectedCaseIdx(0);
  }, [publicTestCases.length, execOutput?.status]);

  const cases = Array.isArray(publicTestCases) ? publicTestCases : [];
  const activeSample = cases[selectedCaseIdx] || cases[0] || null;
  const activeResult =
    execOutput?.publicResults?.[selectedCaseIdx] ||
    (activeSample && Array.isArray(execOutput?.publicResults)
      ? execOutput.publicResults.find((r) => r.id === activeSample.id)
      : null);

  const memoryLabel = formatMemory(execOutput?.memoryKb);

  return (
    <div className="cd-results-panel">
      {/* Sample Test Cases Preview & Per-Case Output */}
      {cases.length > 0 && (
        <div>
          <div className="cd-verdict-top" style={{ marginBottom: 'var(--space-2)' }}>
            <span className="cd-spec-title" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', marginBottom: 0 }}>
              <FlaskConical size={13} aria-hidden="true" /> Public Sample Test Cases ({cases.length})
            </span>
            {hiddenTestCount > 0 && (
              <span className="cd-pill" title="Hidden test cases execute strictly on the backend">
                <Lock size={11} aria-hidden="true" /> +{hiddenTestCount} hidden on submit
              </span>
            )}
          </div>

          <div className="cd-test-case-tabs" role="tablist" aria-label="Sample test cases" style={{ marginBottom: 'var(--space-3)' }}>
            {cases.map((tc, idx) => {
              const resultItem = execOutput?.publicResults?.[idx];
              const isSelected = idx === selectedCaseIdx;
              return (
                <button
                  key={tc.id || idx}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`tab-btn${isSelected ? ' active' : ''}`}
                  style={{ border: '1px solid var(--border-color)' }}
                  onClick={() => setSelectedCaseIdx(idx)}
                >
                  {resultItem ? (
                    resultItem.passed ? (
                      <CheckCircle2 size={13} style={{ color: 'var(--status-success-text)' }} aria-hidden="true" />
                    ) : (
                      <XCircle size={13} style={{ color: 'var(--status-danger-text)' }} aria-hidden="true" />
                    )
                  ) : null}
                  <span>Case {idx + 1}</span>
                </button>
              );
            })}
          </div>

          {activeSample && (
            <div className="cd-test-row">
              <div className="cd-test-row-top">
                <strong>Sample Case {selectedCaseIdx + 1}</strong>
                {activeResult && (
                  <div className="cd-editor-group">
                    <span className={`cd-pill ${activeResult.passed ? 'cd-pill--success' : 'cd-pill--danger'}`}>
                      {activeResult.passed ? <CheckCircle2 size={12} aria-hidden="true" /> : <XCircle size={12} aria-hidden="true" />}
                      {activeResult.status}
                    </span>
                    <span className="cd-verdict-metrics" style={{ color: 'var(--text-muted)' }}>
                      <Clock size={12} style={{ verticalAlign: 'middle', marginRight: '3px' }} aria-hidden="true" />
                      {activeResult.runtimeMs || 0} ms
                    </span>
                  </div>
                )}
              </div>

              <div className="cd-io-grid">
                <div className="cd-io-cell">
                  <div className="cd-io-label">Input</div>
                  <div>{activeSample.input}</div>
                </div>
                <div className="cd-io-cell">
                  <div className="cd-io-label">Expected Output</div>
                  <div>{activeSample.expectedOutput}</div>
                </div>
                {activeResult?.actualOutput !== undefined && activeResult?.actualOutput !== '' && (
                  <div className="cd-io-cell">
                    <div className="cd-io-label">Actual Output</div>
                    <div>{activeResult.actualOutput}</div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Server Execution Verdict & Error Details */}
      {execOutput && (
        <div
          className={`status-banner status-banner--${getBannerVariant(execOutput.status)}`}
          role="status"
          aria-live="polite"
        >
          {execOutput.status === 'Accepted' ? (
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          ) : execOutput.status === 'Execution Unavailable' ? (
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          ) : (
            <XCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          )}

          <div className="cd-verdict-body">
            <div className="cd-verdict-top">
              <strong>Verdict: {execOutput.status}</strong>
              <span className="cd-verdict-metrics">
                {execOutput.isVerifiedExecution ? 'Verified Sandbox' : execOutput.executionMode || 'unavailable'}
                {Number.isFinite(execOutput.runtimeMs) && execOutput.runtimeMs > 0 ? ` · ${execOutput.runtimeMs} ms` : ''}
                {memoryLabel ? (
                  <>
                    {' · '}
                    <Cpu size={12} style={{ verticalAlign: 'middle' }} aria-hidden="true" /> {memoryLabel}
                  </>
                ) : null}
              </span>
            </div>

            {typeof execOutput.totalTests === 'number' && execOutput.totalTests > 0 && (
              <div>
                Public &amp; Hidden Passed: {execOutput.totalPassed ?? 0} / {execOutput.totalTests}
                {typeof execOutput.hiddenTotal === 'number' && execOutput.hiddenTotal > 0
                  ? ` (${execOutput.hiddenPassed ?? 0}/${execOutput.hiddenTotal} hidden server tests)`
                  : ''}
              </div>
            )}

            {execOutput.errorMessage && (
              <pre className="cd-mono-pre" style={{ marginTop: 'var(--space-1)' }}>
                {execOutput.errorMessage}
              </pre>
            )}
          </div>
        </div>
      )}

      {/* Advisory Code Review */}
      {aiReview && (
        <div className="cd-review-box" aria-label="Advisory code review">
          <div className="cd-verdict-top">
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-primary)' }}>
              {aiReview.evaluationSource === 'ai_provider' ? (
                <Sparkles size={15} style={{ color: 'var(--status-success-text)' }} aria-hidden="true" />
              ) : (
                <Bot size={15} style={{ color: 'var(--status-warning-text)' }} aria-hidden="true" />
              )}
              Advisory Code Review ({aiReview.evaluationSource === 'ai_provider' ? 'AI Provider' : 'Rule-Based Heuristic'})
            </strong>
            <span className="cd-pill">Does not override test verdicts</span>
          </div>

          <p style={{ margin: 0, color: 'var(--text-primary)' }}>{aiReview.summary}</p>

          <div style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-meta)' }}>
            <strong>Complexity Estimate:</strong> Time {aiReview.estimatedTimeComplexity} · Space{' '}
            {aiReview.estimatedSpaceComplexity} · Readability {aiReview.readabilityScore}/10
          </div>

          {Array.isArray(aiReview.optimizationOpportunities) &&
            aiReview.optimizationOpportunities.length > 0 && (
              <ul className="cd-hint-list" style={{ marginTop: '0.25rem' }}>
                {aiReview.optimizationOpportunities.map((opt, idx) => (
                  <li key={idx}>{opt}</li>
                ))}
              </ul>
            )}
        </div>
      )}
    </div>
  );
}
