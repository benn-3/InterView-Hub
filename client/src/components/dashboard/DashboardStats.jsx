import React from 'react';
import { BookOpen, Flame, Brain, Activity } from 'lucide-react';
import ProgressBar from '../common/ProgressBar';

export default function DashboardStats({
  loading,
  completedTopicsCount,
  totalTopics,
  overallPercentage,
  currentStreak,
  longestStreak,
  assessmentsValue,
  assessmentsSub,
  todayActivitiesCount,
  todayTopicsCount,
  targetTopics,
}) {
  if (loading) {
    return (
      <section aria-label="Learning overview loading" className="dash-bento-telemetry">
        {[1, 2, 3].map((i) => (
          <div key={i} className="dash-bento-card">
            <div className="dash-skeleton-line" style={{ height: '84px' }} />
          </div>
        ))}
      </section>
    );
  }

  return (
    <section aria-label="Learning overview" className="dash-bento-telemetry">
      {/* Wide Primary Curriculum + Assessment Progress Block */}
      <div className="dash-bento-wide">
        <div className="dash-bento-split">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <div className="dash-kpi-head">
              <span className="kpi-label">Curriculum Completed</span>
              <span className="dash-kpi-icon" aria-hidden="true">
                <BookOpen size={16} />
              </span>
            </div>
            <div className="kpi-value">
              {completedTopicsCount}
              <span style={{ fontSize: '0.55em', color: 'var(--text-muted)', fontWeight: 600 }}>
                /{totalTopics}
              </span>
            </div>
            <div className="kpi-sub">{overallPercentage}% study guides finished</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <div className="dash-kpi-head">
              <span className="kpi-label">Verified Assessments</span>
              <span className="dash-kpi-icon dash-kpi-icon--olive" aria-hidden="true">
                <Brain size={16} />
              </span>
            </div>
            <div className="kpi-value">{assessmentsValue}</div>
            <div className="kpi-sub">{assessmentsSub}</div>
          </div>
        </div>

        <ProgressBar
          progress={overallPercentage}
          height={7}
          color="var(--accent-primary)"
          ariaLabel={`Curriculum progress ${overallPercentage}%`}
        />
      </div>

      {/* High-Contrast Dark Obsidian Streak Block */}
      <div className="dash-bento-card dash-bento-card--streak">
        <div className="dash-kpi-head">
          <span className="kpi-label">Active Streak</span>
          <span className="dash-kpi-icon dash-kpi-icon--terracotta" aria-hidden="true">
            <Flame size={16} />
          </span>
        </div>
        <div>
          <div className="kpi-value">
            {currentStreak} {currentStreak === 1 ? 'Day' : 'Days'}
          </div>
          <div className="kpi-sub" style={{ marginTop: '0.25rem' }}>
            Personal record: {longestStreak} {longestStreak === 1 ? 'day' : 'days'}
          </div>
        </div>
      </div>

      {/* Daily Activity & Goal Card */}
      <div className="dash-bento-card">
        <div className="dash-kpi-head">
          <span className="kpi-label">Today&apos;s Pulse</span>
          <span className="dash-kpi-icon dash-kpi-icon--olive" aria-hidden="true">
            <Activity size={16} />
          </span>
        </div>
        <div>
          <div className="kpi-value">{todayActivitiesCount}</div>
          <div className="kpi-sub" style={{ marginTop: '0.25rem' }}>
            {todayTopicsCount}/{targetTopics} daily topic target
          </div>
        </div>
      </div>
    </section>
  );
}
