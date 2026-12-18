import React from 'react';

export default function AdminStatCard({
  label,
  value,
  sub = '',
  icon: Icon = null,
  tone = 'neutral'
}) {
  return (
    <div className="surface-card adm-stat-card">
      <div className="adm-stat-top">
        <span className="kpi-label">{label}</span>
        {Icon && (
          <span className={`adm-stat-icon adm-stat-icon--${tone}`} aria-hidden="true">
            <Icon size={15} />
          </span>
        )}
      </div>
      <div className="kpi-value">{value}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}
