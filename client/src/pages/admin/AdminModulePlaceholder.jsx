import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Wrench } from 'lucide-react';

export default function AdminModulePlaceholder({ title, description }) {
  return (
    <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      <div className="adm-actions-row">
        <Wrench size={20} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
        <h1 className="page-title" style={{ fontSize: 'var(--text-section-title)' }}>{title}</h1>
      </div>
      <p className="page-subtitle" style={{ margin: 0 }}>{description}</p>
      <div>
        <Link to="/master-admin" className="btn-secondary">
          <ArrowLeft size={15} /> Back to Overview
        </Link>
      </div>
    </div>
  );
}
