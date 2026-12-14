import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, CheckCircle2, Circle, Clock } from 'lucide-react';
import ProgressBar from '../common/ProgressBar';

export default function DailyPlanWidget({
  loading,
  plan,
  togglingTaskId,
  onToggleTask,
}) {
  const tasks = plan?.tasks || [];
  const completedCount = plan?.completedCount ?? tasks.filter((t) => t.completed).length;
  const totalTasks = plan?.totalTasks ?? tasks.length;
  const completionPercent =
    plan?.completionPercent ?? (totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0);
  const actualMins = plan?.actualStudyMinutes || 0;
  const estimatedMins = plan?.estimatedTotalMinutes || tasks.reduce((sum, t) => sum + (Number(t.estimatedMinutes) || 0), 0);

  return (
    <section className="surface-card" aria-labelledby="dash-plan-heading">
      <div className="dash-section-header">
        <div>
          <h2 id="dash-plan-heading" className="dash-section-title">
            <Calendar size={18} color="var(--accent-primary)" aria-hidden="true" />
            <span>Today&apos;s Study Plan</span>
          </h2>
          <p className="dash-section-sub">
            {totalTasks > 0
              ? `${completedCount} of ${totalTasks} tasks done • ${actualMins}/${estimatedMins} min`
              : 'Personalized daily checklist'}
          </p>
        </div>

        <Link to="/learning?tab=plan" className="dash-section-link">
          <span>Manage plan</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <div className="dash-list" aria-busy="true">
          <div className="dash-skeleton-line" />
          <div className="dash-skeleton-line" />
          <div className="dash-skeleton-line" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="dash-empty-box">
          <p>No tasks scheduled for today yet.</p>
          <Link to="/learning?tab=plan" className="btn-secondary">
            Generate Study Plan
          </Link>
        </div>
      ) : (
        <>
          <div className="dash-plan-progress">
            <div className="dash-plan-meta">
              <span>Daily completion</span>
              <strong>{completionPercent}%</strong>
            </div>
            <ProgressBar
              progress={completionPercent}
              height={7}
              color="var(--accent-primary)"
              ariaLabel="Today's study plan completion"
            />
          </div>

          <div className="dash-list">
            {tasks.map((task) => {
              const isBusy = togglingTaskId === task.taskId;
              return (
                <div
                  key={task.taskId}
                  className={`dash-task-row ${task.completed ? 'is-done' : ''}`}
                >
                  <div className="dash-task-left">
                    <button
                      type="button"
                      className={`dash-check-btn ${task.completed ? 'is-done' : ''}`}
                      onClick={() => onToggleTask(task.taskId, task.completed)}
                      disabled={isBusy}
                      aria-label={
                        task.completed
                          ? `Mark "${task.title}" as incomplete`
                          : `Mark "${task.title}" as complete`
                      }
                      aria-pressed={Boolean(task.completed)}
                    >
                      {task.completed ? (
                        <CheckCircle2 size={18} aria-hidden="true" />
                      ) : (
                        <Circle size={18} aria-hidden="true" />
                      )}
                    </button>

                    <div className="dash-task-body">
                      <Link to={task.link || '/subjects'} className="dash-task-title">
                        {task.title}
                      </Link>
                      <div className="dash-task-tags">
                        {task.subject && <span className="dash-tag-pill">{task.subject}</span>}
                        {task.category && (
                          <span>{String(task.category).replace(/_/g, ' ')}</span>
                        )}
                        {task.estimatedMinutes && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                            <Clock size={11} aria-hidden="true" />
                            <span>{task.estimatedMinutes} min</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <Link
                    to={task.link || '/subjects'}
                    className="dash-row-go"
                    aria-label={`Open ${task.title}`}
                  >
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
