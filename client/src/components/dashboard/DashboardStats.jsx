import React from 'react';
import { Award, BookOpen, Flame, Brain, Activity } from 'lucide-react';

export default function DashboardStats({
  loading,
  readiness,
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
      <section aria-label="Learning overview loading" className="dash-kpi-grid">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="dash-kpi-card">
            <div className="dash-skeleton-line" style={{ height: '68px' }} />
          </div>
        ))}
      </section>
    );
  }

  const readinessScore = readiness ? `${readiness.overallScore}/100` : '--';
  const readinessSub = readiness
    ? `${readiness.readinessBand} (${readiness.readyCategoriesCount}/7 areas)`
    : 'Start an activity to calculate';

  const cards = [
    {
      label: 'Readiness Score',
      value: readinessScore,
      sub: readinessSub,
      icon: Award,
      iconClass: '',
    },
    {
      label: 'Topics Completed',
      value: `${completedTopicsCount}/${totalTopics}`,
      sub: `${overallPercentage}% of curriculum`,
      icon: BookOpen,
      iconClass: 'dash-kpi-icon--cyan',
    },
    {
      label: 'Study Streak',
      value: `${currentStreak} ${currentStreak === 1 ? 'day' : 'days'}`,
      sub: `Best: ${longestStreak} ${longestStreak === 1 ? 'day' : 'days'}`,
      icon: Flame,
      iconClass: 'dash-kpi-icon--warning',
    },
    {
      label: 'Assessments',
      value: assessmentsValue,
      sub: assessmentsSub,
      icon: Brain,
      iconClass: '',
    },
    {
      label: "Today's Activity",
      value: `${todayActivitiesCount}`,
      sub: `${todayTopicsCount}/${targetTopics} daily topic goal`,
      icon: Activity,
      iconClass: 'dash-kpi-icon--success',
    },
  ];

  return (
    <section aria-label="Learning overview" className="dash-kpi-grid">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className="dash-kpi-card">
            <div className="dash-kpi-head">
              <span className="kpi-label">{card.label}</span>
              <span className={`dash-kpi-icon ${card.iconClass}`} aria-hidden="true">
                <Icon size={15} />
              </span>
            </div>
            <div className="kpi-value">{card.value}</div>
            <div className="kpi-sub">{card.sub}</div>
          </div>
        );
      })}
    </section>
  );
}
