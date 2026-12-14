import React from 'react';
import { Play, Layers, Shuffle, Sparkles } from 'lucide-react';

const SESSION_MODES = [
  { value: 'due', label: 'Due Today + Overdue + New (Recommended)' },
  { value: 'due_only', label: 'Due & Overdue Only' },
  { value: 'forgotten', label: 'Frequently Forgotten Cards' },
  { value: 'all', label: 'Full Subject Deck' }
];

export default function FlashcardSessionSetup({
  subjects = [],
  topicsForSubject = [],
  setupSubject = 'all',
  setupTopicId = 'all',
  setupMode = 'due',
  setupShuffle = false,
  previewCount = 0,
  onSubjectChange,
  onTopicChange,
  onModeChange,
  onShuffleChange,
  onStartSession
}) {
  return (
    <section className="surface-card fc-setup-card" aria-labelledby="fc-session-setup-heading">
      <div className="fc-section-header">
        <div>
          <h2 id="fc-session-setup-heading" className="fc-section-title">
            <Sparkles size={18} /> Configure Review Session
          </h2>
          <p className="fc-section-subtitle">
            Build an SM-2 queue by subject, topic, or recall priority and preview available cards before starting.
          </p>
        </div>
        <div className="fc-queue-preview" aria-live="polite">
          <Layers size={15} aria-hidden="true" />
          <span>{previewCount} card{previewCount === 1 ? '' : 's'} queued</span>
        </div>
      </div>

      <div className="fc-setup-grid">
        <div className="form-field">
          <label htmlFor="fc-setup-subject">Subject</label>
          <select
            id="fc-setup-subject"
            className="form-select"
            value={setupSubject}
            onChange={(e) => onSubjectChange(e.target.value)}
          >
            <option value="all">All Subjects ({subjects.length})</option>
            {subjects.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="fc-setup-topic">Topic</label>
          <select
            id="fc-setup-topic"
            className="form-select"
            value={setupTopicId}
            onChange={(e) => onTopicChange(e.target.value)}
            disabled={topicsForSubject.length === 0}
          >
            <option value="all">All Topics ({topicsForSubject.length})</option>
            {topicsForSubject.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.title}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="fc-setup-mode">Queue Mode</label>
          <select
            id="fc-setup-mode"
            className="form-select"
            value={setupMode}
            onChange={(e) => onModeChange(e.target.value)}
          >
            {SESSION_MODES.map((mode) => (
              <option key={mode.value} value={mode.value}>
                {mode.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="fc-setup-footer">
        <div className="fc-setup-controls">
          <label className="fc-checkbox-label" htmlFor="fc-setup-shuffle">
            <input
              id="fc-setup-shuffle"
              type="checkbox"
              checked={setupShuffle}
              onChange={(e) => onShuffleChange(e.target.checked)}
            />
            <Shuffle size={15} aria-hidden="true" />
            <span>Shuffle card order</span>
          </label>
        </div>

        <button
          type="button"
          className="btn-primary"
          disabled={previewCount === 0}
          onClick={() => onStartSession({
            subject: setupSubject,
            topicId: setupTopicId,
            mode: setupMode,
            shuffle: setupShuffle
          })}
        >
          <Play size={16} />
          {previewCount > 0 ? `Start Session (${previewCount})` : 'No Matching Cards'}
        </button>
      </div>
    </section>
  );
}
