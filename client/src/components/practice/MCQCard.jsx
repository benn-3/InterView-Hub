import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle, RotateCcw, BookOpen, ArrowRight } from 'lucide-react';
import DifficultyBadge from '../common/DifficultyBadge';
import { getTopicById } from '../../contentRegistry';
import '../../styles/mcqs.css';

export default function MCQCard({ question, savedAttempt, onAttempt, questionNumber = null }) {
  const [selectedIdx, setSelectedIdx] = useState(
    savedAttempt ? savedAttempt.selected : null
  );

  useEffect(() => {
    setSelectedIdx(savedAttempt ? savedAttempt.selected : null);
  }, [question.id, savedAttempt]);

  const hasAnswered = selectedIdx !== null && selectedIdx !== undefined;
  const isCorrect = selectedIdx === question.answer;
  const relatedTopic = question.relatedTopicId ? getTopicById(question.relatedTopicId) : null;

  const handleSelect = (idx) => {
    if (hasAnswered) return;
    setSelectedIdx(idx);
    const correct = idx === question.answer;
    if (onAttempt) {
      onAttempt(question.id, idx, correct);
    }
  };

  const handleRetry = () => {
    setSelectedIdx(null);
  };

  return (
    <article className="mcq-card">
      <div className="mcq-card-header">
        <div className="mcq-card-badges">
          {questionNumber !== null && (
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
              Q{questionNumber}
            </span>
          )}
          <span className="mcq-pill mcq-pill--info">{question.subject}</span>
          <DifficultyBadge difficulty={question.difficulty} />
        </div>

        {hasAnswered && (
          <button
            type="button"
            className="btn-ghost"
            onClick={handleRetry}
            style={{ minHeight: '30px', padding: '0.2rem 0.55rem', fontSize: '0.76rem' }}
            title="Retry this question"
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>Retry</span>
          </button>
        )}
      </div>

      <h3 className="mcq-question-text">{question.question}</h3>

      <div className="mcq-options-list" role="radiogroup" aria-label={`Options for ${question.subject} question`}>
        {question.options.map((option, idx) => {
          const isAnswerKey = idx === question.answer;
          const isUserPick = idx === selectedIdx;
          const stateClass = hasAnswered
            ? isAnswerKey
              ? 'is-correct'
              : isUserPick
                ? 'is-incorrect'
                : ''
            : '';

          return (
            <button
              key={idx}
              type="button"
              role="radio"
              aria-checked={isUserPick}
              onClick={() => handleSelect(idx)}
              disabled={hasAnswered}
              className={`mcq-option-btn ${stateClass}`}
            >
              <span className="mcq-option-main">
                <span className="mcq-option-key">{String.fromCharCode(65 + idx)}</span>
                <span className="mcq-option-text">{option}</span>
              </span>
              {hasAnswered && isAnswerKey && (
                <CheckCircle2 size={17} color="var(--status-success-text)" style={{ flexShrink: 0 }} aria-hidden="true" />
              )}
              {hasAnswered && !isAnswerKey && isUserPick && (
                <XCircle size={17} color="var(--status-danger-text)" style={{ flexShrink: 0 }} aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {hasAnswered && (
        <div className={`mcq-explanation-box ${isCorrect ? 'is-correct' : 'is-incorrect'}`}>
          <div
            className="mcq-explanation-status"
            style={{ color: isCorrect ? 'var(--status-success-text)' : 'var(--status-danger-text)' }}
          >
            {isCorrect ? <CheckCircle2 size={16} aria-hidden="true" /> : <XCircle size={16} aria-hidden="true" />}
            <span>{isCorrect ? 'Correct Answer' : 'Incorrect'}</span>
          </div>

          <p style={{ fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            <strong style={{ color: 'var(--text-primary)' }}>Explanation: </strong>
            {question.explanation}
          </p>

          {relatedTopic && (
            <div>
              <Link to={`/topic/${relatedTopic.id}`} className="mcq-inline-link">
                <BookOpen size={14} aria-hidden="true" />
                <span>Review Concept: {relatedTopic.title}</span>
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
