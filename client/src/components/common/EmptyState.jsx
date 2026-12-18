import React from 'react';
import { FileQuestion, Bookmark, Search, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function EmptyState({
  type = 'general',
  title,
  description,
  actionText,
  actionLink,
  onAction
}) {
  const defaults = {
    content: {
      icon: <Layers size={34} color="var(--accent-primary)" aria-hidden="true" />,
      title: 'No study material found.',
      desc: 'No topics are available for the selected criteria. Check back later or clear your filters.'
    },
    bookmarks: {
      icon: <Bookmark size={34} color="var(--ot-terracotta)" aria-hidden="true" />,
      title: "You haven't bookmarked anything yet.",
      desc: 'Bookmark important topics during your preparation to quickly revisit them here before interviews.'
    },
    search: {
      icon: <Search size={34} color="var(--accent-primary)" aria-hidden="true" />,
      title: 'No matching topics found.',
      desc: 'Try refining your query, checking for typos, or searching for broader keywords like OOP, DBMS, or Java.'
    },
    general: {
      icon: <FileQuestion size={34} color="var(--text-muted)" aria-hidden="true" />,
      title: 'No items available.',
      desc: 'There are no records to display at this time.'
    }
  };

  const current = defaults[type] || defaults.general;
  const finalTitle = title || current.title;
  const finalDesc = description || current.desc;

  return (
    <div
      className="surface-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '3.25rem 1.75rem',
        borderStyle: 'dashed',
        borderColor: 'var(--border-light)',
        borderRadius: 'var(--radius-xl)',
        maxWidth: '580px',
        margin: '1.5rem auto'
      }}
    >
      <div
        style={{
          width: '68px',
          height: '68px',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--bg-tertiary)',
          border: '1px solid var(--border-color)',
          marginBottom: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        {current.icon}
      </div>
      <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', fontWeight: 700 }}>
        {finalTitle}
      </h3>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', maxWidth: '420px', marginBottom: '1.5rem' }}>
        {finalDesc}
      </p>
      {actionLink && (
        <Link to={actionLink} className="btn-primary">
          {actionText || 'Browse Subjects'}
        </Link>
      )}
      {onAction && !actionLink && (
        <button type="button" onClick={onAction} className="btn-primary">
          {actionText || 'Retry'}
        </button>
      )}
    </div>
  );
}
