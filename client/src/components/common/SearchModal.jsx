import React, { useState, useEffect, useRef } from 'react';
import { Search, X, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSearch } from '../../hooks/useSearch';
import DifficultyBadge from './DifficultyBadge';

export default function SearchModal({ isOpen, onClose }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const { results } = useSearch(searchTerm);
  const navigate = useNavigate();
  const inputRef = useRef(null);

  const visibleResults = results.slice(0, 10);

  useEffect(() => {
    if (isOpen) {
      setActiveIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } else {
      setSearchTerm('');
      setActiveIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [searchTerm]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelect = (topic) => {
    onClose();
    navigate(`/topic/${topic.id}`);
  };

  const handleInputKeyDown = (e) => {
    if (visibleResults.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % visibleResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + visibleResults.length) % visibleResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = visibleResults[activeIndex] || visibleResults[0];
      if (target) handleSelect(target);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '10vh',
        background: 'rgba(9, 13, 22, 0.72)',
        backdropFilter: 'blur(6px)',
        paddingLeft: '1rem',
        paddingRight: '1rem'
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-light)',
          borderRadius: 'var(--radius-lg)',
          width: '100%',
          maxWidth: '660px',
          boxShadow: 'var(--shadow-xl)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '75vh'
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Search curriculum topics"
      >
        {/* Search Input Bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          padding: '0.85rem 1.15rem',
          borderBottom: '1px solid var(--border-color)',
          gap: '0.75rem',
          background: 'var(--bg-tertiary)'
        }}>
          <Search size={20} color="var(--accent-primary)" aria-hidden="true" />
          <label htmlFor="global-search-modal-input" className="sr-only">
            Search topics, questions, tags, or concepts
          </label>
          <input
            id="global-search-modal-input"
            ref={inputRef}
            type="text"
            placeholder="Search topics, questions, tags, or concepts... (e.g. polymorphism, 3NF, index)"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleInputKeyDown}
            style={{
              flex: 1,
              minWidth: 0,
              background: 'transparent',
              border: 'none',
              fontSize: '0.95rem',
              color: 'var(--text-primary)'
            }}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Clear search query"
              style={{
                color: 'var(--text-muted)',
                padding: '0.25rem',
                borderRadius: 'var(--radius-sm)'
              }}
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search dialog"
            style={{
              fontSize: '0.72rem',
              padding: '0.2rem 0.45rem',
              borderRadius: 'var(--radius-xs)',
              background: 'var(--bg-secondary)',
              color: 'var(--text-muted)',
              border: '1px solid var(--border-color)',
              fontFamily: 'var(--font-mono)'
            }}
          >
            ESC
          </button>
        </div>

        {/* Results List */}
        <div
          style={{
            padding: '0.65rem',
            overflowY: 'auto',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '0.25rem'
          }}
        >
          {visibleResults.length === 0 ? (
            <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <p style={{ fontSize: '0.95rem' }}>No topics match &ldquo;{searchTerm}&rdquo;</p>
              <p style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                Try searching by subject name (OOP, SQL, Java) or keywords.
              </p>
            </div>
          ) : (
            visibleResults.map((topic, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => handleSelect(topic)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem 0.9rem',
                    borderRadius: 'var(--radius-md)',
                    background: isSelected ? 'var(--bg-tertiary)' : 'transparent',
                    transition: 'background-color var(--transition-fast)'
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0, paddingRight: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                      <span style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: 'var(--accent-primary)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        flexShrink: 0
                      }}>
                        {topic.subject}
                      </span>
                      <span style={{ color: 'var(--border-light)' }} aria-hidden="true">•</span>
                      <span style={{
                        fontSize: '0.92rem',
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        {topic.title}
                      </span>
                    </div>
                    <p style={{
                      fontSize: '0.8rem',
                      color: 'var(--text-secondary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      margin: 0
                    }}>
                      {topic.snippet}
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                    <DifficultyBadge difficulty={topic.difficulty} />
                    <ChevronRight size={16} color="var(--text-muted)" aria-hidden="true" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.5rem',
          flexWrap: 'wrap',
          padding: '0.6rem 1.15rem',
          borderTop: '1px solid var(--border-color)',
          background: 'var(--bg-primary)',
          fontSize: '0.75rem',
          color: 'var(--text-muted)'
        }}>
          <span>Showing {visibleResults.length} of {results.length} results</span>
          <span>Use ↑ ↓ and Enter to open • Esc to close</span>
        </div>
      </div>
    </div>
  );
}
