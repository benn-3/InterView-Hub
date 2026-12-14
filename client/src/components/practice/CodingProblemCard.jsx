import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Bookmark,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  FileEdit,
  Save,
  Code2
} from 'lucide-react';
import DifficultyBadge from '../common/DifficultyBadge';
import CodeBlock from '../markdown/CodeBlock';
import '../../styles/coding.css';

export default function CodingProblemCard({
  problem,
  isSolved = false,
  isForReview = false,
  savedNote = '',
  onStatusChange,
  onSaveNote,
  onOpenWorkspace
}) {
  const [showSolution, setShowSolution] = useState(false);
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [noteText, setNoteText] = useState(savedNote || '');

  useEffect(() => {
    setNoteText(savedNote || '');
  }, [savedNote]);

  if (!problem) return null;

  const canTrackStatus = typeof onStatusChange === 'function';
  const canSaveNotes = typeof onSaveNote === 'function';

  const handleSaveNote = () => {
    if (canSaveNotes) {
      onSaveNote(problem.id, noteText);
    }
    setShowNoteEditor(false);
  };

  return (
    <article
      className={`surface-card cd-problem-card${isSolved ? ' cd-problem-card--solved' : ''}`}
      aria-label={`Coding problem: ${problem.title}`}
    >
      {/* Header */}
      <div className="cd-problem-header">
        <div style={{ minWidth: 0, flex: '1 1 260px' }}>
          <div className="cd-problem-title-row">
            <h3 className="cd-problem-title">{problem.title}</h3>
            <DifficultyBadge difficulty={problem.difficulty} />
            {problem.subject && <span className="cd-pill">{problem.subject}</span>}
            {isSolved && (
              <span className="cd-pill cd-pill--success">
                <CheckCircle2 size={12} aria-hidden="true" /> Solved
              </span>
            )}
            {isForReview && !isSolved && (
              <span className="cd-pill cd-pill--warning">Needs Review</span>
            )}
          </div>
        </div>

        {(canTrackStatus || canSaveNotes || onOpenWorkspace) && (
          <div className="cd-header-actions">
            {onOpenWorkspace && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => onOpenWorkspace(problem.id)}
              >
                <Code2 size={15} aria-hidden="true" /> Solve in Workspace
              </button>
            )}

            {canTrackStatus && (
              <>
                <button
                  type="button"
                  className="btn-secondary"
                  aria-pressed={isSolved}
                  onClick={() => onStatusChange(problem.id, isSolved ? 'unsolved' : 'solved')}
                >
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>{isSolved ? 'Solved' : 'Mark Solved'}</span>
                </button>

                <button
                  type="button"
                  className="btn-secondary"
                  aria-pressed={isForReview}
                  onClick={() => onStatusChange(problem.id, isForReview ? 'unsolved' : 'review')}
                >
                  <Bookmark size={15} aria-hidden="true" />
                  <span>{isForReview ? 'In Review' : 'Mark for Review'}</span>
                </button>
              </>
            )}

            {canSaveNotes && (
              <button
                type="button"
                className="btn-ghost"
                aria-expanded={showNoteEditor}
                onClick={() => setShowNoteEditor((prev) => !prev)}
              >
                <FileEdit size={15} aria-hidden="true" />
                <span>{noteText ? 'Edit Note' : 'Add Note'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Description */}
      <p className="cd-desc-text">{problem.description}</p>

      {/* Example & Constraints */}
      <div className="cd-io-grid">
        <div className="cd-spec-box">
          <h4 className="cd-spec-title">Example</h4>
          <pre className="cd-mono-pre">{problem.example}</pre>
        </div>

        <div className="cd-spec-box">
          <h4 className="cd-spec-title">Constraints</h4>
          <pre className="cd-mono-pre">{problem.constraints}</pre>
        </div>
      </div>

      {/* Expected Approach */}
      {problem.expectedApproach && (
        <div className="status-banner status-banner--info">
          <div>
            <strong style={{ display: 'block', marginBottom: '0.2rem' }}>Expected Approach</strong>
            <span>{problem.expectedApproach}</span>
          </div>
        </div>
      )}

      {/* Personal Note Display */}
      {savedNote && !showNoteEditor && (
        <div className="cd-note-box">
          <strong style={{ display: 'block', marginBottom: '0.2rem' }}>Personal Note</strong>
          <p style={{ margin: 0 }}>{savedNote}</p>
        </div>
      )}

      {/* Note Editor */}
      {showNoteEditor && canSaveNotes && (
        <div className="cd-spec-box" style={{ gap: 'var(--space-3)' }}>
          <div className="form-field">
            <label htmlFor={`cd-note-${problem.id}`}>Personal Notes</label>
            <textarea
              id={`cd-note-${problem.id}`}
              className="form-textarea"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Write your personal notes, edge cases, or complexity thoughts..."
              rows={3}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setShowNoteEditor(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={handleSaveNote}
            >
              <Save size={14} aria-hidden="true" />
              <span>Save Note</span>
            </button>
          </div>
        </div>
      )}

      {/* Card Footer Actions */}
      <div className="cd-catalog-footer">
        <a
          href={problem.compilerUrl || 'https://www.jdoodle.com/online-java-compiler/'}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary"
        >
          <ExternalLink size={15} aria-hidden="true" />
          <span>Open External Compiler</span>
        </a>

        <button
          type="button"
          className={showSolution ? 'btn-secondary' : 'btn-primary'}
          aria-expanded={showSolution}
          onClick={() => setShowSolution((prev) => !prev)}
        >
          {showSolution ? (
            <>
              <ChevronUp size={15} aria-hidden="true" />
              <span>Hide Solution</span>
            </>
          ) : (
            <>
              <ChevronDown size={15} aria-hidden="true" />
              <span>View Reference Solution</span>
            </>
          )}
        </button>
      </div>

      {/* Expandable Reference Solution */}
      {showSolution && (
        <div style={{ paddingTop: 'var(--space-2)' }}>
          <CodeBlock language="java" value={problem.solution} />
        </div>
      )}
    </article>
  );
}
