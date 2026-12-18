import React, { useState } from 'react';
import { BookOpen, Code2 } from 'lucide-react';
import AdminContentCrudPanel from '../../components/admin/AdminContentCrudPanel';

export default function AdminMaterialsPage() {
  const [subTab, setSubTab] = useState('materials'); // materials | coding

  return (
    <div className="page-stack">
      <div className="tab-strip" role="tablist" aria-label="Study guides and coding bank">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'materials'}
          className={`tab-btn${subTab === 'materials' ? ' active' : ''}`}
          onClick={() => setSubTab('materials')}
        >
          <BookOpen size={15} /> Study Materials (Markdown)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'coding'}
          className={`tab-btn${subTab === 'coding' ? ' active' : ''}`}
          onClick={() => setSubTab('coding')}
        >
          <Code2 size={15} /> Coding Problems &amp; Hidden Tests
        </button>
      </div>

      {subTab === 'materials' ? (
        <AdminContentCrudPanel
          entityType="materials"
          title="Study Materials (Markdown Guides)"
          subtitle="Edit study guides, reading-time metadata, publishing state, and version history."
          columns={[
            { key: 'itemId', header: 'Topic ID' },
            {
              key: 'title',
              header: 'Guide Title',
              render: (row) => (
                <div>
                  <strong>{row.title}</strong>
                  <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>
                    {row.subject} · {row.estimatedMinutes || 10} min
                  </div>
                </div>
              )
            }
          ]}
          initialFormValues={() => ({
            itemId: '',
            title: '',
            subject: 'DBMS',
            subjectId: 'dbms',
            category: 'Study Guide',
            difficulty: 'medium',
            estimatedMinutes: 10,
            markdownBody: '',
            status: 'published'
          })}
          mapRowToForm={(r) => ({
            itemId: r.itemId || '',
            title: r.title || '',
            subject: r.subject || '',
            subjectId: r.subjectId || '',
            category: r.category || 'Study Guide',
            difficulty: r.difficulty || 'medium',
            estimatedMinutes: Number(r.estimatedMinutes || 10),
            markdownBody: r.markdownBody || '',
            status: r.status || 'published'
          })}
          renderFormFields={(form, setForm, mode) => (
            <div className="page-stack" style={{ gap: 'var(--space-3)' }}>
              <div className="adm-filter-bar">
                <div className="form-field">
                  <label htmlFor="mat-id">Topic ID</label>
                  <input
                    id="mat-id"
                    className="form-input"
                    disabled={mode === 'edit'}
                    value={form.itemId}
                    onChange={(e) => setForm({ ...form, itemId: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="mat-subj">Subject</label>
                  <input
                    id="mat-subj"
                    className="form-input"
                    required
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="mat-subjid">Subject Slug</label>
                  <input
                    id="mat-subjid"
                    className="form-input"
                    required
                    value={form.subjectId}
                    onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-field">
                <label htmlFor="mat-title">Guide Title</label>
                <input
                  id="mat-title"
                  className="form-input"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label htmlFor="mat-body">Markdown Content</label>
                <textarea
                  id="mat-body"
                  className="form-textarea"
                  style={{ minHeight: '200px', fontFamily: 'var(--font-mono)' }}
                  value={form.markdownBody}
                  onChange={(e) => setForm({ ...form, markdownBody: e.target.value })}
                />
              </div>
            </div>
          )}
        />
      ) : (
        <AdminContentCrudPanel
          entityType="coding"
          title="Coding Problems & Hidden Test Cases"
          subtitle="Manage algorithmic problems. Hidden test cases remain strictly server-side and never leak to student endpoints."
          columns={[
            { key: 'itemId', header: 'Problem ID' },
            {
              key: 'title',
              header: 'Problem',
              render: (row) => (
                <div>
                  <strong>{row.title}</strong>
                  <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>
                    {row.subject} · {row.difficulty?.toUpperCase()} · {(row.hiddenTestCases || []).length} hidden tests
                  </div>
                </div>
              )
            }
          ]}
          initialFormValues={() => ({
            itemId: '',
            title: '',
            subject: 'DSA',
            difficulty: 'medium',
            description: '',
            constraints: '',
            publicTestsJson: '[]',
            hiddenTestsJson: '[]',
            status: 'published'
          })}
          mapRowToForm={(r) => ({
            itemId: r.itemId || '',
            title: r.title || '',
            subject: r.subject || 'DSA',
            difficulty: r.difficulty || 'medium',
            description: r.description || '',
            constraints: r.constraints || '',
            publicTestsJson: JSON.stringify(r.publicTestCases || [], null, 2),
            hiddenTestsJson: JSON.stringify(r.hiddenTestCases || [], null, 2),
            status: r.status || 'published'
          })}
          buildPayload={(form) => {
            let publicTestCases = [];
            let hiddenTestCases = [];
            try {
              publicTestCases = JSON.parse(form.publicTestsJson || '[]');
              hiddenTestCases = JSON.parse(form.hiddenTestsJson || '[]');
            } catch {
              throw new Error('Test cases JSON must be valid JSON arrays.');
            }
            return {
              ...(form.itemId ? { itemId: form.itemId } : {}),
              title: form.title,
              subject: form.subject,
              difficulty: form.difficulty,
              description: form.description,
              constraints: form.constraints,
              publicTestCases,
              hiddenTestCases,
              status: form.status
            };
          }}
          renderFormFields={(form, setForm, mode) => (
            <div className="page-stack" style={{ gap: 'var(--space-3)' }}>
              <div className="adm-filter-bar">
                <div className="form-field">
                  <label htmlFor="code-id">Problem ID</label>
                  <input
                    id="code-id"
                    className="form-input"
                    disabled={mode === 'edit'}
                    value={form.itemId}
                    onChange={(e) => setForm({ ...form, itemId: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="code-subj">Subject</label>
                  <input
                    id="code-subj"
                    className="form-input"
                    required
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="code-diff">Difficulty</label>
                  <select
                    id="code-diff"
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
                <label htmlFor="code-title">Title</label>
                <input
                  id="code-title"
                  className="form-input"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label htmlFor="code-desc">Description</label>
                <textarea
                  id="code-desc"
                  className="form-textarea"
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label htmlFor="code-pub">Public Test Cases (JSON)</label>
                <textarea
                  id="code-pub"
                  className="form-textarea"
                  style={{ fontFamily: 'var(--font-mono)' }}
                  value={form.publicTestsJson}
                  onChange={(e) => setForm({ ...form, publicTestsJson: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label htmlFor="code-hid">Hidden Server Test Cases (JSON — Master Admin Only)</label>
                <textarea
                  id="code-hid"
                  className="form-textarea"
                  style={{ fontFamily: 'var(--font-mono)' }}
                  value={form.hiddenTestsJson}
                  onChange={(e) => setForm({ ...form, hiddenTestsJson: e.target.value })}
                />
              </div>
            </div>
          )}
        />
      )}
    </div>
  );
}
