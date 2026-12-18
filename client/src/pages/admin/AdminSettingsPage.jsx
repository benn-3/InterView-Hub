import React, { useEffect, useState, useCallback } from 'react';
import { Save, Settings, RefreshCw } from 'lucide-react';
import { masterAdminApi } from '../../services/api';
import ConfirmDialog from '../../components/admin/ConfirmDialog';

export default function AdminSettingsPage() {
  const [form, setForm] = useState({
    platformName: 'Interview Hub',
    maintenanceMode: false,
    maintenanceMessage: 'Scheduled platform maintenance is in progress.',
    allowNewRegistrations: true,
    allowAiMockInterviews: true,
    allowCodingWorkspace: true,
    defaultDailyGoalTopics: 5,
    defaultDailyGoalQuestions: 8,
    sessionTtlDays: 14
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await masterAdminApi.getSettings();
      if (res?.settings) {
        setForm({
          platformName: res.settings.platformName || 'Interview Hub',
          maintenanceMode: Boolean(res.settings.maintenanceMode),
          maintenanceMessage: res.settings.maintenanceMessage || '',
          allowNewRegistrations: res.settings.allowNewRegistrations !== false,
          allowAiMockInterviews: res.settings.allowAiMockInterviews !== false,
          allowCodingWorkspace: res.settings.allowCodingWorkspace !== false,
          defaultDailyGoalTopics: Number(res.settings.defaultDailyGoalTopics || 5),
          defaultDailyGoalQuestions: Number(res.settings.defaultDailyGoalQuestions || 8),
          sessionTtlDays: Number(res.settings.sessionTtlDays || 14)
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to load platform settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const executeSave = async () => {
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      const res = await masterAdminApi.updateSettings(form);
      setFeedback(res?.message || 'Platform settings updated.');
      setConfirmOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to save platform settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (form.maintenanceMode || !form.allowNewRegistrations) {
      setConfirmOpen(true);
      return;
    }
    executeSave();
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div className="page-header-meta">
          <span className="ot-eyebrow">System Governance</span>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <Settings size={24} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
            <span>Platform Settings</span>
          </h1>
          <p className="page-subtitle">
            Manage platform-wide registration policies, feature toggles, and default study goal thresholds.
          </p>
        </div>

        <button type="button" className="btn-secondary" onClick={loadSettings} disabled={loading}>
          <RefreshCw size={15} /> Reload
        </button>
      </header>

      {error && <div className="status-banner status-banner--danger">{error}</div>}
      {feedback && <div className="status-banner status-banner--success">{feedback}</div>}

      <form onSubmit={handleSubmit} className="surface-card page-stack" style={{ gap: 'var(--space-5)' }}>
        <div className="adm-filter-bar">
          <div className="form-field">
            <label htmlFor="adm-set-name">Platform Display Name</label>
            <input
              id="adm-set-name"
              className="form-input"
              required
              value={form.platformName}
              onChange={(e) => setForm({ ...form, platformName: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="adm-set-topics">Default Daily Topic Goal</label>
            <input
              id="adm-set-topics"
              type="number"
              min={1}
              max={50}
              className="form-input"
              value={form.defaultDailyGoalTopics}
              onChange={(e) => setForm({ ...form, defaultDailyGoalTopics: Number(e.target.value) })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="adm-set-questions">Default Daily Question Goal</label>
            <input
              id="adm-set-questions"
              type="number"
              min={1}
              max={100}
              className="form-input"
              value={form.defaultDailyGoalQuestions}
              onChange={(e) => setForm({ ...form, defaultDailyGoalQuestions: Number(e.target.value) })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="adm-set-ttl">Session TTL (Days)</label>
            <input
              id="adm-set-ttl"
              type="number"
              min={1}
              max={90}
              className="form-input"
              value={form.sessionTtlDays}
              onChange={(e) => setForm({ ...form, sessionTtlDays: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="adm-list-stack">
          <label className="adm-list-item" style={{ cursor: 'pointer' }}>
            <div>
              <strong>Allow New Google Sign-Up Registrations</strong>
              <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-secondary)' }}>
                When disabled, existing users can still sign in, but unknown Google emails are blocked.
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.allowNewRegistrations}
              onChange={(e) => setForm({ ...form, allowNewRegistrations: e.target.checked })}
            />
          </label>

          <label className="adm-list-item" style={{ cursor: 'pointer' }}>
            <div>
              <strong>Maintenance Mode Flag</strong>
              <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-secondary)' }}>
                Marks global platform maintenance status in system configuration.
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.maintenanceMode}
              onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
            />
          </label>

          <label className="adm-list-item" style={{ cursor: 'pointer' }}>
            <div>
              <strong>Enable AI Mock Interviews Module</strong>
              <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-secondary)' }}>
                Controls global availability flag for AI/rubric interview simulation.
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.allowAiMockInterviews}
              onChange={(e) => setForm({ ...form, allowAiMockInterviews: e.target.checked })}
            />
          </label>

          <label className="adm-list-item" style={{ cursor: 'pointer' }}>
            <div>
              <strong>Enable Coding Workspace Module</strong>
              <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-secondary)' }}>
                Controls global availability flag for coding challenge practice.
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.allowCodingWorkspace}
              onChange={(e) => setForm({ ...form, allowCodingWorkspace: e.target.checked })}
            />
          </label>
        </div>

        <div className="form-field">
          <label htmlFor="adm-set-maint-msg">Maintenance Message</label>
          <input
            id="adm-set-maint-msg"
            className="form-input"
            value={form.maintenanceMessage}
            onChange={(e) => setForm({ ...form, maintenanceMessage: e.target.value })}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn-primary" disabled={loading || saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Platform Settings'}
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Restricted Platform Configuration"
        message="You are enabling Maintenance Mode or disabling new user registrations. Apply these changes globally?"
        confirmLabel="Apply Settings"
        variant="danger"
        loading={saving}
        onConfirm={executeSave}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
