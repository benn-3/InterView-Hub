import React, { useEffect, useState, useCallback } from 'react';
import { BarChart3, CheckSquare, Code2, Layers, MessageSquareCode, RefreshCw, TrendingUp } from 'lucide-react';
import { masterAdminApi } from '../../services/api';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminTable from '../../components/admin/AdminTable';

export default function AdminAnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await masterAdminApi.getAnalytics();
      if (res?.analytics) setAnalytics(res.analytics);
    } catch (err) {
      setError(err.message || 'Failed to load platform analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const engagement = analytics?.dailyEngagement || [];
  const maxEngagement = Math.max(1, ...engagement.map((e) => e.count || 0));
  const bySubject = analytics?.quizzes?.bySubject || [];
  const langEntries = Object.entries(analytics?.coding?.languageBreakdown || {});

  return (
    <div className="page-stack">
      <header className="page-header">
        <div className="page-header-meta">
          <span className="ot-eyebrow">Platform Telemetry</span>
          <h1 className="page-title">Platform Analytics</h1>
          <p className="page-subtitle">
            Aggregated assessment accuracy, mock interview performance, coding submissions, and 14-day engagement telemetry.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={loadAnalytics} disabled={loading}>
          <RefreshCw size={15} /> {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </header>

      {error && <div className="status-banner status-banner--danger">{error}</div>}

      <div className="adm-kpi-grid">
        <AdminStatCard
          label="Avg MCQ Score"
          value={`${analytics?.quizzes?.averageScore ?? 0}%`}
          sub={`${analytics?.quizzes?.verifiedAttempts ?? 0} verified attempts`}
          icon={CheckSquare}
          tone="info"
        />
        <AdminStatCard
          label="Mock Interview Avg"
          value={`${analytics?.interviews?.averageScore ?? 0}/10`}
          sub={`${analytics?.interviews?.completedSessions ?? 0}/${analytics?.interviews?.totalSessions ?? 0} completed`}
          icon={MessageSquareCode}
          tone="success"
        />
        <AdminStatCard
          label="Verified Coding"
          value={analytics?.coding?.acceptedSubmissions ?? 0}
          sub={`${analytics?.coding?.verifiedSubmissions ?? 0} verified of ${analytics?.coding?.totalSubmissions ?? 0} total`}
          icon={Code2}
          tone="warning"
        />
        <AdminStatCard
          label="Mastered Cards"
          value={analytics?.flashcards?.masteredCards ?? 0}
          sub={`${analytics?.flashcards?.trackedCards ?? 0} active SM-2 records`}
          icon={Layers}
          tone="neutral"
        />
      </div>

      <section className="surface-card">
        <div className="adm-card-head">
          <h2 className="adm-card-title">
            <TrendingUp size={17} /> 14-Day Learning Activity Trend
          </h2>
        </div>
        <div className="adm-trend-chart">
          {engagement.map((day) => (
            <div key={day.date} className="adm-trend-col" title={`${day.date}: ${day.count} activities`}>
              <span className="adm-trend-count">{day.count}</span>
              <div
                className="adm-trend-bar"
                style={{ height: `${Math.max(8, Math.round(((day.count || 0) / maxEngagement) * 100))}%` }}
              />
              <span className="adm-trend-date">{day.date.slice(5)}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="adm-grid-2">
        <section className="surface-card">
          <div className="adm-card-head">
            <h2 className="adm-card-title">
              <BarChart3 size={17} /> Subject Assessment Performance
            </h2>
          </div>
          <AdminTable
            columns={[
              { key: 'subject', header: 'Subject' },
              { key: 'attempts', header: 'Verified Attempts' },
              { key: 'averageScore', header: 'Average Score', render: (r) => `${r.averageScore}%` }
            ]}
            rows={bySubject}
            rowKey={(r) => r.subject}
            loading={loading}
            emptyMessage="No verified subject assessments yet."
          />
        </section>

        <section className="surface-card">
          <div className="adm-card-head">
            <h2 className="adm-card-title">
              <Code2 size={17} /> Coding Language Breakdown
            </h2>
          </div>
          {langEntries.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>No coding submissions recorded yet.</p>
          ) : (
            <div className="adm-list-stack">
              {langEntries.map(([lang, count]) => (
                <div key={lang} className="adm-list-item">
                  <strong style={{ textTransform: 'uppercase' }}>{lang}</strong>
                  <span className="adm-pill adm-pill--info">{count} submission{count === 1 ? '' : 's'}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
