import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmModal({
  isOpen,
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  isDanger = false
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(3, 4, 9, 0.72)',
        backdropFilter: 'blur(6px)',
        padding: '1rem'
      }}
      onClick={onCancel}
    >
      <div
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-light)',
          borderRadius: 'var(--radius-xl)',
          maxWidth: '460px',
          width: '100%',
          padding: '1.75rem',
          boxShadow: 'var(--shadow-xl)',
          position: 'relative'
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
      >
        <button
          type="button"
          onClick={onCancel}
          className="btn-ghost"
          style={{
            position: 'absolute',
            top: '0.85rem',
            right: '0.85rem',
            minHeight: '32px',
            width: '32px',
            padding: 0
          }}
          aria-label="Close dialog"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 'var(--radius-md)',
              background: isDanger ? 'var(--status-danger-bg)' : 'var(--status-warning-bg)',
              color: isDanger ? 'var(--status-danger-text)' : 'var(--status-warning-text)',
              border: `1px solid ${isDanger ? 'var(--status-danger-border)' : 'var(--status-warning-border)'}`
            }}
          >
            <AlertTriangle size={22} aria-hidden="true" />
          </div>
          <div>
            <h3 id="confirm-modal-title" style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.4rem' }}>
              {title}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.55 }}>
              {message}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button type="button" onClick={onCancel} className="btn-secondary">
            {cancelText}
          </button>
          <button type="button" onClick={onConfirm} className={isDanger ? 'btn-danger' : 'btn-primary'}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
