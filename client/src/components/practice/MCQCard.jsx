import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle, RotateCcw, BookOpen, ArrowRight, Loader2, WifiOff } from 'lucide-react';
import DifficultyBadge from '../common/DifficultyBadge';
import { getTopicById } from '../../contentRegistry';
import '../../styles/mcqs.css';

export default function MCQCard({ question, savedAttempt, onAttempt, questionNumber = null }) {
  const [selectedIdx, setSelectedIdx] = useState(
    savedAttempt ? savedAttempt.selected : null
  );
  const [gradingResult, setGradingResult] = useState(
    savedAttempt && savedAttempt.correctOption !== undefined
      ? {
          isCorrect: savedAttempt.isCorrect,
          correctOption: savedAttempt.correctOption,
          explanation: savedAttempt.explanation || '',
          offlineUnverified: Boolean(savedAttempt.offlineUnverified),
        }
      : null
  );
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    setSelectedIdx(savedAttempt ? savedAttempt.selected : null);
    if (savedAttempt && (savedAttempt.correctOption !== undefined || savedAttempt.offlineUnverified)) {
      setGradingResult({
        isCorrect: savedAttempt.isCorrect,
        correctOption: savedAttempt.correctOption,
        explanation: savedAttempt.explanation || '',
        offlineUnverified: Boolean(savedAttempt.offlineUnverified),
      });
    } else {
      setGradingResult(null);
    }
    setIsVerifying(false);
  }, [question.id, savedAttempt]);

  const hasAnswered = selectedIdx !== null && selectedIdx !== undefined;
  const resolvedCorrectOption =
    gradingResult?.correctOption !== undefined && gradingResult?.correctOption !== null
      ? Number(gradingResult.correctOption)
      : typeof question.answer === 'number'
        ? question.answer
        : null;
  const isOfflineUnverified = Boolean(gradingResult?.offlineUnverified && resolvedCorrectOption === null);
  const isCorrect =
    gradingResult?.isCorrect !== undefined && !isOfflineUnverified
      ? Boolean(gradingResult.isCorrect)
      : resolvedCorrectOption !== null && selectedIdx === resolvedCorrectOption;
  const resolvedExplanation = gradingResult?.explanation || question.explanation || '';
  const relatedTopic = question.relatedTopicId ? getTopicById(question.relatedTopicId) : null;

  const handleSelect = async (idx) => {
    if (hasAnswered || isVerifying) return;
    setSelectedIdx(idx);

    // If legacy embedded answer key exists, compute immediate fallback while still invoking onAttempt
    if (typeof question.answer === 'number' && !onAttempt) {
      setGradingResult({
        isCorrect: idx === question.answer,
        correctOption: question.answer,
        explanation: question.explanation || '',
      });
      return;
    }

    if (onAttempt) {
      try {
        setIsVerifying(true);
        const serverOutcome = await onAttempt(
          question.id,
          idx,
          typeof question.answer === 'number' ? idx === question.answer : null
        );
        if (serverOutcome && typeof serverOutcome === 'object') {
          setGradingResult({
            isCorrect: Boolean(serverOutcome.isCorrect),
            correctOption:
              serverOutcome.correctOption !== undefined && serverOutcome.correctOption !== null
                ? Number(serverOutcome.correctOption)
                : typeof question.answer === 'number'
                  ? question.answer
                  : null,
            explanation: serverOutcome.explanation || question.explanation || '',
            offlineUnverified: Boolean(serverOutcome.offlineUnverified),
          });
        }
      } finally {
        setIsVerifying(false);
      }
    }
  };

  const handleRetry = () => {
    setSelectedIdx(null);
    setGradingResult(null);
    setIsVerifying(false);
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
          const isAnswerKey = resolvedCorrectOption !== null && idx === resolvedCorrectOption;
          const isUserPick = idx === selectedIdx;
          const stateClass =
            hasAnswered && !isVerifying && !isOfflineUnverified
              ? isAnswerKey
                ? 'is-correct'
                : isUserPick
                  ? 'is-incorrect'
                  : ''
              : isUserPick
                ? 'is-selected'
                : '';

          return (
            <button
              key={idx}
              type="button"
              role="radio"
              aria-checked={isUserPick}
              onClick={() => handleSelect(idx)}
              disabled={hasAnswered || isVerifying}
              className={`mcq-option-btn ${stateClass}`}
            >
              <span className="mcq-option-main">
                <span className="mcq-option-key">{String.fromCharCode(65 + idx)}</span>
                <span className="mcq-option-text">{option}</span>
              </span>
              {hasAnswered && !isVerifying && !isOfflineUnverified && isAnswerKey && (
                <CheckCircle2 size={17} color="var(--status-success-text)" style={{ flexShrink: 0 }} aria-hidden="true" />
              )}
              {hasAnswered && !isVerifying && !isOfflineUnverified && !isAnswerKey && isUserPick && (
                <XCircle size={17} color="var(--status-danger-text)" style={{ flexShrink: 0 }} aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {isVerifying && (
        <div
          className="mcq-explanation-box"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}
        >
          <Loader2 size={15} className="spin" aria-hidden="true" />
          <span>Verifying answer with server...</span>
        </div>
      )}

      {hasAnswered && !isVerifying && isOfflineUnverified && (
        <div className="mcq-explanation-box">
          <div className="mcq-explanation-status" style={{ color: 'var(--status-warning-text)' }}>
            <WifiOff size={16} aria-hidden="true" />
            <span>Answer selected — live server verification is unavailable offline.</span>
          </div>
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

      {hasAnswered && !isVerifying && !isOfflineUnverified && (
        <div className={`mcq-explanation-box ${isCorrect ? 'is-correct' : 'is-incorrect'}`}>
          <div
            className="mcq-explanation-status"
            style={{ color: isCorrect ? 'var(--status-success-text)' : 'var(--status-danger-text)' }}
          >
            {isCorrect ? <CheckCircle2 size={16} aria-hidden="true" /> : <XCircle size={16} aria-hidden="true" />}
            <span>{isCorrect ? 'Correct Answer' : 'Incorrect'}</span>
          </div>

          {resolvedExplanation && (
            <p style={{ fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              <strong style={{ color: 'var(--text-primary)' }}>Explanation: </strong>
              {resolvedExplanation}
            </p>
          )}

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
