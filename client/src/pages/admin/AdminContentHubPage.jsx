import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Database, FolderKanban, HelpCircle, Layers, BookOpen, Code2, UploadCloud } from 'lucide-react';
import { masterAdminApi } from '../../services/api';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminContentCrudPanel from '../../components/admin/AdminContentCrudPanel';

export default function AdminContentHubPage() {
  const [summary, setSummary] = useState(null);
  const [migrating, setMigrating] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadSummary = useCallback(async () => {
    try {
      const res = await masterAdminApi.getContentSummary();
      if (res?.summary) setSummary(res.summary);
    } catch (e) {
      setErr(e.message || 'Failed to load content summary.');
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleMigrate = async () => {
    setMigrating(true);
    setMsg('');
    setErr('');
    try {
      const res = await masterAdminApi.migrateContent();
      if (res?.totals) setSummary(res.totals);
      setMsg(res?.message || 'Canonical content synchronized to database.');
    } catch (e) {
      setErr(e.message || 'Migration failed.');
    } finally {
      setMigrating(false);
    }
  };

  return (
    <div className="page-stack">
      <section className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <div className="adm-stat-top" style={{ flexWrap: 'wrap' }}>
          <div>
            <h2 className="adm-card-title">
              <Database size={18} /> Database Content Hub &amp; Canonical Migration
            </h2>
            <p style={{ margin: '0.25rem 0 0', fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)' }}>
              Synchronize code-managed subjects, MCQs, flashcards, Markdown study guides, and coding problems cleanly into MongoDB with version snapshots.
            </p>
          </div>
          <button type="button" className="btn-primary" onClick={handleMigrate} disabled={migrating}>
            <UploadCloud size={15} /> {migrating ? 'Migrating...' : 'Sync Canonical Content to DB'}
          </button>
        </div>

        {msg && <div className="status-banner status-banner--success">{msg}</div>}
        {err && <div className="status-banner status-banner--danger">{err}</div>}

        <div className="adm-kpi-grid">
          <AdminStatCard label="Subjects" value={summary?.subjects ?? 0} icon={FolderKanban} tone="info" />
          <AdminStatCard label="MCQs" value={summary?.mcqs ?? 0} icon={HelpCircle} tone="success" />
          <AdminStatCard label="Flashcards" value={summary?.flashcards ?? 0} icon={Layers} tone="warning" />
          <AdminStatCard label="Study Guides" value={summary?.materials ?? 0} icon={BookOpen} tone="neutral" />
          <AdminStatCard label="Coding Problems" value={summary?.coding ?? 0} icon={Code2} tone="info" />
        </div>

        <div className="adm-actions-row">
          <Link to="/master-admin/mcqs" className="btn-secondary">Manage MCQs</Link>
          <Link to="/master-admin/flashcards" className="btn-secondary">Manage Flashcards</Link>
          <Link to="/master-admin/materials" className="btn-secondary">Manage Study Guides &amp; Coding</Link>
        </div>
      </section>

      <AdminContentCrudPanel
        entityType="subjects"
        title="Subjects Registry"
        subtitle="Manage subject taxonomy metadata, publishing state, and version history."
        columns={[
          { key: 'itemId', header: 'Slug / ID' },
          {
            key: 'title',
            header: 'Title',
            render: (row) => (
              <div>
                <strong>{row.title}</strong>
                <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>{row.category}</div>
              </div>
            )
          }
        ]}
        initialFormValues={() => ({
          itemId: '',
          title: '',
          shortTitle: '',
          category: 'Core Computer Science',
          description: '',
          status: 'published'
        })}
        mapRowToForm={(r) => ({
          itemId: r.itemId || '',
          title: r.title || '',
          shortTitle: r.shortTitle || '',
          category: r.category || 'Core Computer Science',
          description: r.description || '',
          status: r.status || 'published'
        })}
        renderFormFields={(form, setForm, mode) => (
          <div className="page-stack" style={{ gap: 'var(--space-3)' }}>
            <div className="form-field">
              <label htmlFor="subj-id">Subject Slug ID</label>
              <input
                id="subj-id"
                className="form-input"
                required
                disabled={mode === 'edit'}
                value={form.itemId}
                onChange={(e) => setForm({ ...form, itemId: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="subj-title">Title</label>
              <input
                id="subj-title"
                className="form-input"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="subj-short">Short Title</label>
              <input
                id="subj-short"
                className="form-input"
                required
                value={form.shortTitle}
                onChange={(e) => setForm({ ...form, shortTitle: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="subj-cat">Category</label>
              <input
                id="subj-cat"
                className="form-input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="subj-desc">Description</label>
              <textarea
                id="subj-desc"
                className="form-textarea"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>
        )}
      />
    </div>
  );
}
