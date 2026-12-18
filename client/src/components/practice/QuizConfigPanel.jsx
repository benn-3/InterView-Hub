import React from 'react';
import { AlertCircle, Play, SlidersHorizontal } from 'lucide-react';
import { CURRICULUM_SUBJECTS, matchesSubject } from '../../contentRegistry';
import { formatTimer } from '../../utils/quizEngine';

const QUESTION_COUNTS = [5, 10, 15, 20];
const TIMER_MODES = [
  { value: 0, label: 'Untimed (Self-Paced)' },
  { value: 30, label: '30 seconds / question' },
  { value: 60, label: '60 seconds / question' },
];

export default function QuizConfigPanel({
  mcqsData = [],
  subjects = CURRICULUM_SUBJECTS,
  subjectSlug,
  difficulty,
  questionCount,
  randomizeQuestions,
  randomizeOptions,
  secondsPerQuestion,
  availableCount,
  onSubjectChange,
  onDifficultyChange,
  onQuestionCountChange,
  onRandomizeQuestionsChange,
  onRandomizeOptionsChange,
  onSecondsPerQuestionChange,
  onStartAssessment,
  onExit,
}) {
  return (
    <section className="surface-card mcq-config-card" aria-labelledby="quiz-config-heading">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--status-info-bg)',
              color: 'var(--status-info-text)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
            aria-hidden="true"
          >
            <SlidersHorizontal size={18} />
          </div>
          <div>
            <h2 id="quiz-config-heading" style={{ fontSize: 'var(--text-section-title)', fontWeight: 700 }}>
              Configure MCQ Assessment
            </h2>
            <p style={{ fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)' }}>
              Customize topic scope, difficulty, randomization, and timer settings
            </p>
          </div>
        </div>

        {onExit && (
          <button type="button" className="btn-secondary" onClick={onExit}>
            Back to Browse
          </button>
        )}
      </div>

      <form onSubmit={onStartAssessment} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
        <div className="safe-grid-sm">
          <div className="form-field">
            <label htmlFor="quiz-cfg-subject">Subject Domain</label>
            <select
              id="quiz-cfg-subject"
              className="form-select"
              value={subjectSlug}
              onChange={(e) => onSubjectChange(e.target.value)}
            >
              <option value="all">All Subjects ({mcqsData.length} MCQs)</option>
              {subjects.map((subj) => {
                const slug = subj.slug || subj.id || subj.itemId;
                const count = mcqsData.filter((m) => matchesSubject(m.subject, slug)).length;
                return (
                  <option key={slug} value={slug}>
                    {subj.shortTitle || subj.title} ({count} MCQs)
                  </option>
                );
              })}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="quiz-cfg-difficulty">Difficulty Level</label>
            <select
              id="quiz-cfg-difficulty"
              className="form-select"
              value={difficulty}
              onChange={(e) => onDifficultyChange(e.target.value)}
            >
              <option value="all">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="quiz-cfg-timer">Timer Mode</label>
            <select
              id="quiz-cfg-timer"
              className="form-select"
              value={secondsPerQuestion}
              onChange={(e) => onSecondsPerQuestionChange(Number(e.target.value))}
            >
              {TIMER_MODES.map((tm) => (
                <option key={tm.value} value={tm.value}>
                  {tm.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="form-label" style={{ marginBottom: 'var(--space-2)' }}>
            Number of Questions ({availableCount} matching available)
          </div>
          <div className="mcq-count-pills" role="group" aria-label="Number of questions">
            {QUESTION_COUNTS.map((cnt) => {
              const isSelected = questionCount === cnt;
              return (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => onQuestionCountChange(cnt)}
                  className={isSelected ? 'btn-primary' : 'btn-secondary'}
                  aria-pressed={isSelected}
                >
                  {cnt} Questions
                </button>
              );
            })}
          </div>
          {availableCount > 0 && availableCount < questionCount && (
            <p style={{ fontSize: 'var(--text-meta)', color: 'var(--status-warning-text)', marginTop: 'var(--space-2)' }}>
              This filter currently has {availableCount} questions, so the assessment will include all {availableCount}.
            </p>
          )}
        </div>

        <div className="mcq-toggles-box">
          <label className="mcq-checkbox-label">
            <input
              type="checkbox"
              checked={randomizeQuestions}
              onChange={(e) => onRandomizeQuestionsChange(e.target.checked)}
            />
            <span>Randomize Question Order</span>
          </label>

          <label className="mcq-checkbox-label">
            <input
              type="checkbox"
              checked={randomizeOptions}
              onChange={(e) => onRandomizeOptionsChange(e.target.checked)}
            />
            <span>Randomize Answer Options</span>
          </label>
        </div>

        {availableCount === 0 && (
          <div className="status-banner status-banner--danger" role="alert">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <span>No questions match this subject and difficulty combination. Try choosing &quot;All Difficulties&quot;.</span>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <span style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>
            {secondsPerQuestion > 0 && availableCount > 0
              ? `Total Time Limit: ${formatTimer(Math.min(questionCount, availableCount) * secondsPerQuestion)}`
              : 'No time limit'}
          </span>

          <button type="submit" className="btn-primary" disabled={availableCount === 0}>
            <Play size={15} fill="currentColor" aria-hidden="true" />
            <span>Start Assessment</span>
          </button>
        </div>
      </form>
    </section>
  );
}
