import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Layers, BookOpen, Brain, HelpCircle } from 'lucide-react';
import ProgressBar from './ProgressBar';
import { getSubjectMeta } from '../../utils/helpers';

export default function SubjectCard({ subject, progress = 0, completedCount = 0 }) {
  const subjectName = subject.title || subject.name;
  const slug = subject.slug || subject.id;
  const meta = getSubjectMeta(subjectName);

  const topicCount = subject.counts?.topics ?? subject.topicCount ?? 0;
  const questionCount = subject.counts?.questions ?? 0;
  const mcqCount = subject.counts?.mcqs ?? 0;

  return (
    <article
      className="surface-card surface-card--interactive"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 'var(--space-5)',
        borderRadius: 'var(--radius-xl)',
        position: 'relative'
      }}
    >
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 'var(--space-4)',
            gap: 'var(--space-2)'
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--surface-navy)',
              color: 'var(--ot-cream)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
            aria-hidden="true"
          >
            <Layers size={20} />
          </div>

          <span
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '0.76rem',
              fontWeight: 700,
              color: 'var(--text-muted)',
              padding: '0.25rem 0.65rem',
              borderRadius: 'var(--radius-pill)',
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)'
            }}
          >
            {completedCount}/{topicCount} Done
          </span>
        </div>

        <h3
          style={{
            fontSize: '1.22rem',
            fontWeight: 700,
            marginBottom: '0.45rem',
            letterSpacing: '-0.025em'
          }}
        >
          {subjectName}
        </h3>
        <p
          style={{
            fontSize: '0.88rem',
            color: 'var(--text-secondary)',
            marginBottom: '1rem',
            lineHeight: 1.55,
            minHeight: '2.7rem'
          }}
        >
          {subject.description ||
            (subject.categories && subject.categories.length > 0
              ? subject.categories.slice(0, 3).join(' • ')
              : 'Technical preparation & core interview notes')}
        </p>

        <div
          style={{
            display: 'flex',
            gap: '0.45rem',
            flexWrap: 'wrap',
            fontSize: '0.75rem',
            color: 'var(--text-secondary)'
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)',
              padding: '0.22rem 0.6rem',
              borderRadius: 'var(--radius-pill)',
              fontWeight: 600
            }}
          >
            <BookOpen size={12} aria-hidden="true" /> {topicCount} Guides
          </span>
          {questionCount > 0 && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                padding: '0.22rem 0.6rem',
                borderRadius: 'var(--radius-pill)',
                fontWeight: 600
              }}
            >
              <HelpCircle size={12} aria-hidden="true" /> {questionCount} Q&amp;As
            </span>
          )}
          {mcqCount > 0 && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                padding: '0.22rem 0.6rem',
                borderRadius: 'var(--radius-pill)',
                fontWeight: 600
              }}
            >
              <Brain size={12} aria-hidden="true" /> {mcqCount} MCQs
            </span>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <ProgressBar
          progress={progress}
          color={progress >= 75 ? 'var(--ot-olive)' : meta.color || 'var(--accent-primary)'}
          showLabel={true}
          ariaLabel={`${subjectName} completion ${progress}%`}
        />

        <Link to={`/subjects/${slug}`} className="btn-secondary" style={{ width: '100%', justifyContent: 'space-between' }}>
          <span>Explore Track</span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
