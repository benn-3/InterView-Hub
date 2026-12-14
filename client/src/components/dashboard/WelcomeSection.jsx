import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Compass, ShieldCheck, WifiOff } from 'lucide-react';

export default function WelcomeSection({
  greeting,
  displayName,
  formattedDate,
  focusLabel,
  subjectCount,
  isServerSynced,
  primaryAction,
}) {
  return (
    <section className="dash-welcome" aria-labelledby="dashboard-greeting">
      <div className="dash-welcome-main">
        <div className="dash-meta-row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <Calendar size={13} aria-hidden="true" />
            <span>{formattedDate}</span>
          </span>
          {focusLabel && (
            <span className="dash-focus-pill">
              <Compass size={12} aria-hidden="true" />
              <span>Focus: {focusLabel}</span>
            </span>
          )}
          <span className={`dash-sync-pill ${isServerSynced ? 'dash-sync-pill--cloud' : 'dash-sync-pill--local'}`}>
            {isServerSynced ? (
              <>
                <ShieldCheck size={12} aria-hidden="true" />
                <span>Synced</span>
              </>
            ) : (
              <>
                <WifiOff size={12} aria-hidden="true" />
                <span>Local Mode</span>
              </>
            )}
          </span>
        </div>

        <h1 id="dashboard-greeting" className="page-title">
          {displayName ? `${greeting}, ${displayName}` : `${greeting}`}
        </h1>

        <p className="page-subtitle">
          Track your daily study plan, readiness across {subjectCount} technical subjects, and interview drills.
        </p>
      </div>

      <div className="dash-welcome-actions">
        <Link to={primaryAction.to} className="btn-primary">
          <span>{primaryAction.label}</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
        <Link to="/learning" className="btn-secondary">
          Readiness Hub
        </Link>
      </div>
    </section>
  );
}
