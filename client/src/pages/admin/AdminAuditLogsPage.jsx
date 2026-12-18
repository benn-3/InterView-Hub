import React, { useEffect, useState, useCallback } from 'react';
import { RefreshCw, ScrollText } from 'lucide-react';
import { masterAdminApi } from '../../services/api';
import AdminTable from '../../components/admin/AdminTable';
import AdminPagination from '../../components/admin/AdminPagination';

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [targetType, setTargetType] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await masterAdminApi.getAuditLogs({ targetType, page, limit: 25 });
      setLogs(res?.logs || []);
      setTotal(res?.total || 0);
    } catch (err) {
      setError(err.message || 'Failed to load audit logs.');
    } finally {
      setLoading(false);
    }
  }, [targetType, page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const columns = [
    {
      key: 'createdAt',
      header: 'Timestamp',
      render: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleString() : '—')
    },
    {
      key: 'action',
      header: 'Action',
      render: (r) => <span className="adm-pill adm-pill--info">{r.action}</span>
    },
    {
      key: 'actorEmail',
      header: 'Actor',
      render: (r) => (
        <div>
          <strong>{r.actorEmail}</strong>
          <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>{r.actorRole}</div>
        </div>
      )
    },
    {
      key: 'targetSummary',
      header: 'Target & Summary',
      render: (r) => (
        <div>
          <div>{r.targetSummary || '—'}</div>
          {r.targetId && (
            <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>
              {r.targetType}: {r.targetId}
            </div>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="page-stack">
      <header className="page-header">
        <div className="page-header-meta">
          <span className="ot-eyebrow">Security Trail</span>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <ScrollText size={24} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
            <span>Administrative Audit Logs</span>
          </h1>
          <p className="page-subtitle">
            Immutable record of Master Admin bootstrap, role mutations, user status changes, content revisions, and settings updates.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={loadLogs} disabled={loading}>
          <RefreshCw size={15} /> Refresh
        </button>
      </header>

      {error && <div className="status-banner status-banner--danger">{error}</div>}

      <section className="surface-card adm-filter-bar">
        <div className="form-field">
          <label htmlFor="adm-audit-target">Target Category</label>
          <select
            id="adm-audit-target"
            className="form-select"
            value={targetType}
            onChange={(e) => {
              setTargetType(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Categories</option>
            <option value="user">Users</option>
            <option value="admin">Admins</option>
            <option value="content">Curriculum Content</option>
            <option value="settings">Platform Settings</option>
          </select>
        </div>
      </section>

      <AdminTable
        columns={columns}
        rows={logs}
        loading={loading}
        emptyMessage="No administrative audit events recorded yet."
      />

      <AdminPagination page={page} limit={25} total={total} onPageChange={setPage} />
    </div>
  );
}
