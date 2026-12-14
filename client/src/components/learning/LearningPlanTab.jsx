import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle, Clock, RefreshCw } from 'lucide-react';
import ProgressBar from '../common/ProgressBar';

const DURATION_PRESETS = [
  { minutes: 30, label: '30 mins' },
  { minutes: 60, label: '1 hour' },
  { minutes: 120, label: '2 hours' },
  { minutes: 180, label: '3 hours' },
];

export default function LearningPlanTab({
  plan,
  planDuration,
  planFocusSubject,
  planLoading,
  canonicalSubjects = [],
  weeklyTargets,
  onGeneratePlan,
  onToggleTask,
}) {
  return (
    <div className="page-stack">
      <section className="surface-card lh-planner-bar" aria-labelledby="lh-planner-heading">
        <div>
          <h2 id="lh-planner-heading" className="lh-section-title">
            Daily Study Planner
          </h2>
          <p className="lh-section-sub">
            Prioritizes overdue revisions, weak areas, and incomplete high-yield topics within your daily budget
          </p>
        </div>

        <div className="lh-planner-controls">
          {DURATION_PRESETS.map((p) => (
            <button
              key={p.minutes}
              type="button"
              onClick={() => onGeneratePlan(p.minutes, planFocusSubject)}
              disabled={planLoading}
              className={planDuration === p.minutes ? 'btn-primary' : 'btn-secondary'}
              style={{ minHeight: '34px', padding: '0.35rem 0.75rem' }}
            >
              {p.label}
            </button>
          ))}

          <label htmlFor="lh-plan-focus-select" className="sr-only">
            Focus subject
          </label>
          <select
            id="lh-plan-focus-select"
            className="form-select"
            style={{ width: 'auto', minHeight: '34px' }}
            value={planFocusSubject}
            onChange={(e) => onGeneratePlan(planDuration, e.target.value)}
          >
            <option value="all">Balanced (All Weak Areas)</option>
            {canonicalSubjects.map((s) => (
              <option key={s.slug} value={s.slug}>
                Focus: {s.shortTitle}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => onGeneratePlan(planDuration, planFocusSubject)}
            disabled={planLoading}
            style={{ minHeight: '34px' }}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>{planLoading ? 'Updating...' : 'Regenerate Plan'}</span>
          </button>
        </div>
      </section>

      {plan && (
        <section className="surface-card" aria-label="Today's scheduled tasks">
          <div className="safe-grid-sm" style={{ marginBottom: 'var(--space-4)' }}>
            <div className="kpi-tile">
              <span className="kpi-label">Plan Completion</span>
              <span className="kpi-value" style={{ fontSize: '1.45rem', color: 'var(--status-success-text)' }}>
                {plan.completionPercent}% ({plan.completedCount}/{plan.tasks?.length || 0})
              </span>
            </div>
            <div className="kpi-tile">
              <span className="kpi-label">Estimated Time</span>
              <span className="kpi-value" style={{ fontSize: '1.45rem' }}>
                {plan.estimatedTotalMinutes} mins
              </span>
            </div>
            <div className="kpi-tile">
              <span className="kpi-label">Actual Logged Time</span>
              <span className="kpi-value" style={{ fontSize: '1.45rem', color: 'var(--accent-primary)' }}>
                {plan.actualStudyMinutes} mins
              </span>
            </div>
          </div>

          <ProgressBar
            progress={plan.completionPercent || 0}
            height={8}
            ariaLabel={`Daily study plan completion ${plan.completionPercent || 0}%`}
          />

          <div className="lh-list" style={{ marginTop: 'var(--space-5)' }}>
            {(plan.tasks || []).map((t) => (
              <div
                key={t.taskId}
                className={`lh-task-row ${t.completed ? 'is-done' : ''} ${t.priority === 'high' ? 'is-high' : ''}`}
              >
                <button
                  type="button"
                  className="lh-task-toggle"
                  onClick={() => onToggleTask(t.taskId, t.completed)}
                  aria-pressed={Boolean(t.completed)}
                >
                  {t.completed ? (
                    <CheckCircle2 size={20} color="var(--status-success-text)" style={{ marginTop: '2px', flexShrink: 0 }} aria-hidden="true" />
                  ) : (
                    <Circle size={20} color="var(--text-muted)" style={{ marginTop: '2px', flexShrink: 0 }} aria-hidden="true" />
                  )}
                  <div>
                    <div className="lh-task-title" style={{ fontSize: '0.94rem' }}>
                      {t.title}
                    </div>
                    <div style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {t.reason}
                    </div>
                    <div className="lh-task-sub" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                        <Clock size={11} aria-hidden="true" /> Est. {t.estimatedMinutes}m
                      </span>
                      <span>{t.subject}</span>
                    </div>
                  </div>
                </button>

                <Link to={t.link} className="btn-secondary" style={{ minHeight: '34px', padding: '0.35rem 0.8rem' }}>
                  <span>Open Activity</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {weeklyTargets && (
        <section className="surface-card" aria-labelledby="lh-weekly-targets-heading">
          <h3 id="lh-weekly-targets-heading" className="lh-section-title" style={{ marginBottom: 'var(--space-4)' }}>
            Weekly Learning Targets (Last 7 Days)
          </h3>
          <div className="lh-compact-grid">
            {[
              { label: 'Study Guides Completed', data: weeklyTargets.topics },
              { label: 'Quiz & Practice Questions', data: weeklyTargets.questions },
              { label: 'Flashcard Reviews', data: weeklyTargets.flashcards },
              { label: 'Coding & SQL Drills', data: weeklyTargets.codingAndSql },
            ].map((wt) => {
              const completed = wt.data?.completed || 0;
              const target = wt.data?.target || 0;
              const pct = Math.min(100, Math.round((completed / Math.max(1, target || 1)) * 100));
              return (
                <div key={wt.label} className="lh-mini-stat" style={{ padding: 'var(--space-4)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.45rem' }}>
                    <span>{wt.label}</span>
                    <span>
                      {completed}/{target}
                    </span>
                  </div>
                  <ProgressBar
                    progress={pct}
                    height={7}
                    ariaLabel={`${wt.label}: ${completed} of ${target}`}
                  />
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
