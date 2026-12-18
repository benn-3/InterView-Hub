import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  UserX,
  UserCheck,
  KeyRound,
  Eye,
  RefreshCw,
  X
} from 'lucide-react';
import { masterAdminApi } from '../../services/api';
import AdminTable from '../../components/admin/AdminTable';
import AdminPagination from '../../components/admin/AdminPagination';
import ConfirmDialog from '../../components/admin/ConfirmDialog';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [detailUser, setDetailUser] = useState(null);
  const [confirmState, setConfirmState] = useState({ open: false, type: '', user: null });
  const [actionLoading, setActionLoading] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await masterAdminApi.listUsers({
        search,
        role: roleFilter,
        status: statusFilter,
        page,
        limit: 20
      });
      setUsers(res?.users || []);
      setTotal(res?.total || 0);
    } catch (err) {
      setError(err.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openDetail = async (userId) => {
    try {
      const res = await masterAdminApi.getUserDetail(userId);
      if (res?.user) setDetailUser(res.user);
    } catch (err) {
      setError(err.message || 'Failed to fetch user detail.');
    }
  };

  const handleConfirmAction = async () => {
    const { type, user } = confirmState;
    if (!user) return;
    setActionLoading(true);
    setError('');
    setFeedback('');
    try {
      if (type === 'deactivate') {
        const res = await masterAdminApi.updateUserStatus(user.id, false);
        setFeedback(res?.message || `Deactivated ${user.email}`);
      } else if (type === 'reactivate') {
        const res = await masterAdminApi.updateUserStatus(user.id, true);
        setFeedback(res?.message || `Reactivated ${user.email}`);
      } else if (type === 'revoke_sessions') {
        const res = await masterAdminApi.revokeUserSessions(user.id);
        setFeedback(res?.message || `Revoked sessions for ${user.email}`);
      }
      setConfirmState({ open: false, type: '', user: null });
      await loadUsers();
    } catch (err) {
      setError(err.message || 'Administrative action failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Account',
      render: (row) => (
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>{row.name}</strong>
          <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>{row.email}</div>
        </div>
      )
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => (
        <span className={`adm-pill ${row.role === 'master_admin' ? 'adm-pill--navy' : row.role === 'admin' ? 'adm-pill--warning' : ''}`}>
          {row.role}
        </span>
      )
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (row) => (
        <span className={`adm-pill ${row.isActive ? 'adm-pill--success' : 'adm-pill--danger'}`}>
          {row.isActive ? 'Active' : 'Inactive'}
        </span>
      )
    },
    {
      key: 'progress',
      header: 'Progress',
      render: (row) => (
        <span style={{ fontSize: 'var(--text-meta)', color: 'var(--text-secondary)' }}>
          {row.studyStats?.completedLessonsCount || 0} guides · {row.studyStats?.codingSolvedCount || 0} coding
        </span>
      )
    },
    {
      key: 'lastLoginAt',
      header: 'Last Login',
      render: (row) => (row.lastLoginAt ? new Date(row.lastLoginAt).toLocaleDateString() : '—')
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="adm-actions-row">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => openDetail(row.id)}
            title="Inspect account activity"
          >
            <Eye size={14} /> Inspect
          </button>

          {row.role !== 'master_admin' && (
            <>
              {row.isActive ? (
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => setConfirmState({ open: true, type: 'deactivate', user: row })}
                >
                  <UserX size={14} /> Deactivate
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setConfirmState({ open: true, type: 'reactivate', user: row })}
                >
                  <UserCheck size={14} /> Reactivate
                </button>
              )}

              <button
                type="button"
                className="btn-secondary"
                onClick={() => setConfirmState({ open: true, type: 'revoke_sessions', user: row })}
                title="Invalidate active session cookies"
              >
                <KeyRound size={14} /> Revoke Sessions
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="page-stack">
      <header className="page-header">
        <div className="page-header-meta">
          <span className="ot-eyebrow">
            <span className="ot-eyebrow-dot" aria-hidden="true" /> Learner Accounts
          </span>
          <h1 className="page-title">User Management</h1>
          <p className="page-subtitle">
            Search learner accounts, inspect activity counts, deactivate/reactivate access, and revoke sessions.
          </p>
        </div>

        <button type="button" className="btn-secondary" onClick={loadUsers} disabled={loading}>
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

      <section className="surface-card adm-filter-bar" aria-label="User search filters">
        <div className="form-field">
          <label htmlFor="adm-user-search">Search Name or Email</label>
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)'
              }}
            />
            <input
              id="adm-user-search"
              type="search"
              className="form-input"
              style={{ paddingLeft: '2rem' }}
              placeholder="Filter users..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="adm-user-role">Role</label>
          <select
            id="adm-user-role"
            className="form-select"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Roles</option>
            <option value="user">Students (user)</option>
            <option value="admin">Admins (admin)</option>
            <option value="master_admin">Master Admin</option>
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="adm-user-status">Account Status</label>
          <select
            id="adm-user-status"
            className="form-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </section>

      <AdminTable
        columns={columns}
        rows={users}
        loading={loading}
        emptyMessage="No users match the selected filters."
      />

      <AdminPagination page={page} limit={20} total={total} onPageChange={setPage} />

      <ConfirmDialog
        open={confirmState.open}
        title={
          confirmState.type === 'deactivate'
            ? 'Deactivate User Account'
            : confirmState.type === 'reactivate'
              ? 'Reactivate User Account'
              : 'Revoke Active Sessions'
        }
        message={
          confirmState.type === 'deactivate'
            ? `Deactivating ${confirmState.user?.email} immediately invalidates all sessions and blocks future logins until reactivated.`
            : confirmState.type === 'reactivate'
              ? `Restore platform access for ${confirmState.user?.email}?`
              : `Force logout across all devices for ${confirmState.user?.email}?`
        }
        confirmLabel={
          confirmState.type === 'deactivate'
            ? 'Deactivate'
            : confirmState.type === 'reactivate'
              ? 'Reactivate'
              : 'Revoke Sessions'
        }
        variant={confirmState.type === 'reactivate' ? 'primary' : 'danger'}
        loading={actionLoading}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState({ open: false, type: '', user: null })}
      />

      {detailUser && (
        <div className="adm-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="adm-user-detail-title">
          <div className="adm-modal-panel">
            <div className="adm-stat-top">
              <h2 id="adm-user-detail-title" className="adm-card-title">{detailUser.name}</h2>
              <button
                type="button"
                className="adm-icon-btn"
                onClick={() => setDetailUser(null)}
                aria-label="Close user inspector"
              >
                <X size={16} />
              </button>
            </div>
            <div className="adm-list-stack">
              <div className="adm-list-item"><span>Email</span><strong>{detailUser.email}</strong></div>
              <div className="adm-list-item"><span>Role</span><strong>{detailUser.role}</strong></div>
              <div className="adm-list-item"><span>Status</span><strong>{detailUser.isActive ? 'Active' : 'Inactive'}</strong></div>
              <div className="adm-list-item"><span>Quiz Attempts</span><strong>{detailUser.activityCounts?.quizAttempts ?? 0}</strong></div>
              <div className="adm-list-item"><span>Flashcard Reviews</span><strong>{detailUser.activityCounts?.flashcardReviews ?? 0}</strong></div>
              <div className="adm-list-item"><span>Mock Interviews</span><strong>{detailUser.activityCounts?.mockInterviews ?? 0}</strong></div>
              <div className="adm-list-item"><span>Coding Submissions</span><strong>{detailUser.activityCounts?.codingSubmissions ?? 0}</strong></div>
            </div>
            <div className="adm-modal-actions">
              <button type="button" className="btn-primary" onClick={() => setDetailUser(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
