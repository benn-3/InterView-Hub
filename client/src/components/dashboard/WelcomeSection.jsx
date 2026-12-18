import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Compass, ShieldCheck, WifiOff, Flame, Award } from 'lucide-react';
import ProgressBar from '../common/ProgressBar';

export default function WelcomeSection({
  greeting,
  displayName,
  formattedDate,
  focusLabel,
  subjectCount,
  isServerSynced,
  primaryAction,
  readiness,
  currentStreak = 0,
  longestStreak = 0,
}) {
  const readinessScore = readiness ? readiness.overallScore : 0;
  const readinessDisplay = readiness ? `${readiness.overallScore}` : '--';
  const readinessBand = readiness ? readiness.readinessBand : 'Baseline Pending';
  const evidenceText = readiness
    ? `${readiness.readyCategoriesCount}/7 core areas measured`
    : 'Complete a drill to compute readiness';

  return (
    <section className="dash-hero-band" aria-labelledby="dashboard-greeting">
      {/* Left Primary Navy Statement Block */}
      <div className="dash-hero-primary">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div className="dash-meta-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Calendar size={13} aria-hidden="true" />
              <span>{formattedDate}</span>
            </span>

            {focusLabel && (
              <span className="dash-focus-pill">
                <Compass size={12} aria-hidden="true" />
                <span>Track: {focusLabel}</span>
              </span>
            )}

            <span className={`dash-sync-pill ${isServerSynced ? 'dash-sync-pill--cloud' : 'dash-sync-pill--local'}`}>
              {isServerSynced ? (
                <>
                  <ShieldCheck size={12} aria-hidden="true" />
                  <span>Cloud Synced</span>
                </>
              ) : (
                <>
                  <WifiOff size={12} aria-hidden="true" />
                  <span>Local Mode</span>
                </>
              )}
            </span>
          </div>

          <h1 id="dashboard-greeting" className="dash-hero-title">
            {displayName ? `${greeting}, ${displayName}.` : `${greeting}.`}
          </h1>

          <p className="dash-hero-sub">
            Structured engineering mastery across {subjectCount} interview tracks, timed assessments, multi-language coding drills, and adaptive mock rounds.
          </p>
        </div>

        <div className="dash-welcome-actions">
          <Link to={primaryAction.to} className="btn-cream">
            <span>{primaryAction.label}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link to="/learning" className="dash-hero-outline-btn">
            Readiness Engine
          </Link>
          <Link to="/mock-interview" className="dash-hero-outline-btn">
            Mock Rounds
          </Link>
        </div>
      </div>

      {/* Right Warm Cream Readiness Contrast Card */}
      <div className="dash-hero-readiness">
        <div className="dash-readiness-eyebrow">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <span className="ot-eyebrow-dot" aria-hidden="true" />
            <span>Interview Readiness</span>
          </span>
          <Award size={16} color="#1937AD" aria-hidden="true" />
        </div>

        <div>
          <div className="dash-readiness-score-row">
            <div>
              <span className="dash-readiness-big">{readinessDisplay}</span>
              <span className="dash-readiness-denom">/100</span>
            </div>
            <span className="dash-readiness-band">{readinessBand}</span>
          </div>
          <p style={{ fontSize: '0.84rem', color: '#555B68', margin: '0.5rem 0 0.85rem', fontWeight: 500 }}>
            {evidenceText}
          </p>
          <ProgressBar
            progress={readiness ? readinessScore : 0}
            height={8}
            color="#1937AD"
            ariaLabel={`Interview readiness score ${readinessDisplay} out of 100`}
          />
        </div>

        <div className="dash-readiness-footer">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#171923' }}>
            <Flame size={15} color="#BE1809" aria-hidden="true" />
            <span>
              <strong>{currentStreak}</strong> day streak · Best {longestStreak}d
            </span>
          </span>
          <Link to="/learning?tab=diagnostic" style={{ color: '#1937AD', fontWeight: 700 }}>
            Diagnostic →
          </Link>
        </div>
      </div>
    </section>
  );
}
