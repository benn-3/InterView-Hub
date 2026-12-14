import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Info } from 'lucide-react';
import ProgressBar from '../common/ProgressBar';

function getClassificationPillClass(classification) {
  if (classification === 'Strong') return 'lh-pill--strong';
  if (classification === 'Improving') return 'lh-pill--improving';
  if (classification === 'Needs Improvement') return 'lh-pill--needs-improvement';
  return 'lh-pill--neutral';
}

export default function SubjectCard({ subject }) {
  const s = subject;
  const pillClass = getClassificationPillClass(s.classification);
  const progressColor =
    s.classification === 'Strong'
      ? 'var(--accent-success)'
      : s.classification === 'Needs Improvement'
      ? 'var(--accent-danger)'
      : 'var(--accent-primary)';

  return (
    <article className="lh-subject-card">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <div className="lh-subject-card-head">
          <div style={{ minWidth: 0 }}>
            <h3 className="lh-subject-title">{s.shortTitle || s.title}</h3>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              {s.lastStudiedAt
                ? `Last studied: ${new Date(s.lastStudiedAt).toLocaleDateString()}`
                : 'Not studied yet'}
            </div>
          </div>
          <span className={`lh-pill ${pillClass}`}>{s.classification}</span>
        </div>

        {s.description && <p className="lh-subject-desc">{s.description}</p>}

        <div>
          <ProgressBar
            progress={s.guideCompletionPercent || 0}
            height={6}
            color={progressColor}
            ariaLabel={`${s.shortTitle || s.title} guide completion ${s.guideCompletionPercent || 0}%`}
          />
        </div>

        <div className="lh-subject-metrics">
          <div className="lh-mini-stat">
            <div className="lh-mini-stat-label">Guides</div>
            <div className="lh-mini-stat-val">
              {s.completedTopics}/{s.totalTopics} ({s.guideCompletionPercent}%)
            </div>
          </div>
          <div className="lh-mini-stat">
            <div className="lh-mini-stat-label">MCQ Acc.</div>
            <div className="lh-mini-stat-val">
              {s.mcqAccuracy !== null ? `${s.mcqAccuracy}% (${s.verifiedMcqsAttempted})` : 'N/A'}
            </div>
          </div>
          <div className="lh-mini-stat">
            <div className="lh-mini-stat-label">Flashcards</div>
            <div className="lh-mini-stat-val">
              {s.masteredFlashcards}/{s.flashcardsTotal}
            </div>
          </div>
        </div>

        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
          <Info size={12} style={{ verticalAlign: 'middle', marginRight: '0.3rem' }} aria-hidden="true" />
          {s.classificationReason}
        </div>

        {s.weakTopics?.length > 0 && (
          <div className="lh-weak-links">
            {s.weakTopics.slice(0, 2).map((wt) => (
              <Link key={wt.topicId} to={`/topic/${wt.topicId}`} className="lh-weak-chip">
                Revise: {wt.title}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="lh-subject-card-foot">
        <Link to={`/subjects/${s.slug}`} className="lh-inline-link">
          <span>Open Curriculum</span>
          <ArrowRight size={13} aria-hidden="true" />
        </Link>
        <Link
          to={`/practice/mcqs?mode=assessment&subject=${encodeURIComponent(s.slug)}`}
          className="lh-inline-link"
          style={{ color: 'var(--accent-secondary)' }}
        >
          <span>Practice Quiz →</span>
        </Link>
      </div>
    </article>
  );
}
