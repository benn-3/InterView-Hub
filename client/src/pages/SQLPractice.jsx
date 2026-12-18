import React, { useState } from 'react';
import { ArrowLeft, Database, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { sqlProblemsData } from '../data/sqlProblems';
import { getSQLProgress, setSQLSolved } from '../utils/storage';
import { useProgress } from '../hooks/useProgress';
import SQLPracticeCard from '../components/practice/SQLPracticeCard';

export default function SQLPractice() {
  const progress = useProgress();
  const sqlProgress = getSQLProgress();

  const handleMarkSolved = (problemId, query) => {
    setSQLSolved(problemId, query);
    progress.refresh();
  };

  return (
    <div className="page-stack">
      <div>
        <Link to="/practice" className="cd-back-link">
          <ArrowLeft size={16} aria-hidden="true" /> Back to Practice Hub
        </Link>
        <header className="page-header">
          <div className="page-header-meta">
            <span className="ot-eyebrow">
              <span className="ot-eyebrow-dot" aria-hidden="true" />
              <span>Relational Query Studio</span>
            </span>
            <h1 className="page-title">SQL Practice Playground</h1>
            <p className="page-subtitle">
              Master high-frequency SQL interview queries, aggregations, window functions, and joins.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              gap: '1.5rem',
              padding: '0.85rem 1.35rem',
              borderRadius: 'var(--radius-lg)',
              background: 'var(--surface-navy)',
              color: 'var(--ot-cream)',
              border: '1px solid rgba(166, 168, 180, 0.24)'
            }}
          >
            <div>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ot-grey)', fontWeight: 700 }}>
                Problems
              </div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.35rem', fontWeight: 700 }}>
                {sqlProblemsData.length}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ot-olive)', fontWeight: 700 }}>
                Solved
              </div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.35rem', fontWeight: 700, color: 'var(--ot-olive)' }}>
                {sqlProgress.solved.length}
              </div>
            </div>
          </div>
        </header>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
        {sqlProblemsData.map(problem => (
          <SQLPracticeCard
            key={problem.id}
            problem={problem}
            isSolved={sqlProgress.solved.includes(problem.id)}
            savedQuery={sqlProgress.savedQueries ? sqlProgress.savedQueries[problem.id] : ''}
            onMarkSolved={handleMarkSolved}
          />
        ))}
      </div>
    </div>
  );
}
