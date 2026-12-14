import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Play } from 'lucide-react';
import QuizAssessmentRunner from '../practice/QuizAssessmentRunner';

export default function DiagnosticTab({
  canonicalSubjects = [],
  diagSubjects = [],
  diagDifficulty,
  diagCount,
  diagPresetSession,
  diagLastResult,
  diagError,
  recommendations = [],
  onToggleSubject,
  onDifficultyChange,
  onCountChange,
  onStartDiagnostic,
  onDiagnosticComplete,
  onExitDiagnostic,
}) {
  if (diagPresetSession) {
    return (
      <div className="page-stack">
        <QuizAssessmentRunner
          presetSession={diagPresetSession}
          onAssessmentComplete={onDiagnosticComplete}
          onExit={onExitDiagnostic}
        />

        {diagLastResult && recommendations.length > 0 && (
          <section
            className="surface-card"
            style={{ borderLeft: '3px solid var(--accent-primary)' }}
            aria-labelledby="lh-post-diag-title"
          >
            <h3 id="lh-post-diag-title" className="lh-section-title" style={{ marginBottom: 'var(--space-3)' }}>
              Updated Post-Diagnostic Recommendations
            </h3>
            <div className="lh-compact-grid">
              {recommendations.slice(0, 4).map((r) => (
                <Link key={r.id} to={r.link} className="surface-card surface-card--interactive" style={{ padding: 'var(--space-3)' }}>
                  <div className="lh-item-eyebrow">{r.subject}</div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', marginTop: '2px' }}>{r.title}</div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <section className="surface-card lh-diagnostic-box" aria-labelledby="lh-diag-heading">
      <div>
        <h2 id="lh-diag-heading" className="lh-section-title" style={{ fontSize: '1.25rem' }}>
          Diagnostic Technical Assessment
        </h2>
        <p className="lh-section-sub" style={{ fontSize: '0.88rem' }}>
          Calibrate your readiness profile using server-graded questions from the canonical 180-MCQ bank and immediately update your weak-area recommendations.
        </p>
      </div>

      <div>
        <div className="form-label" style={{ marginBottom: 'var(--space-2)' }}>
          Select Target Subjects (leave empty for balanced multi-subject diagnostic)
        </div>
        <div className="lh-filter-pills" role="group" aria-label="Target diagnostic subjects">
          {canonicalSubjects.map((s) => {
            const picked = diagSubjects.includes(s.slug);
            return (
              <button
                key={s.slug}
                type="button"
                className={`lh-filter-pill ${picked ? 'active' : ''}`}
                onClick={() => onToggleSubject(s.slug, picked)}
                aria-pressed={picked}
              >
                {s.shortTitle}
              </button>
            );
          })}
        </div>
      </div>

      <div className="lh-split-two" style={{ maxWidth: '460px' }}>
        <div className="form-field">
          <label htmlFor="lh-diag-difficulty">Difficulty</label>
          <select
            id="lh-diag-difficulty"
            className="form-select"
            value={diagDifficulty}
            onChange={(e) => onDifficultyChange(e.target.value)}
          >
            <option value="all">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="lh-diag-count">Question Count</label>
          <select
            id="lh-diag-count"
            className="form-select"
            value={diagCount}
            onChange={(e) => onCountChange(Number(e.target.value))}
          >
            <option value={5}>5 Questions</option>
            <option value={10}>10 Questions</option>
            <option value={15}>15 Questions</option>
          </select>
        </div>
      </div>

      {diagError && (
        <div className="status-banner status-banner--danger" role="alert">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          <span>{diagError}</span>
        </div>
      )}

      <div>
        <button type="button" className="btn-primary" onClick={onStartDiagnostic}>
          <Play size={15} fill="currentColor" aria-hidden="true" />
          <span>Start Diagnostic Assessment</span>
        </button>
      </div>
    </section>
  );
}
