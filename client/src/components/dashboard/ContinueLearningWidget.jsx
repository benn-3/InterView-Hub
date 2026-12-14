import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock, Sparkles } from 'lucide-react';

export default function ContinueLearningWidget({ items = [], loading = false }) {
  return (
    <section className="surface-card" aria-labelledby="dash-continue-heading">
      <div className="dash-section-header">
        <div>
          <h2 id="dash-continue-heading" className="dash-section-title">
            <BookOpen size={18} color="var(--accent-secondary)" aria-hidden="true" />
            <span>Continue Learning</span>
          </h2>
          <p className="dash-section-sub">
            Recent guides, incomplete lessons &amp; next steps
          </p>
        </div>

        <Link to="/subjects" className="dash-section-link">
          <span>Browse library</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <div className="dash-list" aria-busy="true">
          <div className="dash-skeleton-line" />
          <div className="dash-skeleton-line" />
          <div className="dash-skeleton-line" />
        </div>
      ) : items.length === 0 ? (
        <div className="dash-empty-box">
          <p>Open any subject to start tracking lessons and study guides.</p>
          <Link to="/subjects" className="btn-secondary">
            Explore Subjects
          </Link>
        </div>
      ) : (
        <div className="dash-list">
          {items.map((item) => (
            <Link key={item.key} to={item.to} className="dash-item-link">
              <div className="dash-item-text">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <span className="dash-item-eyebrow">{item.subject}</span>
                  {item.badge && (
                    <span className="dash-tag-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                      {item.kind === 'recommended' ? (
                        <Sparkles size={10} aria-hidden="true" />
                      ) : (
                        <Clock size={10} aria-hidden="true" />
                      )}
                      <span>{item.badge}</span>
                    </span>
                  )}
                </div>
                <span className="dash-item-title">{item.title}</span>
                {item.meta && <span className="dash-item-meta">{item.meta}</span>}
              </div>

              <ArrowRight size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} aria-hidden="true" />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
