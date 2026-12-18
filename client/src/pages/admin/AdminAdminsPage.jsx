import React, { useEffect, useState, useCallback } from 'react';
import { ShieldPlus, ShieldOff, Lock, Save, RefreshCw } from 'lucide-react';
import { masterAdminApi } from '../../services/api';
import AdminTable from '../../components/admin/AdminTable';
import ConfirmDialog from '../../components/admin/ConfirmDialog';

export default function AdminAdminsPage() {
  const [admins, setAdmins] = useState([]);
  const [availablePermissions, setAvailablePermissions] = useState([]);
  const [candidateUsers, setCandidateUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState(['view_analytics']);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [adminsRes, usersRes] = await Promise.all([
        masterAdminApi.listAdmins(),
        masterAdminApi.listUsers({ role: 'user', status: 'active', page: 1, limit: 100 })
      ]);
      setAdmins(adminsRes?.admins || []);
      setAvailablePermissions(adminsRes?.availablePermissions || []);
      const candidates = usersRes?.users || [];
      setCandidateUsers(candidates);
      if (candidates.length > 0 && !selectedUserId) {
        setSelectedUserId(candidates[0].id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load administrators.');
    } finally {
      setLoading(false);
    }
  }, [selectedUserId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const togglePermission = (perm) => {
    setSelectedPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handlePromote = async (e) => {
    e.preventDefault();
    if (!selectedUserId) return;
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      const res = await masterAdminApi.promoteAdmin({
        userId: selectedUserId,
        permissions: selectedPermissions
      });
      setFeedback(res?.message || 'User promoted to Admin.');
      setSelectedUserId('');
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not promote user.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleExistingPermission = async (adminUser, perm) => {
    const current = Array.isArray(adminUser.permissions) ? adminUser.permissions : [];
    const next = current.includes(perm)
      ? current.filter((p) => p !== perm)
      : [...current, perm];
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      const res = await masterAdminApi.updateAdminPermissions(adminUser.id, next);
      setFeedback(res?.message || `Updated permissions for ${adminUser.email}`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to update permissions.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      const res = await masterAdminApi.revokeAdmin(revokeTarget.id);
      setFeedback(res?.message || `Revoked admin privileges from ${revokeTarget.email}`);
      setRevokeTarget(null);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to revoke admin privileges.');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Administrator',
      render: (row) => (
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>{row.name}</strong>
          <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>{row.email}</div>
        </div>
      )
    },
    {
      key: 'role',
      header: 'Tier',
      render: (row) =>
        row.role === 'master_admin' ? (
          <span className="adm-pill adm-pill--navy">
            <Lock size={11} aria-hidden="true" /> Master Admin (Primary)
          </span>
        ) : (
          <span className="adm-pill adm-pill--warning">Delegated Admin</span>
        )
    },
    {
      key: 'permissions',
      header: 'Delegated Permissions',
      render: (row) =>
        row.role === 'master_admin' ? (
          <span style={{ fontSize: 'var(--text-meta)', color: 'var(--text-secondary)' }}>
            All Master Admin &amp; system governance privileges
          </span>
        ) : (
          <div className="adm-actions-row">
            {availablePermissions.map((perm) => {
              const active = (row.permissions || []).includes(perm);
              return (
                <button
                  key={perm}
                  type="button"
                  disabled={saving}
                  className={active ? 'adm-pill adm-pill--success' : 'adm-pill'}
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleToggleExistingPermission(row, perm)}
                >
                  {perm}
                </button>
              );
            })}
          </div>
        )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) =>
        row.role === 'master_admin' ? (
          <span style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>Protected</span>
        ) : (
          <button
            type="button"
            className="btn-danger"
            disabled={saving}
            onClick={() => setRevokeTarget(row)}
          >
            <ShieldOff size={14} /> Revoke Admin
          </button>
        )
    }
  ];

  return (
    <div className="page-stack">
      <header className="page-header">
        <div className="page-header-meta">
          <span className="ot-eyebrow">
            <span className="ot-eyebrow-dot" aria-hidden="true" /> Delegation & Privileges
          </span>
          <h1 className="page-title">Admin Management</h1>
          <p className="page-subtitle">
            Promote active users to delegated admins, adjust permission flags, or revoke privileges. Primary Master Admin cannot be demoted.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={loadData} disabled={loading}>
          <RefreshCw size={15} /> Refresh
        </button>
      </header>

      {error && (
        <div className="status-banner status-banner--danger" role="alert">
          <span>{error}</span>
        </div>
      )}
      {feedback && (
        <div className="status-banner status-banner--success" role="status">
          <span>{feedback}</span>
        </div>
      )}

      {/* Promote User Form */}
      <section className="surface-card" aria-labelledby="adm-promote-heading">
        <h2 id="adm-promote-heading" className="adm-card-title" style={{ marginBottom: 'var(--space-3)' }}>
          <ShieldPlus size={17} aria-hidden="true" /> Promote User to Delegated Admin
        </h2>

        {candidateUsers.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            No eligible active student accounts available to promote right now.
          </p>
        ) : (
          <form onSubmit={handlePromote} className="page-stack" style={{ gap: 'var(--space-4)' }}>
            <div className="form-field">
              <label htmlFor="adm-promote-user">Select Active User</label>
              <select
                id="adm-promote-user"
                className="form-select"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                {candidateUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="form-label" style={{ marginBottom: 'var(--space-2)' }}>Initial Permissions</div>
              <div className="adm-actions-row">
                {availablePermissions.map((perm) => (
                  <label key={perm} className="adm-pill" style={{ cursor: 'pointer', padding: '0.35rem 0.7rem' }}>
                    <input
                      type="checkbox"
                      checked={selectedPermissions.includes(perm)}
                      onChange={() => togglePermission(perm)}
                    />
                    <span>{perm}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <button type="submit" className="btn-primary" disabled={saving || !selectedUserId}>
                <Save size={15} /> {saving ? 'Promoting...' : 'Promote to Admin'}
              </button>
            </div>
          </form>
        )}
      </section>

      <AdminTable
        columns={columns}
        rows={admins}
        loading={loading}
        emptyMessage="No administrators configured."
      />

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title="Revoke Admin Privileges"
        message={`Demote ${revokeTarget?.email} back to a standard student account ('user') and invalidate all active sessions?`}
        confirmLabel="Revoke Admin"
        variant="danger"
        loading={saving}
        onConfirm={handleConfirmRevoke}
        onCancel={() => setRevokeTarget(null)}
      />
    </div>
  );
}
