import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import DifficultyBadge from './DifficultyBadge';
import ImportanceBadge from './ImportanceBadge';
import BookmarkButton from './BookmarkButton';
import CompletionButton from './CompletionButton';

export default function TopicCard({
  topic,
  isCompleted = false,
  isBookmarked = false,
  onToggleComplete,
  onToggleBookmark
}) {
  return (
    <article
      className="surface-card surface-card--interactive"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 'var(--space-4)',
        borderRadius: 'var(--radius-lg)'
      }}
    >
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '0.85rem',
            gap: '0.5rem'
          }}
        >
          <span className="badge badge-primary">{topic.subject}</span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            {onToggleBookmark && (
              <BookmarkButton
                isBookmarked={isBookmarked}
                onToggle={() => onToggleBookmark(topic.id)}
                size={16}
              />
            )}
            {onToggleComplete && (
              <CompletionButton
                isCompleted={isCompleted}
                onToggle={() => onToggleComplete(topic.id)}
                showText={false}
                size={16}
              />
            )}
          </div>
        </div>

        <Link to={`/topic/${topic.id}`} style={{ textDecoration: 'none' }}>
          <h4
            style={{
              fontSize: '1.12rem',
              fontWeight: 700,
              color: 'var(--text-primary)',
              marginBottom: '0.6rem',
              lineHeight: 1.28,
              letterSpacing: '-0.02em'
            }}
          >
            {topic.title}
          </h4>
        </Link>

        {topic.tags && topic.tags.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
            {topic.tags.slice(0, 3).map((tag, i) => (
              <span
                key={i}
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  padding: '0.18rem 0.55rem',
                  borderRadius: 'var(--radius-pill)',
                  background: 'var(--bg-tertiary)',
                  color: 'var(--text-muted)'
                }}
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: '0.85rem',
          borderTop: '1px solid var(--border-color)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          <DifficultyBadge difficulty={topic.difficulty} />
          {topic.importance === 'high' && <ImportanceBadge importance="high" />}
        </div>

        <Link
          to={`/topic/${topic.id}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            fontFamily: 'var(--font-heading)',
            fontSize: '0.84rem',
            fontWeight: 700,
            color: 'var(--accent-primary)'
          }}
        >
          <span>Open</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
