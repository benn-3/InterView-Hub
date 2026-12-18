import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import ProgressBar from '../common/ProgressBar';

export default function LearningOverview({
  readiness,
  profile,
  recommendations = [],
  plan,
  onToggleTask,
  onManagePlan,
  onOpenSubjects,
}) {
  const counts = profile?.countsByClassification || {};
  const totals = profile?.totals || {};
  const inProgressCount = counts.Improving || 0;
  const strongCount = counts.Strong || 0;
  const needsWorkCount = counts['Needs Improvement'] || 0;
  const notStartedCount = counts['Not Started'] || 0;

  const summaryTiles = [
    {
      label: 'Completed Guides',
      val: `${totals.completedTopicsCount || 0}/${totals.totalTopics || 0}`,
      sub: `${totals.overallStudyMaterialPercent ?? 0}% curriculum`,
    },
    {
      label: 'In-Progress Subjects',
      val: inProgressCount,
      sub: `${notStartedCount} not started`,
    },
    {
      label: 'Strong Subjects',
      val: strongCount,
      sub: 'Meets >=75% readiness',
    },
    {
      label: 'Needs Improvement',
      val: needsWorkCount,
      sub: 'Priority revision areas',
    },
    {
      label: 'Role Guide Coverage',
      val: `${totals.targetSubjectCompletedTopics ?? 0}/${totals.targetSubjectTotalTopics ?? 0}`,
      sub: `${totals.targetSubjectStudyMaterialPercent ?? 0}% for ${totals.targetRoleTitle || 'target role'}`,
    },
    {
      label: 'Active Streak',
      val: `${totals.currentStreak || 0}d`,
      sub: `Best: ${totals.longestStreak || 0}d`,
    },
  ];

  return (
    <div className="page-stack">
      {/* Readiness & 7-Category Breakdown */}
      <div className="lh-split-two">
        <section
          className="ot-hero-band lh-readiness-hero"
          style={{ padding: 'var(--space-6)' }}
          aria-labelledby="lh-readiness-title"
        >
          <div className="lh-list">
            <div className="lh-readiness-top">
              <div>
                <div className="ot-eyebrow" style={{ color: '#EFEEE3', marginBottom: '0.4rem' }}>
                  <span className="ot-eyebrow-dot" aria-hidden="true" />
                  <span>Interview Readiness Score</span>
                </div>
                <div id="lh-readiness-title" className="lh-score-num" style={{ color: '#FFFFFF' }}>
                  {readiness.overallScore}
                  <span className="lh-score-denom" style={{ color: '#AEBBD8' }}> / 100</span>
                </div>
                <div className="lh-band-label" style={{ color: '#EFEEE3' }}>{readiness.readinessBand}</div>
              </div>

              <div className="lh-evidence-boxes">
                <div
                  className="lh-evidence-box lh-evidence-box--cream"
                  style={{
                    background: '#EFEEE3',
                    borderColor: 'rgba(9, 23, 85, 0.16)',
                    color: '#171923',
                  }}
                >
                  <div className="lh-evidence-label" style={{ color: '#555B68' }}>Evidence Coverage</div>
                  <div
                    className="lh-evidence-val"
                    style={{
                      color:
                        readiness.coveredWeight >= 75
                          ? '#465421'
                          : readiness.coveredWeight >= 40
                          ? '#1937AD'
                          : '#BE1809',
                    }}
                  >
                    {readiness.coveredWeight}%
                  </div>
                  <div className="lh-evidence-sub" style={{ color: '#555B68' }}>
                    {readiness.readyCategoriesCount}/7 • {readiness.confidenceLabel || 'Evaluating'}
                  </div>
                </div>

                <div
                  className="lh-evidence-box lh-evidence-box--navy"
                  style={{
                    background: 'rgba(255, 255, 255, 0.08)',
                    borderColor: 'rgba(208, 215, 234, 0.3)',
                    color: '#FFFFFF',
                  }}
                >
                  <div className="lh-evidence-label" style={{ color: '#AEBBD8' }}>Verified Areas Avg</div>
                  <div className="lh-evidence-val" style={{ color: '#FFFFFF' }}>
                    {readiness.evidenceNormalizedScore !== null ? `${readiness.evidenceNormalizedScore}%` : 'N/A'}
                  </div>
                  <div className="lh-evidence-sub" style={{ color: '#BFC9E0' }}>Scored areas only</div>
                </div>
              </div>
            </div>

            <ProgressBar
              progress={readiness.overallScore}
              height={9}
              color="#EFEEE3"
              ariaLabel={`Overall interview readiness score ${readiness.overallScore}%`}
            />

            <div className="lh-policy-box lh-policy-box--navy">
              <strong>Normalization Policy: </strong>
              {readiness.normalizationPolicy}
            </div>

            {readiness.scoreDrivers?.length > 0 && (
              <ul className="lh-drivers-list lh-drivers-list--navy">
                {readiness.scoreDrivers.map((drv, idx) => (
                  <li key={idx}>{drv}</li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="surface-card" aria-labelledby="lh-breakdown-title">
          <div className="lh-section-header" style={{ marginBottom: 'var(--space-3)' }}>
            <div>
              <h2 id="lh-breakdown-title" className="lh-section-title">
                Weighted Category Breakdown
              </h2>
            </div>
            <span className="lh-pill lh-pill--neutral">{readiness.readyCategoriesCount}/7 active</span>
          </div>

          <div className="lh-category-list">
            {readiness.categories.map((cat) => {
              const isLowPerf = cat.hasEnoughData && cat.performanceBand === 'low_performance';
              return (
                <div key={cat.key} className="lh-category-row">
                  <div className="lh-category-head">
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {cat.label} <span style={{ color: 'var(--text-soft)' }}>({cat.weight}%)</span>
                    </span>

                    {cat.hasEnoughData ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                        {isLowPerf && <span className="lh-pill lh-pill--needs-improvement">Low Performance</span>}
                        <span
                          className={`lh-pill ${
                            isLowPerf
                              ? 'lh-pill--needs-improvement'
                              : cat.rawScore >= 75
                              ? 'lh-pill--strong'
                              : 'lh-pill--improving'
                          }`}
                        >
                          {cat.rawScore}% (+{cat.weightedContribution} pts)
                        </span>
                      </span>
                    ) : (
                      <span className="lh-pill lh-pill--warning">Not Enough Data (0 pts)</span>
                    )}
                  </div>

                  <ProgressBar
                    progress={cat.hasEnoughData ? cat.rawScore : 0}
                    height={6}
                    ariaLabel={`${cat.label} readiness ${cat.hasEnoughData ? `${cat.rawScore}%` : 'not enough data'}`}
                  />
                  <div className="lh-category-meta">{cat.evidenceSummary}</div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 6-Tile Learning Overview Strip */}
      <section aria-label="Curriculum and subject overview" className="lh-kpi-strip">
        {summaryTiles.map((tile) => (
          <div key={tile.label} className="kpi-tile">
            <span className="kpi-label">{tile.label}</span>
            <span className="kpi-value" style={{ fontSize: '1.35rem' }}>
              {tile.val}
            </span>
            <span className="kpi-sub" style={{ fontSize: '0.75rem' }}>
              {tile.sub}
            </span>
          </div>
        ))}
      </section>

      {/* Priority Recommendations & Today's Study Plan Preview */}
      <div className="lh-split-two">
        <section className="surface-card" aria-labelledby="lh-recs-title">
          <div className="lh-section-header">
            <div>
              <h2 id="lh-recs-title" className="lh-section-title">
                Priority Recommendations
              </h2>
              <p className="lh-section-sub">Generated from weak subjects, due revisions &amp; gaps</p>
            </div>
            <button type="button" onClick={onOpenSubjects} className="btn-ghost" style={{ minHeight: '32px', padding: '0.25rem 0.6rem' }}>
              Browse all subjects →
            </button>
          </div>

          {recommendations.length === 0 ? (
            <div className="lh-chart-empty">
              No urgent gaps detected yet. Explore subjects or complete a diagnostic assessment to personalize further.
            </div>
          ) : (
            <div className="lh-list">
              {recommendations.slice(0, 6).map((rec) => (
                <div
                  key={rec.id}
                  className={`lh-rec-card lh-rec-card--${rec.priority || 'low'}`}
                >
                  <span className="lh-rec-meta">
                    {rec.priority} priority • {rec.subject} • ~{rec.estimatedMinutes}m
                  </span>
                  <div className="lh-rec-title">{rec.title}</div>
                  <div className="lh-rec-reason">{rec.reason}</div>
                  <div>
                    <Link to={rec.link} className="lh-inline-link">
                      <span>Start Activity</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="surface-card" aria-labelledby="lh-plan-preview-title">
          <div className="lh-section-header">
            <div>
              <h2 id="lh-plan-preview-title" className="lh-section-title">
                Today&apos;s Study Plan
              </h2>
              <p className="lh-section-sub">
                {plan?.completedCount || 0}/{plan?.tasks?.length || 0} completed • {plan?.durationMinutes || 60} min target
              </p>
            </div>
            <button type="button" onClick={onManagePlan} className="btn-secondary" style={{ minHeight: '32px', padding: '0.25rem 0.7rem' }}>
              Manage Plan →
            </button>
          </div>

          {(plan?.tasks || []).length === 0 ? (
            <div className="lh-chart-empty">
              No tasks scheduled yet. Open &ldquo;Manage Plan&rdquo; to generate today&apos;s plan.
            </div>
          ) : (
            <div className="lh-list">
              {(plan?.tasks || []).map((t) => (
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
                      <CheckCircle2 size={18} color="var(--status-success-text)" style={{ marginTop: '2px', flexShrink: 0 }} aria-hidden="true" />
                    ) : (
                      <Circle size={18} color="var(--text-muted)" style={{ marginTop: '2px', flexShrink: 0 }} aria-hidden="true" />
                    )}
                    <div>
                      <div className="lh-task-title">{t.title}</div>
                      <div className="lh-task-sub">
                        {t.subject} • {t.estimatedMinutes} min
                      </div>
                    </div>
                  </button>

                  <Link to={t.link} className="lh-inline-link">
                    <span>Go</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
