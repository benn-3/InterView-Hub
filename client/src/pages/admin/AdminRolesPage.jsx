import React, { useEffect, useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { masterAdminApi } from '../../services/api';

export default function AdminRolesPage() {
  const [rolesData, setRolesData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    masterAdminApi
      .getRoles()
      .then((res) => {
        if (active) setRolesData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load role matrix.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const roles = rolesData?.roles || [];

  return (
    <div className="page-stack">
      <header className="page-header">
        <div className="page-header-meta">
          <h1 className="page-title">Roles &amp; Permission Architecture</h1>
          <p className="page-subtitle">
            Strict 3-tier access model enforced server-side via requireAuth, requireMasterAdmin, and partial unique Master Admin indexing.
          </p>
        </div>
      </header>

      {error && (
        <div className="status-banner status-banner--danger" role="alert">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="surface-card">Loading role matrix...</div>
      ) : (
        <div className="adm-kpi-grid">
          {roles.map((r) => (
            <article key={r.id} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div className="adm-stat-top">
                <h2 className="adm-card-title">
                  {r.id === 'master_admin' ? <ShieldCheck size={17} /> : <KeyRound size={17} />}
                  <span>{r.label}</span>
                </h2>
                <span className="adm-pill adm-pill--info">{r.memberCount} member{r.memberCount === 1 ? '' : 's'}</span>
              </div>

              <p style={{ margin: 0, fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                {r.description}
              </p>

              <div className="adm-actions-row">
                {(r.capabilities || []).map((cap) => (
                  <span key={cap} className="adm-pill">{cap}</span>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
