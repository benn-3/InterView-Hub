import React, { useState } from 'react';
import {
  Sun,
  Moon,
  Laptop,
  Trash2,
  RotateCcw,
  Bookmark,
  FileEdit,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Cloud,
  LogIn,
  LogOut,
  User as UserIcon
} from 'lucide-react';
import {
  clearBookmarks,
  clearNotes,
  resetProgress,
  resetAllData
} from '../utils/storage';
import { useProgress } from '../hooks/useProgress';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import ConfirmModal from '../components/common/ConfirmModal';
import GoogleLoginModal from '../components/auth/GoogleLoginModal';

export default function SettingsPage() {
  const { user, isAuthenticated, logout, updatePreferences } = useAuth();
  const { theme: currentTheme, setTheme } = useTheme();
  const [dailyTopicsGoal, setDailyTopicsGoal] = useState(() => user?.preferences?.dailyGoalTopics || 5);
  const [dailyQuestionsGoal, setDailyQuestionsGoal] = useState(() => user?.preferences?.dailyGoalQuestions || 8);
  const [confirmConfig, setConfirmConfig] = useState(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const progress = useProgress();

  const handleSaveGoals = async (e) => {
    e.preventDefault();
    const topicsVal = Math.min(50, Math.max(1, Number(dailyTopicsGoal) || 5));
    const questionsVal = Math.min(100, Math.max(1, Number(dailyQuestionsGoal) || 8));
    setDailyTopicsGoal(topicsVal);
    setDailyQuestionsGoal(questionsVal);
    if (isAuthenticated) {
      await updatePreferences({ dailyGoalTopics: topicsVal, dailyGoalQuestions: questionsVal });
      showNotice('Daily study goals updated and synced to cloud.');
    } else {
      showNotice('Daily study goals updated locally.');
    }
  };

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
    if (isAuthenticated) {
      updatePreferences({ theme: newTheme });
    }
    showNotice(`Theme updated to ${newTheme} mode.`);
  };

  const showNotice = (msg) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 3000);
  };

  const triggerAction = (type) => {
    if (type === 'bookmarks') {
      setConfirmConfig({
        title: 'Clear All Bookmarks?',
        message: 'This will remove all saved topics from your bookmarks list. Your study completion status will not be touched.',
        confirmText: 'Clear Bookmarks',
        isDanger: false,
        onConfirm: () => {
          clearBookmarks();
          progress.refresh();
          setConfirmConfig(null);
          showNotice('Bookmarks cleared successfully.');
        }
      });
    } else if (type === 'notes') {
      setConfirmConfig({
        title: 'Clear All Personal Notes?',
        message: 'This will delete all personal notes you have written on study topics and coding problems.',
        confirmText: 'Clear Notes',
        isDanger: false,
        onConfirm: () => {
          clearNotes();
          progress.refresh();
          setConfirmConfig(null);
          showNotice('All personal notes have been deleted.');
        }
      });
    } else if (type === 'progress') {
      setConfirmConfig({
        title: 'Reset Study Progress?',
        message: 'This will reset your completed topics, MCQ scores, coding status, and flashcard masteries to 0.',
        confirmText: 'Reset Progress',
        isDanger: true,
        onConfirm: () => {
          resetProgress();
          progress.refresh();
          setConfirmConfig(null);
          showNotice('Study progress has been reset.');
        }
      });
    } else if (type === 'all') {
      setConfirmConfig({
        title: 'Reset All Application Data?',
        message: 'This will completely erase all stored preferences, bookmarks, streaks, notes, and study history from LocalStorage.',
        confirmText: 'Erase Everything',
        isDanger: true,
        onConfirm: () => {
          resetAllData();
          progress.refresh();
          setConfirmConfig(null);
          showNotice('Application data has been reset to factory state.');
        }
      });
    }
  };

  return (
    <div className="page-stack" style={{ maxWidth: '820px' }}>
      <div className="page-header">
        <div>
          <span className="ot-eyebrow">Workspace Configuration</span>
          <h1 className="page-title" style={{ marginTop: '0.25rem' }}>Preferences & Settings</h1>
          <p className="page-subtitle">
            Configure application theme, daily targets, and cloud or browser storage controls.
          </p>
        </div>
      </div>

      {statusMessage && (
        <div className="status-banner status-banner-success" style={{ padding: '0.85rem 1.25rem', borderRadius: 'var(--radius-md)' }}>
          <CheckCircle2 size={18} />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Google Account & Cloud Synchronization */}
      <div className="surface-card surface-card-padded">
        <h2 className="card-title" style={{ marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          {isAuthenticated ? <ShieldCheck size={20} color="var(--accent-success)" /> : <Cloud size={20} color="var(--accent-primary)" />}
          <span>Account & Cloud Sync</span>
        </h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
          {isAuthenticated
            ? 'Your account is connected via Google Single Sign-On. Study records are stored securely in MongoDB Atlas.'
            : 'Sign in with Google to backup your progress, sync bookmarks, and record quiz telemetry to your MongoDB Atlas cloud account.'}
        </p>

        {isAuthenticated ? (
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            padding: '1rem 1.25rem',
            borderRadius: 'var(--radius-lg)',
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-color)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              {user?.picture ? (
                <img src={user.picture} alt={user.name} style={{ width: '44px', height: '44px', borderRadius: '50%' }} />
              ) : (
                <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'var(--surface-navy)', color: 'var(--ot-cream)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                  {user?.name?.charAt(0) || 'U'}
                </div>
              )}
              <div>
                <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary)' }}>{user?.name}</div>
                <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>{user?.email}</div>
                <div style={{ fontSize: '0.74rem', color: 'var(--accent-success)', fontWeight: 600, marginTop: '0.2rem' }}>
                  Google Sub: {user?.googleSub?.slice(0, 12)}... • Active Session
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="btn-danger btn-sm"
            >
              <LogOut size={15} />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div style={{
            padding: '1.15rem 1.25rem',
            borderRadius: 'var(--radius-lg)',
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Guest Mode</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Progress is currently saved only in your local browser storage.
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLoginModalOpen(true)}
              className="btn-primary btn-sm"
            >
              <LogIn size={16} />
              <span>Sign In with Google</span>
            </button>
          </div>
        )}
      </div>

      <GoogleLoginModal isOpen={loginModalOpen} onClose={() => setLoginModalOpen(false)} />

      {/* Theme Selection */}
      <div className="surface-card surface-card-padded">
        <h2 className="card-title" style={{ marginBottom: '0.45rem' }}>
          Display Theme
        </h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
          Switch between Warm Cream daylight editorial mode and Obsidian midnight contrast mode.
        </p>

        <div className="safe-grid-sm">
          {[
            { id: 'dark', label: 'Obsidian Dark', subtitle: 'Deep black & midnight navy', swatch: '#030409', ink: '#EFEEE3', icon: Moon },
            { id: 'light', label: 'Warm Cream Light', subtitle: 'Editorial parchment & ink', swatch: '#EFEEE3', ink: '#030409', icon: Sun }
          ].map(t => {
            const Icon = t.icon;
            const isSelected = currentTheme === t.id;
            return (
              <button
                type="button"
                key={t.id}
                onClick={() => handleThemeChange(t.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.85rem',
                  padding: '1rem 1.15rem',
                  borderRadius: 'var(--radius-lg)',
                  background: isSelected ? 'var(--surface-navy)' : 'var(--bg-tertiary)',
                  border: `1.5px solid ${isSelected ? 'var(--surface-navy)' : 'var(--border-color)'}`,
                  color: isSelected ? 'var(--ot-cream)' : 'var(--text-primary)',
                  textAlign: 'left',
                  transition: 'all var(--transition-fast)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Icon size={18} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{t.label}</div>
                    <div style={{ fontSize: '0.76rem', color: isSelected ? '#D0D7EA' : 'var(--text-secondary)' }}>{t.subtitle}</div>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '50%',
                    background: t.swatch,
                    border: `2px solid ${t.ink}`
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Daily Study Goals */}
      <div className="surface-card surface-card-padded">
        <h2 className="card-title" style={{ marginBottom: '0.45rem' }}>
          Daily Study Goals
        </h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
          Customize your daily targets shown on the Dashboard and synced with your profile.
        </p>

        <form onSubmit={handleSaveGoals} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '0.45rem' }}>
              Daily Topics Target (1–50)
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={dailyTopicsGoal}
              onChange={(e) => setDailyTopicsGoal(e.target.value)}
              className="form-input"
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '0.45rem' }}>
              Daily Coding/SQL Target (1–100)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={dailyQuestionsGoal}
              onChange={(e) => setDailyQuestionsGoal(e.target.value)}
              className="form-input"
            />
          </div>

          <button type="submit" className="btn-primary">
            Save Goals
          </button>
        </form>
      </div>

      {/* Data Management Actions */}
      <div className="surface-card surface-card-padded">
        <h2 className="card-title" style={{ marginBottom: '0.45rem' }}>
          Data & Cloud Sync Management
        </h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '1.35rem' }}>
          {isAuthenticated
            ? 'Clearing bookmarks or resetting progress updates both your browser storage and your MongoDB cloud profile.'
            : 'Progress is stored in your local browser storage until you sign in with Google.'}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {/* Clear Bookmarks */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1rem 1.15rem',
            borderRadius: 'var(--radius-lg)',
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-color)',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div>
              <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.92rem' }}>
                Clear Bookmarks
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Remove all pinned bookmarks from your repository
              </div>
            </div>
            <button type="button" onClick={() => triggerAction('bookmarks')} className="btn-secondary btn-sm">
              <Bookmark size={14} />
              <span>Clear Bookmarks</span>
            </button>
          </div>

          {/* Clear Notes */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1rem 1.15rem',
            borderRadius: 'var(--radius-lg)',
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-color)',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div>
              <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.92rem' }}>
                Clear Personal Notes
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Delete all topic notes and code annotations
              </div>
            </div>
            <button type="button" onClick={() => triggerAction('notes')} className="btn-secondary btn-sm">
              <FileEdit size={14} />
              <span>Clear Notes</span>
            </button>
          </div>

          {/* Reset Progress */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1rem 1.15rem',
            borderRadius: 'var(--radius-lg)',
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-color)',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div>
              <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.92rem' }}>
                Reset Preparation Progress
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Clear completion checks, MCQ scores and problem statuses
              </div>
            </div>
            <button
              type="button"
              onClick={() => triggerAction('progress')}
              className="btn-secondary btn-sm"
              style={{
                background: 'var(--status-warning-bg)',
                borderColor: 'var(--status-warning-border)',
                color: 'var(--status-warning-text)'
              }}
            >
              <RotateCcw size={14} />
              <span>Reset Progress</span>
            </button>
          </div>

          {/* Reset All Data */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1rem 1.15rem',
            borderRadius: 'var(--radius-lg)',
            background: 'var(--status-danger-bg)',
            border: '1px solid var(--status-danger-border)',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div>
              <div style={{ fontWeight: 700, color: 'var(--status-danger-text)', fontSize: '0.92rem' }}>
                Factory Reset (Delete Everything)
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Wipe all records, history, streaks, and settings permanently
              </div>
            </div>
            <button
              type="button"
              onClick={() => triggerAction('all')}
              className="btn-danger btn-sm"
            >
              <Trash2 size={14} />
              <span>Reset All Data</span>
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmConfig && (
        <ConfirmModal
          isOpen={true}
          title={confirmConfig.title}
          message={confirmConfig.message}
          confirmText={confirmConfig.confirmText}
          isDanger={confirmConfig.isDanger}
          onConfirm={confirmConfig.onConfirm}
          onCancel={() => setConfirmConfig(null)}
        />
      )}
    </div>
  );
}
