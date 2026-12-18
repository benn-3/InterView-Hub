import React from 'react';
import AdminContentCrudPanel from '../../components/admin/AdminContentCrudPanel';

export default function AdminFlashcardsPage() {
  return (
    <AdminContentCrudPanel
      entityType="flashcards"
      title="Flashcard Deck Management"
      subtitle="Manage canonical spaced-repetition flashcards, answers, explanations, and topic references."
      columns={[
        { key: 'itemId', header: 'ID' },
        {
          key: 'question',
          header: 'Front Prompt',
          render: (row) => (
            <div>
              <strong>{String(row.question || '').slice(0, 95)}{String(row.question || '').length > 95 ? '…' : ''}</strong>
              <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>
                {row.subject} · {row.difficulty?.toUpperCase()}
              </div>
            </div>
          )
        }
      ]}
      initialFormValues={() => ({
        itemId: '',
        subject: 'DBMS',
        difficulty: 'medium',
        question: '',
        answer: '',
        explanation: '',
        relatedTopicId: '',
        status: 'published'
      })}
      mapRowToForm={(r) => ({
        itemId: r.itemId || '',
        subject: r.subject || 'DBMS',
        difficulty: r.difficulty || 'medium',
        question: r.question || '',
        answer: r.answer || '',
        explanation: r.explanation || '',
        relatedTopicId: r.relatedTopicId || '',
        status: r.status || 'published'
      })}
      buildPayload={(form) => ({
        ...(form.itemId ? { itemId: form.itemId } : {}),
        subject: form.subject,
        difficulty: form.difficulty,
        question: form.question,
        answer: form.answer,
        explanation: form.explanation,
        relatedTopicId: form.relatedTopicId || null,
        status: form.status
      })}
      renderFormFields={(form, setForm, mode) => (
        <div className="page-stack" style={{ gap: 'var(--space-3)' }}>
          <div className="adm-filter-bar">
            <div className="form-field">
              <label htmlFor="fc-id">Card ID (optional for new)</label>
              <input
                id="fc-id"
                className="form-input"
                disabled={mode === 'edit'}
                value={form.itemId}
                onChange={(e) => setForm({ ...form, itemId: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="fc-subj">Subject</label>
              <input
                id="fc-subj"
                className="form-input"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="fc-diff">Difficulty</label>
              <select
                id="fc-diff"
                className="form-select"
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="fc-q">Front (Question)</label>
            <textarea
              id="fc-q"
              className="form-textarea"
              required
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="fc-a">Back (Answer)</label>
            <textarea
              id="fc-a"
              className="form-textarea"
              required
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="fc-notes">Notes / Explanation</label>
            <textarea
              id="fc-notes"
              className="form-textarea"
              value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
            />
          </div>
        </div>
      )}
    />
  );
}
