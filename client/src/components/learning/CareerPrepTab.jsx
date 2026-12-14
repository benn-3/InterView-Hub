import React from 'react';
import { Link } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import DifficultyBadge from '../common/DifficultyBadge';

function getPillClass(classification) {
  if (classification === 'Strong') return 'lh-pill--strong';
  if (classification === 'Improving') return 'lh-pill--improving';
  if (classification === 'Needs Improvement') return 'lh-pill--needs-improvement';
  return 'lh-pill--neutral';
}

export default function CareerPrepTab({
  selectedRoleId,
  selectedCompanyId,
  careerRoles = [],
  companiesData = [],
  rolePrepData,
  roleQuestions = [],
  onRoleChange,
}) {
  return (
    <div className="page-stack">
      <section className="surface-card lh-planner-bar" aria-label="Target role and company selection">
        <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', flex: '1 1 400px' }}>
          <div className="form-field" style={{ flex: '1 1 200px' }}>
            <label htmlFor="lh-role-select">TARGET JOB ROLE</label>
            <select
              id="lh-role-select"
              className="form-select"
              value={selectedRoleId}
              onChange={(e) => onRoleChange(e.target.value, selectedCompanyId, true)}
            >
              {careerRoles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field" style={{ flex: '1 1 200px' }}>
            <label htmlFor="lh-company-select">TARGET COMPANY (OPTIONAL)</label>
            <select
              id="lh-company-select"
              className="form-select"
              value={selectedCompanyId}
              onChange={(e) => onRoleChange(selectedRoleId, e.target.value, true)}
            >
              <option value="none">Generic Role Preparation Only</option>
              {companiesData.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.tier})
                </option>
              ))}
            </select>
          </div>
        </div>

        {rolePrepData && (
          <div style={{ textAlign: 'right' }}>
            <div className="kpi-label">ROLE READINESS</div>
            <div className="kpi-value" style={{ color: 'var(--accent-primary)' }}>
              {rolePrepData.roleReadinessScore}%
            </div>
          </div>
        )}
      </section>

      {rolePrepData && (
        <>
          <section className="surface-card" aria-labelledby="lh-role-subjects-title">
            <h2 id="lh-role-subjects-title" className="lh-section-title" style={{ marginBottom: '0.25rem' }}>
              {rolePrepData.role.title} — Required Technical Subjects ({rolePrepData.subjectsWithEvidence}/{rolePrepData.totalRequiredSubjects} active)
            </h2>
            <p className="lh-section-sub" style={{ marginBottom: 'var(--space-4)' }}>
              {rolePrepData.role.description}
            </p>

            <div className="lh-compact-grid">
              {rolePrepData.requiredSubjectDetails.map((rs) => (
                <Link
                  key={rs.slug}
                  to={`/subjects/${rs.slug}`}
                  className="surface-card surface-card--interactive"
                  style={{ padding: 'var(--space-3) var(--space-4)', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <strong style={{ fontSize: '0.9rem' }}>{rs.shortTitle}</strong>
                    <span className={`lh-pill ${getPillClass(rs.classification)}`}>
                      {rs.classification}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    Guides: {rs.guideCompletionPercent}% • MCQ: {rs.mcqAccuracy !== null ? `${rs.mcqAccuracy}%` : 'N/A'}
                  </div>
                </Link>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', marginTop: 'var(--space-4)' }}>
              {rolePrepData.codingSummary?.required && (
                <Link to="/coding" className="btn-secondary">
                  Coding Practice ({rolePrepData.codingSummary.solved}/{rolePrepData.codingSummary.total} solved) →
                </Link>
              )}
              {rolePrepData.sqlSummary?.required && (
                <Link to="/sql" className="btn-secondary">
                  SQL Practice ({rolePrepData.sqlSummary.solved}/{rolePrepData.sqlSummary.total} solved) →
                </Link>
              )}
              <Link to="/mock-interview" className="btn-secondary">
                Practice Mock Interview →
              </Link>
            </div>
          </section>

          {rolePrepData.companyContext && (
            <section className="surface-card lh-company-card" aria-labelledby="lh-company-guide-title">
              <div className="lh-section-header" style={{ marginBottom: 'var(--space-3)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <Building2 size={18} color="var(--accent-important)" aria-hidden="true" />
                  <h3 id="lh-company-guide-title" className="lh-section-title">
                    Company-Specific Guide: {rolePrepData.companyContext.name}
                  </h3>
                </div>
                <Link to={`/companies/${rolePrepData.companyContext.id}`} className="lh-inline-link" style={{ color: 'var(--accent-important)' }}>
                  Open Full Company Checklist →
                </Link>
              </div>

              <p style={{ fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)' }}>
                {rolePrepData.companyContext.hiringProcessNote}
              </p>

              {rolePrepData.companyContext.questions?.length > 0 && (
                <div className="lh-list" style={{ marginTop: 'var(--space-3)' }}>
                  {rolePrepData.companyContext.questions.slice(0, 4).map((q) => (
                    <div key={q.id} className="lh-mini-stat" style={{ padding: 'var(--space-3)' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-important)' }}>
                        Company Question • {q.topic} ({q.difficulty})
                      </div>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem', marginTop: '2px' }}>{q.question}</div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          <div className="lh-split-two">
            <section className="surface-card" aria-labelledby="lh-role-guides-title">
              <h3 id="lh-role-guides-title" className="lh-section-title" style={{ marginBottom: 'var(--space-3)' }}>
                Recommended Study Guides (Generic Role Curriculum)
              </h3>
              <div className="lh-list" style={{ gap: 'var(--space-2)' }}>
                {rolePrepData.recommendedGuides.map((g) => (
                  <Link
                    key={g.id}
                    to={`/topic/${g.id}`}
                    className="lh-item-link"
                  >
                    <span style={{ fontWeight: 600, fontSize: '0.84rem' }}>
                      {g.subject}: {g.title}
                    </span>
                    <span className="lh-inline-link">{g.estimatedMinutes}m →</span>
                  </Link>
                ))}
              </div>
            </section>

            <section className="surface-card" aria-labelledby="lh-role-qa-title">
              <h3 id="lh-role-qa-title" className="lh-section-title" style={{ marginBottom: 'var(--space-3)' }}>
                Role-Aligned Technical Q&amp;A ({roleQuestions.length})
              </h3>
              <div className="lh-list" style={{ gap: 'var(--space-2)' }}>
                {roleQuestions.slice(0, 5).map((q) => (
                  <div key={q.id} className="lh-mini-stat" style={{ padding: 'var(--space-3)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                      <span>{q.subject}</span>
                      <DifficultyBadge difficulty={q.difficulty || 'medium'} />
                    </div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 600, marginTop: '4px' }}>{q.interviewerPrompt}</div>
                  </div>
                ))}
                <Link to="/questions" className="lh-inline-link" style={{ marginTop: '4px' }}>
                  Browse Full Interview Q&amp;A Bank →
                </Link>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
