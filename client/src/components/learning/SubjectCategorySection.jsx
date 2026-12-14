import React from 'react';
import SubjectCard from './SubjectCard';

export default function SubjectCategorySection({ categoryName, subjects = [] }) {
  if (!subjects.length) return null;

  const totalTopics = subjects.reduce((sum, s) => sum + (s.totalTopics || 0), 0);
  const completedTopics = subjects.reduce((sum, s) => sum + (s.completedTopics || 0), 0);
  const pct = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return (
    <section className="lh-category-section" aria-label={`${categoryName} subjects`}>
      <div className="lh-category-section-head">
        <div>
          <h3 className="lh-category-section-title">{categoryName}</h3>
        </div>
        <span className="lh-pill lh-pill--neutral">
          {subjects.length} subject{subjects.length === 1 ? '' : 's'} • {completedTopics}/{totalTopics} guides ({pct}%)
        </span>
      </div>

      <div className="lh-subject-grid">
        {subjects.map((subject) => (
          <SubjectCard key={subject.slug} subject={subject} />
        ))}
      </div>
    </section>
  );
}
