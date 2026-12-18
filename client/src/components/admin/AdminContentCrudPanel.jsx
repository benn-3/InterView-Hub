import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  RotateCcw,
  Globe,
  FileEdit,
  History,
  X,
  RefreshCw
} from 'lucide-react';
import { masterAdminApi } from '../../services/api';
import AdminTable from './AdminTable';
import AdminPagination from './AdminPagination';
import ConfirmDialog from './ConfirmDialog';

export default function AdminContentCrudPanel({
  entityType,
  title,
  subtitle,
  columns = [],
  initialFormValues,
  buildPayload,
  mapRowToForm,
  renderFormFields
}) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [editorModal, setEditorModal] = useState({ open: false, mode: 'create', itemId: null, form: initialFormValues() });
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, action: '', row: null });
  const [versionsModal, setVersionsModal] = useState({ open: false, itemId: '', versions: [], loading: false });

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await masterAdminApi.listContent(entityType, {
        search,
        status: statusFilter,
        includeDeleted,
        page,
        limit: 15
      });
      setItems(res?.items || []);
      setTotal(res?.total || 0);
    } catch (err) {
      setError(err.message || `Failed to load ${entityType}.`);
    } finally {
      setLoading(false);
    }
  }, [entityType, search, statusFilter, includeDeleted, page]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const openCreateModal = () => {
    setEditorModal({
      open: true,
      mode: 'create',
      itemId: null,
      form: initialFormValues()
    });
  };

  const openEditModal = (row) => {
    setEditorModal({
      open: true,
      mode: 'edit',
      itemId: row.itemId,
      form: mapRowToForm ? mapRowToForm(row) : { ...initialFormValues(), ...row }
    });
  };

  const handleSaveEditor = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      const payload = buildPayload ? buildPayload(editorModal.form, editorModal.mode) : editorModal.form;
      if (editorModal.mode === 'create') {
        await masterAdminApi.createContentItem(entityType, payload);
        setFeedback(`Created ${entityType} item successfully.`);
      } else {
        await masterAdminApi.updateContentItem(entityType, editorModal.itemId, payload);
        setFeedback(`Updated ${editorModal.itemId} (saved new version snapshot).`);
      }
      setEditorModal((prev) => ({ ...prev, open: false }));
      await loadItems();
    } catch (err) {
      setError(err.message || 'Could not save content item.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (row) => {
    const nextStatus = row.status === 'published' ? 'draft' : 'published';
    setError('');
    setFeedback('');
    try {
      await masterAdminApi.toggleContentPublish(entityType, row.itemId, nextStatus);
      setFeedback(`${row.itemId} set to ${nextStatus}.`);
      await loadItems();
    } catch (err) {
      setError(err.message || 'Failed to update publish status.');
    }
  };

  const handleConfirmDeleteOrRestore = async () => {
    const { action, row } = deleteConfirm;
    if (!row) return;
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      if (action === 'delete') {
        await masterAdminApi.softDeleteContentItem(entityType, row.itemId);
        setFeedback(`${row.itemId} soft-deleted.`);
      } else {
        await masterAdminApi.restoreContentItem(entityType, row.itemId);
        setFeedback(`${row.itemId} restored.`);
      }
      setDeleteConfirm({ open: false, action: '', row: null });
      await loadItems();
    } catch (err) {
      setError(err.message || 'Content lifecycle operation failed.');
    } finally {
      setSaving(false);
    }
  };

  const openVersions = async (row) => {
    setVersionsModal({ open: true, itemId: row.itemId, versions: [], loading: true });
    try {
      const res = await masterAdminApi.getContentVersions(entityType, row.itemId);
      setVersionsModal({
        open: true,
        itemId: row.itemId,
        versions: res?.versions || [],
        loading: false
      });
    } catch (err) {
      setVersionsModal((prev) => ({ ...prev, loading: false }));
      setError(err.message || 'Failed to load version history.');
    }
  };

  const mergedColumns = [
    ...columns,
    {
      key: 'lifecycle',
      header: 'Publish / Version',
      render: (row) => (
        <div className="adm-actions-row">
          <span className={`adm-pill ${row.status === 'published' ? 'adm-pill--success' : 'adm-pill--warning'}`}>
            {row.status}
          </span>
          <span className="adm-pill">v{row.version || 1}</span>
          {row.isDeleted && <span className="adm-pill adm-pill--danger">Deleted</span>}
        </div>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="adm-actions-row">
          <button type="button" className="btn-ghost" onClick={() => openEditModal(row)} title="Edit item">
            <Edit3 size={14} /> Edit
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => handleTogglePublish(row)}
            disabled={row.isDeleted}
          >
            {row.status === 'published' ? <FileEdit size={14} /> : <Globe size={14} />}
            <span>{row.status === 'published' ? 'Unpublish' : 'Publish'}</span>
          </button>
          <button type="button" className="btn-ghost" onClick={() => openVersions(row)} title="View version history">
            <History size={14} /> Versions
          </button>
          {row.isDeleted ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setDeleteConfirm({ open: true, action: 'restore', row })}
            >
              <RotateCcw size={14} /> Restore
            </button>
          ) : (
            <button
              type="button"
              className="btn-danger"
              onClick={() => setDeleteConfirm({ open: true, action: 'delete', row })}
            >
              <Trash2 size={14} /> Delete
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="page-stack">
      <header className="page-header">
        <div className="page-header-meta">
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">{subtitle}</p>
        </div>

        <div className="adm-actions-row">
          <button type="button" className="btn-secondary" onClick={loadItems} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="btn-primary" onClick={openCreateModal}>
            <Plus size={15} /> New Item
          </button>
        </div>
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

      <section className="surface-card adm-filter-bar" aria-label="Content filters">
        <div className="form-field">
          <label htmlFor={`adm-search-${entityType}`}>Search ID, Subject, or Title</label>
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              aria-hidden="true"
              style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
            />
            <input
              id={`adm-search-${entityType}`}
              type="search"
              className="form-input"
              style={{ paddingLeft: '2rem' }}
              placeholder="Search items..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor={`adm-status-${entityType}`}>Publish State</label>
          <select
            id={`adm-status-${entityType}`}
            className="form-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All States</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>

        <div className="form-field" style={{ justifyContent: 'flex-end' }}>
          <label className="adm-actions-row" style={{ cursor: 'pointer', minHeight: '38px' }}>
            <input
              type="checkbox"
              checked={includeDeleted}
              onChange={(e) => {
                setIncludeDeleted(e.target.checked);
                setPage(1);
              }}
            />
            <span>Show soft-deleted items</span>
          </label>
        </div>
      </section>

      <AdminTable
        columns={mergedColumns}
        rows={items}
        rowKey={(r) => r.itemId}
        loading={loading}
        emptyMessage={`No ${entityType} items found. Run Canonical Migration if database collections are empty.`}
      />

      <AdminPagination page={page} limit={15} total={total} onPageChange={setPage} />

      {/* Create / Edit Modal */}
      {editorModal.open && (
        <div className="adm-modal-backdrop" role="dialog" aria-modal="true">
          <form onSubmit={handleSaveEditor} className="adm-modal-panel adm-modal-panel--wide">
            <div className="adm-stat-top">
              <h2 className="adm-card-title">
                {editorModal.mode === 'create' ? `Create ${entityType} Item` : `Edit ${editorModal.itemId}`}
              </h2>
              <button
                type="button"
                className="adm-icon-btn"
                onClick={() => setEditorModal((prev) => ({ ...prev, open: false }))}
                aria-label="Close editor"
              >
                <X size={16} />
              </button>
            </div>

            {renderFormFields(
              editorModal.form,
              (nextForm) => setEditorModal((prev) => ({ ...prev, form: nextForm })),
              editorModal.mode
            )}

            <div className="adm-modal-actions">
              <button
                type="button"
                className="btn-secondary"
                disabled={saving}
                onClick={() => setEditorModal((prev) => ({ ...prev, open: false }))}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Item'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Soft Delete / Restore Confirmation */}
      <ConfirmDialog
        open={deleteConfirm.open}
        title={deleteConfirm.action === 'delete' ? 'Soft Delete Content Item' : 'Restore Content Item'}
        message={
          deleteConfirm.action === 'delete'
            ? `Soft-delete "${deleteConfirm.row?.itemId}"? It will be hidden from students immediately while preserving version history for recovery.`
            : `Restore "${deleteConfirm.row?.itemId}" from soft-deleted state?`
        }
        confirmLabel={deleteConfirm.action === 'delete' ? 'Soft Delete' : 'Restore'}
        variant={deleteConfirm.action === 'delete' ? 'danger' : 'primary'}
        loading={saving}
        onConfirm={handleConfirmDeleteOrRestore}
        onCancel={() => setDeleteConfirm({ open: false, action: '', row: null })}
      />

      {/* Version History Modal */}
      {versionsModal.open && (
        <div className="adm-modal-backdrop" role="dialog" aria-modal="true">
          <div className="adm-modal-panel adm-modal-panel--wide">
            <div className="adm-stat-top">
              <h2 className="adm-card-title">
                <History size={17} /> Version History: {versionsModal.itemId}
              </h2>
              <button
                type="button"
                className="adm-icon-btn"
                onClick={() => setVersionsModal({ open: false, itemId: '', versions: [], loading: false })}
                aria-label="Close version history"
              >
                <X size={16} />
              </button>
            </div>

            {versionsModal.loading ? (
              <div>Loading snapshots...</div>
            ) : versionsModal.versions.length === 0 ? (
              <div style={{ color: 'var(--text-secondary)' }}>No recorded version snapshots yet.</div>
            ) : (
              <div className="adm-list-stack">
                {versionsModal.versions.map((ver, idx) => (
                  <div key={ver._id || idx} className="adm-list-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                    <div className="adm-stat-top">
                      <strong>v{ver.versionNumber} · {ver.action}</strong>
                      <span style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>
                        {ver.changedByEmail} · {ver.createdAt ? new Date(ver.createdAt).toLocaleString() : '—'}
                      </span>
                    </div>
                    {ver.changeNote && (
                      <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-secondary)' }}>
                        {ver.changeNote}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
