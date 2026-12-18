import React from 'react';
import {
  BarChart3,
  CheckCircle2,
  Bookmark,
  AlertTriangle,
  Brain,
  Code2,
  Database,
  Layers,
  Flame,
  Trophy,
  Star,
  Activity,
  Cloud,
  ShieldCheck,
  LogIn
} from 'lucide-react';
import { useProgress } from '../hooks/useProgress';
import { useAuth } from '../context/AuthContext';
import ProgressBar from '../components/common/ProgressBar';
import GoogleLoginModal from '../components/auth/GoogleLoginModal';

export default function ProgressPage() {
  const analytics = useProgress();
  const { user, isAuthenticated } = useAuth();
  const [loginModalOpen, setLoginModalOpen] = React.useState(false);

  const metrics = [
    {
      title: 'Topics Completed',
      value: `${analytics.completedTopicsCount} / ${analytics.totalTopics}`,
      sub: `${analytics.remainingTopicsCount} topics remaining`,
      icon: CheckCircle2,
      color: 'var(--accent-success)'
    },
    {
      title: 'Current Streak',
      value: `${analytics.streak.currentStreak} Days`,
      sub: `Longest: ${analytics.streak.longestStreak} days`,
      icon: Flame,
      color: '#f97316'
    },
    {
      title: 'MCQ Accuracy',
      value: `${analytics.practice.mcqAccuracy}%`,
      sub: `${analytics.practice.totalMCQsAttempted} questions attempted`,
      icon: Brain,
      color: 'var(--accent-primary)'
    },
    {
      title: 'Coding Solved',
      value: `${analytics.practice.codingSolvedCount}`,
      sub: `${analytics.practice.codingReviewCount} flagged for review`,
      icon: Code2,
      color: 'var(--accent-secondary)'
    },
    {
      title: 'SQL Solved',
      value: `${analytics.practice.sqlSolvedCount}`,
      sub: `Relational schema drills`,
      icon: Database,
      color: '#3b82f6'
    },
    {
      title: 'Flashcards Reviewed',
      value: `${analytics.practice.flashcardsReviewedCount}`,
      sub: `Concept cards mastered`,
      icon: Layers,
      color: 'var(--accent-warning)'
    },
    {
      title: 'Bookmarked Topics',
      value: `${analytics.bookmarksCount}`,
      sub: `Pinned for rapid review`,
      icon: Bookmark,
      color: 'var(--accent-warning)'
    },
    {
      title: 'Needs Revision',
      value: `${analytics.difficultCount}`,
      sub: `Marked as difficult`,
      icon: AlertTriangle,
      color: 'var(--accent-danger)'
    }
  ];

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="ot-eyebrow">Telemetry</span>
          <h1 className="page-title" style={{ marginTop: '0.25rem' }}>Preparation Analytics & Progress</h1>
          <p className="page-subtitle">
            Comprehensive telemetry of your study pace, conceptual mastery, and practice consistency.
          </p>
        </div>
      </div>

      {/* Account Sync Banner */}
      <div
        className={`status-banner ${isAuthenticated ? 'status-banner-success' : 'status-banner-info'}`}
        style={{
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          padding: '1rem 1.25rem',
          borderRadius: 'var(--radius-lg)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {isAuthenticated ? <ShieldCheck size={20} /> : <Cloud size={20} />}
          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {isAuthenticated ? `Cloud Connected: ${user?.email}` : 'Guest Mode (Local Browser Storage)'}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              {isAuthenticated
                ? 'Your study progress, bookmarks, and quiz attempts are backed up to MongoDB Atlas.'
                : 'Sign in with Google to sync your study telemetry and bookmarks across all your devices.'}
            </div>
          </div>
        </div>

        {!isAuthenticated && (
          <button
            type="button"
            onClick={() => setLoginModalOpen(true)}
            className="btn-primary btn-sm"
          >
            <LogIn size={14} />
            <span>Sign In with Google</span>
          </button>
        )}
      </div>

      <GoogleLoginModal isOpen={loginModalOpen} onClose={() => setLoginModalOpen(false)} />

      {/* Hero Overview Card */}
      <div className="ot-hero-band" style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1.25rem' }}>
          <div>
            <span className="ot-eyebrow" style={{ color: '#EFEEE3' }}>
              Overall Readiness Index
            </span>
            <div
              style={{
                fontSize: 'clamp(2.5rem, 5vw, 3.5rem)',
                fontWeight: 800,
                color: '#FFFFFF',
                lineHeight: 1.05,
                marginTop: '0.35rem',
                fontFamily: 'var(--font-heading)',
                letterSpacing: '-0.04em',
                fontVariantNumeric: 'tabular-nums'
              }}
            >
              {analytics.overallPercentage}%
            </div>
          </div>

          <div
            className="ot-contrast-cream"
            style={{
              padding: '0.85rem 1.25rem',
              borderRadius: 'var(--radius-lg)',
              minWidth: '210px'
            }}
          >
            <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#555B68', display: 'block' }}>
              Preparedness Status
            </span>
            <div
              style={{
                fontSize: '1.15rem',
                fontWeight: 800,
                marginTop: '0.2rem',
                fontFamily: 'var(--font-heading)',
                color: analytics.overallPercentage > 60 ? '#091755' : '#BE1809'
              }}
            >
              {analytics.overallPercentage > 75
                ? 'Interview Ready'
                : analytics.overallPercentage > 40
                  ? 'Solid Progress'
                  : 'Building Foundation'}
            </div>
          </div>
        </div>

        <ProgressBar progress={analytics.overallPercentage} height={12} color="#EFEEE3" />
      </div>

      {/* Metrics Grid */}
      <div className="safe-grid-sm">
        {metrics.map((m, idx) => {
          const Icon = m.icon;
          return (
            <div key={idx} className="surface-card surface-card-padded">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {m.title}
                </span>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: m.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Icon size={17} />
                </div>
              </div>
              <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem', fontFamily: 'var(--font-heading)', fontVariantNumeric: 'tabular-nums' }}>
                {m.value}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {m.sub}
              </div>
            </div>
          );
        })}
      </div>

      {/* Subject-Wise Progress Breakdown */}
      <div className="surface-card surface-card-padded">
        <div style={{ marginBottom: '1.5rem' }}>
          <span className="ot-eyebrow">Curriculum Coverage</span>
          <h2 className="section-title" style={{ marginTop: '0.2rem' }}>
            Subject-Wise Completion Breakdown
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {analytics.subjectProgress.map((subj) => (
            <div key={subj.slug}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', fontSize: '0.9rem', gap: '0.75rem', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {subj.name}
                </span>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                  {subj.completed} / {subj.total} Topics ({subj.percent}%)
                </span>
              </div>
              <ProgressBar progress={subj.percent} height={8} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
