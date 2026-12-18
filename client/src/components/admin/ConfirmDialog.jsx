import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmDialog({
  open = false,
  title = 'Confirm Action',
  message = '',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape' && !loading) onCancel?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div className="adm-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="adm-confirm-title">
      <div className="adm-modal-panel">
        <div className="adm-stat-top">
          <h2 id="adm-confirm-title" className="adm-card-title">
            <AlertTriangle
              size={18}
              style={{
                color:
                  variant === 'danger'
                    ? 'var(--status-danger-text)'
                    : 'var(--status-warning-text)'
              }}
              aria-hidden="true"
            />
            <span>{title}</span>
          </h2>
          <button
            type="button"
            className="adm-icon-btn"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close confirmation dialog"
          >
            <X size={16} />
          </button>
        </div>

        <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          {message}
        </p>

        <div className="adm-modal-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={variant === 'danger' ? 'btn-danger' : 'btn-primary'}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
