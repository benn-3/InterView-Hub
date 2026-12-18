import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldCheck, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isMasterAdminUser } from '../../../../shared/utils/adminRoles.js';

export default function AdminProtectedRoute({ children }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-primary)',
          color: 'var(--text-primary)',
          gap: 'var(--space-4)',
          padding: 'var(--space-6)'
        }}
      >
        <ShieldCheck size={32} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--text-secondary)' }}>
          <Loader2 size={16} aria-hidden="true" />
          <span>Verifying Master Admin authorization...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  if (!isMasterAdminUser(user)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children || <Outlet />;
}
