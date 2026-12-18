import React from 'react';
import AdminContentCrudPanel from '../../components/admin/AdminContentCrudPanel';

export default function AdminMcqsPage() {
  return (
    <AdminContentCrudPanel
      entityType="mcqs"
      title="MCQ Bank Management"
      subtitle="Create, update, publish/draft, soft-delete, and audit canonical MCQ items. Changes automatically sync to server grading."
      columns={[
        { key: 'itemId', header: 'ID' },
        {
          key: 'question',
          header: 'Question & Subject',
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
        subject: 'DSA',
        difficulty: 'medium',
        question: '',
        optionsText: 'Option A\nOption B\nOption C\nOption D',
        answer: 0,
        explanation: '',
        relatedTopicId: '',
        status: 'published'
      })}
      mapRowToForm={(r) => ({
        itemId: r.itemId || '',
        subject: r.subject || 'DSA',
        difficulty: r.difficulty || 'medium',
        question: r.question || '',
        optionsText: Array.isArray(r.options) ? r.options.join('\n') : '',
        answer: Number(r.answer ?? 0),
        explanation: r.explanation || '',
        relatedTopicId: r.relatedTopicId || '',
        status: r.status || 'published'
      })}
      buildPayload={(form) => ({
        ...(form.itemId ? { itemId: form.itemId } : {}),
        subject: form.subject,
        difficulty: form.difficulty,
        question: form.question,
        options: form.optionsText.split('\n').map((s) => s.trim()).filter(Boolean),
        answer: Number(form.answer || 0),
        explanation: form.explanation,
        relatedTopicId: form.relatedTopicId || null,
        status: form.status
      })}
      renderFormFields={(form, setForm, mode) => (
        <div className="page-stack" style={{ gap: 'var(--space-3)' }}>
          <div className="adm-filter-bar">
            <div className="form-field">
              <label htmlFor="mcq-id">Item ID (optional for new)</label>
              <input
                id="mcq-id"
                className="form-input"
                disabled={mode === 'edit'}
                value={form.itemId}
                onChange={(e) => setForm({ ...form, itemId: e.target.value })}
                placeholder="e.g. mcq_custom_1"
              />
            </div>
            <div className="form-field">
              <label htmlFor="mcq-subj">Subject</label>
              <input
                id="mcq-subj"
                className="form-input"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="mcq-diff">Difficulty</label>
              <select
                id="mcq-diff"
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
            <label htmlFor="mcq-q">Question Prompt</label>
            <textarea
              id="mcq-q"
              className="form-textarea"
              required
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="mcq-opts">Options (one per line)</label>
            <textarea
              id="mcq-opts"
              className="form-textarea"
              required
              value={form.optionsText}
              onChange={(e) => setForm({ ...form, optionsText: e.target.value })}
            />
          </div>

          <div className="adm-filter-bar">
            <div className="form-field">
              <label htmlFor="mcq-ans">Correct Option Index (0-based)</label>
              <input
                id="mcq-ans"
                type="number"
                min={0}
                max={7}
                className="form-input"
                required
                value={form.answer}
                onChange={(e) => setForm({ ...form, answer: Number(e.target.value) })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="mcq-topic">Related Topic ID</label>
              <input
                id="mcq-topic"
                className="form-input"
                value={form.relatedTopicId}
                onChange={(e) => setForm({ ...form, relatedTopicId: e.target.value })}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="mcq-exp">Explanation</label>
            <textarea
              id="mcq-exp"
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
