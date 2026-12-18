import React from 'react';
import { Link } from 'react-router-dom';
import { Zap, Home, ArrowLeft } from 'lucide-react';
import Footer from '../components/layout/Footer';
import { useAuth } from '../context/AuthContext';

export default function NotFound() {
  const { isAuthenticated } = useAuth();

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg-primary)',
      }}
    >
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '2rem',
          color: 'var(--text-primary)',
        }}
      >
      <div
        className="surface-card"
        style={{
          maxWidth: '520px',
          width: '100%',
          padding: '2.5rem 2rem',
          borderRadius: 'var(--radius-xl)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface-navy)',
            border: '1px solid var(--surface-navy-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--ot-cream)',
            marginBottom: '1.25rem',
          }}
        >
          <Zap size={26} fill="currentColor" />
        </div>

        <span className="ot-eyebrow" style={{ marginBottom: '0.4rem' }}>
          Error 404
        </span>

        <h1
          style={{
            fontSize: 'clamp(3.25rem, 8vw, 4.75rem)',
            fontWeight: 800,
            lineHeight: 0.95,
            marginBottom: '0.75rem',
            fontFamily: 'var(--font-heading)',
            letterSpacing: '-0.04em',
            color: 'var(--ot-terracotta)',
          }}
        >
          404
        </h1>

        <h2 style={{ fontSize: '1.45rem', fontWeight: 700, marginBottom: '0.65rem', fontFamily: 'var(--font-heading)' }}>
          Page Not Found
        </h2>

        <p
          style={{
            color: 'var(--text-secondary)',
            fontSize: '0.96rem',
            maxWidth: '420px',
            marginBottom: '1.85rem',
            lineHeight: 1.6,
          }}
        >
          The study guide, question, or lesson path you requested does not exist or has been moved.
        </p>

        <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link to={isAuthenticated ? '/dashboard' : '/'} className="btn-primary">
            <Home size={16} />
            <span>{isAuthenticated ? 'Return to Dashboard' : 'Return to Homepage'}</span>
          </Link>
        </div>
      </div>
      </div>
      <Footer />
    </div>
  );
}
