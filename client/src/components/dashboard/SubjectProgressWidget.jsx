import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers } from 'lucide-react';
import ProgressBar from '../common/ProgressBar';

export default function SubjectProgressWidget({
  subjects = [],
  totalSubjectsCount = 0,
  loading = false,
}) {
  return (
    <section className="surface-card" aria-labelledby="dash-subjects-heading">
      <div className="dash-section-header">
        <div>
          <h2 id="dash-subjects-heading" className="dash-section-title">
            <Layers size={18} color="var(--accent-primary)" aria-hidden="true" />
            <span>Subject Progress</span>
          </h2>
          <p className="dash-section-sub">
            Showing top {subjects.length} of {totalSubjectsCount} technical subjects
          </p>
        </div>

        <Link to="/subjects" className="dash-section-link">
          <span>View all {totalSubjectsCount} subjects</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <div className="dash-subject-list" aria-busy="true">
          <div className="dash-skeleton-line" />
          <div className="dash-skeleton-line" />
          <div className="dash-skeleton-line" />
        </div>
      ) : subjects.length === 0 ? (
        <div className="dash-empty-box">
          <p>No subject progress data available yet.</p>
          <Link to="/subjects" className="btn-secondary">
            Explore Subjects
          </Link>
        </div>
      ) : (
        <div className="dash-subject-list">
          {subjects.map((subj) => (
            <Link
              key={subj.slug}
              to={`/subjects/${subj.slug}`}
              className="dash-subject-row"
            >
              <div className="dash-subject-top">
                <span className="dash-subject-name">{subj.title}</span>
                <span className="dash-subject-counts">
                  {subj.completed}/{subj.total} ({subj.percent}%)
                </span>
              </div>
              <ProgressBar
                progress={subj.percent}
                height={6}
                color={subj.percent >= 75 ? 'var(--accent-success)' : 'var(--accent-primary)'}
                ariaLabel={`${subj.title} completion ${subj.percent}%`}
              />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
