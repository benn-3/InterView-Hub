import React from 'react';
import { Brain, Play } from 'lucide-react';
import ProgressBar from '../common/ProgressBar';

export default function MCQSubjectGrid({
  subjectCards = [],
  onSelectBrowseSubject,
  onStartSubjectAssessment,
}) {
  if (subjectCards.length === 0) return null;

  return (
    <section aria-labelledby="mcq-subjects-heading">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
        <div>
          <h2 id="mcq-subjects-heading" style={{ fontSize: 'var(--text-section-title)', fontWeight: 700 }}>
            Browse by Subject ({subjectCards.length})
          </h2>
          <p style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>
            Select a subject to filter questions below or launch a timed assessment
          </p>
        </div>
      </div>

      <div className="mcq-subject-grid">
        {subjectCards.map((subj) => {
          const completionPct =
            subj.totalCount > 0 ? Math.round((subj.attemptedCount / subj.totalCount) * 100) : 0;

          return (
            <article key={subj.slug} className="mcq-subject-card">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <div className="mcq-subject-head">
                  <div>
                    <h3 className="mcq-subject-name">{subj.shortTitle}</h3>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {subj.category}
                    </div>
                  </div>
                  <span className="mcq-pill mcq-pill--neutral">
                    {subj.totalCount} MCQs
                  </span>
                </div>

                <ProgressBar
                  progress={completionPct}
                  height={6}
                  color={subj.accuracy !== null && subj.accuracy >= 70 ? 'var(--accent-success)' : 'var(--accent-primary)'}
                  ariaLabel={`${subj.shortTitle} MCQ attempt progress ${completionPct}%`}
                />

                <div className="mcq-subject-meta-row">
                  <div className="mcq-mini-stat">
                    <div className="mcq-mini-label">Available</div>
                    <div className="mcq-mini-val">{subj.totalCount}</div>
                  </div>
                  <div className="mcq-mini-stat">
                    <div className="mcq-mini-label">Attempted</div>
                    <div className="mcq-mini-val">{subj.attemptedCount}</div>
                  </div>
                  <div className="mcq-mini-stat">
                    <div className="mcq-mini-label">Accuracy</div>
                    <div className="mcq-mini-val">
                      {subj.accuracy !== null ? `${subj.accuracy}%` : '--'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mcq-subject-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => onSelectBrowseSubject(subj.slug)}
                >
                  <Brain size={14} aria-hidden="true" />
                  <span>Practice</span>
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => onStartSubjectAssessment(subj.slug)}
                >
                  <Play size={13} fill="currentColor" aria-hidden="true" />
                  <span>Timed Quiz</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
