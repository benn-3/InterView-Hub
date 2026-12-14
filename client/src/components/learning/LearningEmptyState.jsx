import React from 'react';
import { BookOpen } from 'lucide-react';

export default function LearningEmptyState({
  title = 'No matching subjects found',
  description = 'No curriculum subjects match your current search or status filters.',
  actionLabel = 'Reset Filters',
  onAction,
}) {
  return (
    <div className="lh-empty-box" role="status">
      <span className="lh-empty-icon" aria-hidden="true">
        <BookOpen size={22} />
      </span>
      <div>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.25rem' }}>{title}</h3>
        <p style={{ fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)', maxWidth: '46ch' }}>
          {description}
        </p>
      </div>
      {onAction && (
        <button type="button" className="btn-secondary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
