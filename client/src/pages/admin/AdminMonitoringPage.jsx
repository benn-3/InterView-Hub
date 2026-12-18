import React, { useEffect, useState, useCallback } from 'react';
import { Activity, Database, Cpu, ShieldCheck, RefreshCw, Bot, Code2 } from 'lucide-react';
import { masterAdminApi } from '../../services/api';
import AdminStatCard from '../../components/admin/AdminStatCard';

export default function AdminMonitoringPage() {
  const [monitoring, setMonitoring] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMonitoring = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await masterAdminApi.getMonitoring();
      if (res?.monitoring) setMonitoring(res.monitoring);
    } catch (err) {
      setError(err.message || 'Failed to inspect system health.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMonitoring();
  }, [loadMonitoring]);

  const db = monitoring?.database || {};
  const mem = monitoring?.memory || {};
  const ai = monitoring?.integrations?.aiProvider || {};
  const sandbox = monitoring?.integrations?.sandboxStatus || {};

  return (
    <div className="page-stack">
      <header className="page-header">
        <div className="page-header-meta">
          <span className="ot-eyebrow">Runtime Diagnostics</span>
          <h1 className="page-title">System Monitoring</h1>
          <p className="page-subtitle">
            Live backend uptime, database connectivity, Node.js memory footprint, and external integration status.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={loadMonitoring} disabled={loading}>
          <RefreshCw size={15} /> {loading ? 'Checking...' : 'Check Health'}
        </button>
      </header>

      {error && <div className="status-banner status-banner--danger">{error}</div>}

      <div className="adm-kpi-grid">
        <AdminStatCard
          label="API Service"
          value={monitoring?.status === 'ok' ? 'Operational' : 'Unknown'}
          sub={`Env: ${monitoring?.environment || '—'} · ${monitoring?.nodeVersion || ''}`}
          icon={Activity}
          tone="success"
        />
        <AdminStatCard
          label="Database"
          value={db.connected ? 'Connected' : 'Fallback'}
          sub={`Mode: ${db.mode || '—'}`}
          icon={Database}
          tone={db.connected ? 'success' : 'warning'}
        />
        <AdminStatCard
          label="Process Uptime"
          value={`${monitoring?.uptimeSeconds ?? 0}s`}
          sub="Backend server process"
          icon={ShieldCheck}
          tone="info"
        />
        <AdminStatCard
          label="Heap / RSS Memory"
          value={`${mem.heapUsedMb ?? 0} MB`}
          sub={`RSS ${mem.rssMb ?? 0} MB / Heap Total ${mem.heapTotalMb ?? 0} MB`}
          icon={Cpu}
          tone="neutral"
        />
      </div>

      <div className="adm-grid-2">
        <section className="surface-card">
          <div className="adm-card-head">
            <h2 className="adm-card-title">
              <Bot size={17} /> AI Interview &amp; Review Provider
            </h2>
            <span className={`adm-pill ${ai.configured ? 'adm-pill--success' : 'adm-pill--warning'}`}>
              {ai.configured ? 'Configured' : 'Rule-Based Fallback'}
            </span>
          </div>
          <div className="adm-list-stack">
            <div className="adm-list-item">
              <span>Active Provider</span>
              <strong>{ai.provider || 'none'}</strong>
            </div>
            <div className="adm-list-item">
              <span>Model</span>
              <strong>{ai.model || 'Deterministic Rubric Engine'}</strong>
            </div>
          </div>
        </section>

        <section className="surface-card">
          <div className="adm-card-head">
            <h2 className="adm-card-title">
              <Code2 size={17} /> Coding Execution Sandbox
            </h2>
            <span className={`adm-pill ${sandbox.available ? 'adm-pill--success' : 'adm-pill--warning'}`}>
              {sandbox.available ? 'Active' : 'Unavailable'}
            </span>
          </div>
          <div className="adm-list-stack">
            <div className="adm-list-item">
              <span>Execution Mode</span>
              <strong>{sandbox.mode || 'unavailable'}</strong>
            </div>
            {sandbox.reason && (
              <div className="adm-list-item">
                <span>Status Note</span>
                <span style={{ color: 'var(--text-secondary)' }}>{sandbox.reason}</span>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
