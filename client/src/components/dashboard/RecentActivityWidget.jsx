import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Brain,
  Code2,
  Layers,
  MessageSquareCode,
} from 'lucide-react';

const TYPE_ICON = {
  guide: BookOpen,
  quiz: Brain,
  flashcard: Layers,
  coding: Code2,
  interview: MessageSquareCode,
};

function formatShortDate(isoOrMs) {
  if (!isoOrMs) return '';
  const d = new Date(isoOrMs);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date();
  if (d.toDateString() === today.toDateString()) {
    return 'Today';
  }
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function RecentActivityWidget({ activities = [], loading = false }) {
  return (
    <section className="surface-card" aria-labelledby="dash-activity-heading">
      <div className="dash-section-header">
        <div>
          <h2 id="dash-activity-heading" className="dash-section-title">
            <Activity size={18} color="var(--accent-secondary)" aria-hidden="true" />
            <span>Recent Activity</span>
          </h2>
          <p className="dash-section-sub">
            Latest study completions, assessments, reviews &amp; interviews
          </p>
        </div>

        <Link to="/progress" className="dash-section-link">
          <span>Full analytics</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <div className="dash-list" aria-busy="true">
          <div className="dash-skeleton-line" />
          <div className="dash-skeleton-line" />
          <div className="dash-skeleton-line" />
        </div>
      ) : activities.length === 0 ? (
        <div className="dash-empty-box">
          <p>No recorded activity yet. Complete a study guide, quiz, flashcard review, or mock interview to see your timeline.</p>
          <Link to="/practice" className="btn-secondary">
            Start Practicing
          </Link>
        </div>
      ) : (
        <div className="dash-list">
          {activities.map((act) => {
            const Icon = TYPE_ICON[act.type] || Activity;
            return (
              <Link key={act.id} to={act.to} className="dash-activity-row">
                <div className="dash-activity-left">
                  <span className="dash-activity-icon" aria-hidden="true">
                    <Icon size={15} />
                  </span>
                  <div className="dash-item-text">
                    <span className="dash-item-title">{act.title}</span>
                    <span className="dash-item-meta">{act.subtitle}</span>
                  </div>
                </div>

                <div className="dash-activity-right">
                  {act.badge && <span className="dash-activity-score">{act.badge}</span>}
                  {act.timestamp && (
                    <span className="dash-activity-date">{formatShortDate(act.timestamp)}</span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
