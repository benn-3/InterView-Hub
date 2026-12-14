import React from 'react';
import ProgressBar from '../common/ProgressBar';
import LearningFilters from './LearningFilters';
import SubjectCategorySection from './SubjectCategorySection';
import LearningEmptyState from './LearningEmptyState';

export default function SubjectAnalyticsTab({
  profile,
  trends,
  filteredSubjects = [],
  groupedSubjects = [],
  categories = [],
  searchTerm,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  statusFilter,
  onStatusChange,
  sortBy,
  onSortChange,
  onClearFilters,
}) {
  const totals = profile?.totals || {};
  const totalSubjectsCount = (profile?.subjects || []).length;
  const dailySeries = trends?.dailyActivitySeries || [];
  const quizTrend = trends?.verifiedQuizTrend || [];

  return (
    <div className="page-stack">
      {/* Study Material Completion: Overall vs Target Role */}
      <section className="surface-card lh-split-two" aria-label="Study material coverage comparison">
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.4rem' }}>
            <span>Overall Curriculum Guides</span>
            <span>
              {totals.completedTopicsCount}/{totals.totalTopics} ({totals.overallStudyMaterialPercent ?? 0}%)
            </span>
          </div>
          <ProgressBar
            progress={totals.overallStudyMaterialPercent ?? 0}
            height={8}
            ariaLabel={`Overall curriculum completion ${totals.overallStudyMaterialPercent ?? 0}%`}
          />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 700, marginBottom: '0.4rem' }}>
            <span>Target Role ({totals.targetRoleTitle || 'Software Engineer'}) Guides</span>
            <span>
              {totals.targetSubjectCompletedTopics ?? 0}/{totals.targetSubjectTotalTopics ?? 0} ({totals.targetSubjectStudyMaterialPercent ?? 0}%)
            </span>
          </div>
          <ProgressBar
            progress={totals.targetSubjectStudyMaterialPercent ?? 0}
            height={8}
            ariaLabel={`Target role completion ${totals.targetSubjectStudyMaterialPercent ?? 0}%`}
          />
        </div>
      </section>

      {/* Visual Analytics Charts (Real Data Only) */}
      <div className="lh-split-two">
        <section className="surface-card" aria-labelledby="lh-activity-chart-title">
          <h2 id="lh-activity-chart-title" className="lh-section-title" style={{ marginBottom: '0.25rem' }}>
            14-Day Study Activity Consistency
          </h2>
          <p className="lh-section-sub" style={{ marginBottom: 'var(--space-3)' }}>
            Recorded study actions per day (lessons, assessments, flashcards, coding, SQL)
          </p>

          {dailySeries.every((d) => d.total === 0) ? (
            <div className="lh-chart-empty">
              No qualifying cloud activity events logged in the past 14 days yet.
            </div>
          ) : (
            <div className="lh-histogram" role="img" aria-label="14-day study activity bar chart">
              {(() => {
                const maxAct = Math.max(1, ...dailySeries.map((d) => d.total));
                return dailySeries.map((d) => {
                  const hPct = Math.round((d.total / maxAct) * 100);
                  return (
                    <div
                      key={d.date}
                      className="lh-histo-col"
                      title={`${d.date}: ${d.total} activity event(s)`}
                    >
                      <div className="lh-histo-count">{d.total > 0 ? d.total : ''}</div>
                      <div
                        className={`lh-histo-bar ${d.total > 0 ? 'has-val' : ''}`}
                        style={{ height: `${Math.max(6, hPct)}%` }}
                      />
                      <div className="lh-histo-day">{d.date.slice(8)}</div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </section>

        <section className="surface-card" aria-labelledby="lh-quiz-trend-title">
          <h2 id="lh-quiz-trend-title" className="lh-section-title" style={{ marginBottom: '0.25rem' }}>
            Verified Assessment Score Trend
          </h2>
          <p className="lh-section-sub" style={{ marginBottom: 'var(--space-3)' }}>
            Chronological server-graded scores (unverified attempts excluded)
          </p>

          {quizTrend.length === 0 ? (
            <div className="lh-chart-empty">
              Complete a verified Timed or Diagnostic Assessment to track your score trajectory.
            </div>
          ) : (
            <div className="lh-list" style={{ gap: '0.65rem' }}>
              {quizTrend.slice(-6).map((item, idx) => (
                <div key={`${item.attemptId}_${idx}`} className="lh-category-row">
                  <div className="lh-category-head">
                    <span style={{ fontWeight: 600 }}>
                      {item.subject} ({item.correctAnswers}/{item.totalQuestions})
                    </span>
                    <span
                      style={{
                        fontWeight: 700,
                        color: item.scorePercentage >= 70 ? 'var(--status-success-text)' : 'var(--status-warning-text)',
                      }}
                    >
                      {item.scorePercentage}%
                    </span>
                  </div>
                  <ProgressBar
                    progress={item.scorePercentage}
                    height={7}
                    color={item.scorePercentage >= 70 ? 'var(--accent-success)' : 'var(--accent-warning)'}
                    ariaLabel={`${item.subject} score ${item.scorePercentage}%`}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Subject Search, Category & Status Filters */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <div className="lh-section-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="lh-section-title">Curriculum Subjects ({totalSubjectsCount})</h2>
            <p className="lh-section-sub">
              Organized by domain category with guide completion, MCQ accuracy, and spaced-repetition mastery
            </p>
          </div>
        </div>

        <LearningFilters
          searchTerm={searchTerm}
          onSearchChange={onSearchChange}
          selectedCategory={selectedCategory}
          onCategoryChange={onCategoryChange}
          categories={categories}
          statusFilter={statusFilter}
          onStatusChange={onStatusChange}
          sortBy={sortBy}
          onSortChange={onSortChange}
          totalMatched={filteredSubjects.length}
          totalSubjects={totalSubjectsCount}
          onClearFilters={onClearFilters}
        />

        {filteredSubjects.length === 0 ? (
          <LearningEmptyState onAction={onClearFilters} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
            {groupedSubjects.map((group) => (
              <SubjectCategorySection
                key={group.category}
                categoryName={group.category}
                subjects={group.items}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
