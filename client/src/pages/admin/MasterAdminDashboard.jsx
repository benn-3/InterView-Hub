import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  CheckSquare,
  MessageSquareCode,
  Code2,
  RefreshCw,
  TrendingUp,
  BarChart3,
  ScrollText,
  UserPlus
} from 'lucide-react';
import { masterAdminApi } from '../../services/api';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminTable from '../../components/admin/AdminTable';
import ProgressBar from '../../components/common/ProgressBar';

export default function MasterAdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await masterAdminApi.getDashboard();
      if (res?.dashboard) {
        setDashboard(res.dashboard);
      }
    } catch (err) {
      setError(err.message || 'Could not load Master Admin overview metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const counts = dashboard?.counts || {};
  const trends = dashboard?.registrationTrends || [];
  const maxTrend = Math.max(1, ...trends.map((t) => t.count || 0));
  const subjectPerf = dashboard?.subjectPerformance || [];
  const recentUsers = dashboard?.recentRegistrations || [];
  const recentLogs = dashboard?.recentAuditLogs || [];

  const userColumns = [
    {
      key: 'name',
      header: 'User',
      render: (row) => (
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>{row.name}</strong>
          <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>{row.email}</div>
        </div>
      )
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => (
        <span className={`adm-pill ${row.role === 'master_admin' ? 'adm-pill--navy' : row.role === 'admin' ? 'adm-pill--warning' : ''}`}>
          {row.role}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <span className={`adm-pill ${row.isActive ? 'adm-pill--success' : 'adm-pill--danger'}`}>
          {row.isActive ? 'Active' : 'Inactive'}
        </span>
      )
    },
    {
      key: 'createdAt',
      header: 'Registered',
      render: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '—')
    }
  ];

  return (
    <div className="page-stack">
      <div className="adm-hero-split">
        <div className="ot-hero-band" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1.5rem' }}>
          <div>
            <span className="ot-eyebrow" style={{ color: 'var(--ot-olive)' }}>
              <span className="ot-eyebrow-dot" aria-hidden="true" /> Sovereign Platform Operations
            </span>
            <h1 className="page-title" style={{ color: '#FFFFFF', marginTop: '0.45rem', marginBottom: '0.6rem' }}>
              Master Admin Control Center
            </h1>
            <p style={{ color: '#D0D7EA', fontSize: '0.96rem', lineHeight: 1.6, margin: 0, maxWidth: '58ch' }}>
              Real-time learner telemetry, canonical curriculum publishing, RBAC delegation, and immutable security audit trails.
            </p>
          </div>

          <div className="adm-actions-row">
            <Link to="/master-admin/users" className="btn-cream">
              Manage Users
            </Link>
            <Link to="/master-admin/content" className="btn-secondary" style={{ background: 'rgba(239, 238, 227, 0.1)', color: 'var(--ot-cream)', borderColor: 'rgba(239, 238, 227, 0.25)' }}>
              Open Content CMS
            </Link>
            <button
              type="button"
              className="btn-secondary"
              style={{ background: 'transparent', color: 'var(--ot-cream)', borderColor: 'rgba(239, 238, 227, 0.25)' }}
              onClick={loadDashboard}
              disabled={loading}
            >
              <RefreshCw size={15} /> {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        <aside className="ot-contrast-cream" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1.15rem' }}>
          <div>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: '#555B68' }}>
              Governance Posture
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.65rem', marginTop: '0.35rem' }}>
              <span style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(2.25rem, 4vw, 3rem)', fontWeight: 800, color: '#091755', letterSpacing: '-0.04em', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                {counts.activeUsers ?? 0}
              </span>
              <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#171923' }}>
                Active Learners
              </span>
            </div>
            <p style={{ margin: '0.5rem 0 0', fontSize: '0.84rem', lineHeight: 1.5, color: '#555B68' }}>
              {counts.adminCount ?? 0} delegated admins · {counts.masterAdminCount ?? 1} primary Master Admin protecting runtime curriculum integrity.
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.85rem', borderTop: '1px solid rgba(9, 23, 85, 0.14)', fontSize: '0.82rem', fontWeight: 700 }}>
            <span style={{ color: '#BE1809' }}>
              {(counts.inactiveUsers ?? 0) > 0 ? `${counts.inactiveUsers} suspended account(s)` : 'All accounts healthy'}
            </span>
            <Link to="/master-admin/audit-logs" style={{ color: '#1937AD', fontWeight: 700 }}>
              Audit Logs →
            </Link>
          </div>
        </aside>
      </div>

      {error && (
        <div className="status-banner status-banner--danger" role="alert">
          <span>{error}</span>
        </div>
      )}

      {/* KPI Summary Grid */}
      <div className="adm-kpi-grid" aria-label="Platform key metrics">
        <AdminStatCard
          label="Total Users"
          value={counts.totalUsers ?? 0}
          sub="Registered accounts"
          icon={Users}
          tone="info"
        />
        <AdminStatCard
          label="Active Users"
          value={counts.activeUsers ?? 0}
          sub="Permitted to sign in"
          icon={UserCheck}
          tone="success"
        />
        <AdminStatCard
          label="Inactive Users"
          value={counts.inactiveUsers ?? 0}
          sub="Suspended accounts"
          icon={UserX}
          tone={(counts.inactiveUsers ?? 0) > 0 ? 'danger' : 'neutral'}
        />
        <AdminStatCard
          label="Admins"
          value={counts.adminCount ?? 0}
          sub={`${counts.masterAdminCount ?? 1} primary Master Admin`}
          icon={ShieldCheck}
          tone="warning"
        />
        <AdminStatCard
          label="Quiz Attempts"
          value={counts.quizAttempts ?? 0}
          sub="Submitted MCQ assessments"
          icon={CheckSquare}
          tone="info"
        />
        <AdminStatCard
          label="Mock Interviews"
          value={counts.mockInterviews ?? 0}
          sub="Recorded AI/rubric sessions"
          icon={MessageSquareCode}
          tone="neutral"
        />
        <AdminStatCard
          label="Coding Submissions"
          value={counts.codingSubmissions ?? 0}
          sub="Workspace evaluation runs"
          icon={Code2}
          tone="success"
        />
      </div>

      {/* Registration Trends + Subject Performance */}
      <div className="adm-grid-2">
        <section className="surface-card" aria-labelledby="adm-trends-title">
          <div className="adm-card-head">
            <h2 id="adm-trends-title" className="adm-card-title">
              <TrendingUp size={17} aria-hidden="true" /> 14-Day Registration Trend
            </h2>
            <span className="adm-pill">Daily signups</span>
          </div>

          {trends.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>No registration trend data available yet.</p>
          ) : (
            <div className="adm-trend-chart" role="img" aria-label="14-day user registration chart">
              {trends.map((item) => {
                const heightPct = Math.max(8, Math.round(((item.count || 0) / maxTrend) * 100));
                return (
                  <div key={item.date} className="adm-trend-col" title={`${item.date}: ${item.count} signup(s)`}>
                    <span className="adm-trend-count">{item.count}</span>
                    <div className="adm-trend-bar" style={{ height: `${heightPct}%` }} />
                    <span className="adm-trend-date">{item.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="surface-card" aria-labelledby="adm-subj-perf-title">
          <div className="adm-card-head">
            <h2 id="adm-subj-perf-title" className="adm-card-title">
              <BarChart3 size={17} aria-hidden="true" /> Subject Performance
            </h2>
            <Link to="/master-admin/analytics" className="adm-pill adm-pill--info" style={{ textDecoration: 'none' }}>
              Full Analytics
            </Link>
          </div>

          {subjectPerf.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
              No verified MCQ assessments submitted across subjects yet.
            </p>
          ) : (
            <div className="adm-list-stack">
              {subjectPerf.slice(0, 6).map((subj) => (
                <div key={subj.subject} className="adm-list-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                  <div className="adm-stat-top">
                    <strong>{subj.subject}</strong>
                    <span style={{ fontSize: 'var(--text-meta)', color: 'var(--text-secondary)' }}>
                      {subj.averageScore}% avg · {subj.attempts} attempt{subj.attempts === 1 ? '' : 's'}
                    </span>
                  </div>
                  <ProgressBar
                    progress={subj.averageScore}
                    height={6}
                    ariaLabel={`${subj.subject} average score`}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Registrations & Audit Activity */}
      <div className="adm-grid-2">
        <section className="surface-card" aria-labelledby="adm-recent-users-title">
          <div className="adm-card-head">
            <h2 id="adm-recent-users-title" className="adm-card-title">
              <UserPlus size={17} aria-hidden="true" /> Recent Registrations
            </h2>
            <Link to="/master-admin/users" className="btn-ghost" style={{ padding: '0.25rem 0.6rem', minHeight: 'auto' }}>
              View All
            </Link>
          </div>

          <AdminTable
            columns={userColumns}
            rows={recentUsers}
            loading={loading}
            emptyMessage="No user accounts found."
          />
        </section>

        <section className="surface-card" aria-labelledby="adm-recent-audit-title">
          <div className="adm-card-head">
            <h2 id="adm-recent-audit-title" className="adm-card-title">
              <ScrollText size={17} aria-hidden="true" /> Recent Admin Activity
            </h2>
            <Link to="/master-admin/audit-logs" className="btn-ghost" style={{ padding: '0.25rem 0.6rem', minHeight: 'auto' }}>
              Audit Trail
            </Link>
          </div>

          {recentLogs.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
              No administrative operations recorded yet.
            </p>
          ) : (
            <div className="adm-list-stack">
              {recentLogs.map((log, idx) => (
                <div key={log._id || idx} className="adm-list-item">
                  <div style={{ minWidth: 0, flex: '1 1 200px' }}>
                    <div>
                      <strong>{log.action}</strong>
                    </div>
                    <div style={{ fontSize: 'var(--text-meta)', color: 'var(--text-secondary)' }}>
                      {log.targetSummary || log.actorEmail}
                    </div>
                  </div>
                  <span style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>
                    {log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
