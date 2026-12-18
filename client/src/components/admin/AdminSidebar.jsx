import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ShieldAlert,
  KeyRound,
  FolderKanban,
  HelpCircle,
  Layers,
  BookOpen,
  BarChart3,
  Activity,
  ScrollText,
  Settings,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  X
} from 'lucide-react';

const ADMIN_NAV_GROUPS = [
  {
    id: 'control',
    label: 'CONTROL CENTER',
    items: [{ path: '/master-admin', label: 'Overview', icon: LayoutDashboard, end: true }]
  },
  {
    id: 'access',
    label: 'ACCESS & GOVERNANCE',
    items: [
      { path: '/master-admin/users', label: 'Users', icon: Users },
      { path: '/master-admin/admins', label: 'Admins', icon: ShieldAlert },
      { path: '/master-admin/roles', label: 'Roles & Permissions', icon: KeyRound }
    ]
  },
  {
    id: 'curriculum',
    label: 'CURRICULUM CMS',
    items: [
      { path: '/master-admin/content', label: 'Subjects & Hub', icon: FolderKanban },
      { path: '/master-admin/mcqs', label: 'MCQs', icon: HelpCircle },
      { path: '/master-admin/flashcards', label: 'Flashcards', icon: Layers },
      { path: '/master-admin/materials', label: 'Study Materials', icon: BookOpen }
    ]
  },
  {
    id: 'observability',
    label: 'OBSERVABILITY & SYSTEM',
    items: [
      { path: '/master-admin/analytics', label: 'Analytics', icon: BarChart3 },
      { path: '/master-admin/monitoring', label: 'Monitoring', icon: Activity },
      { path: '/master-admin/audit-logs', label: 'Audit Logs', icon: ScrollText },
      { path: '/master-admin/settings', label: 'Settings', icon: Settings }
    ]
  }
];

export default function AdminSidebar({
  collapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile
}) {
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onCloseMobile?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileOpen, onCloseMobile]);

  const showText = !collapsed || mobileOpen;

  return (
    <>
      {mobileOpen && (
        <div className="adm-overlay" onClick={onCloseMobile} aria-hidden="true" />
      )}

      <aside
        className={`adm-sidebar${collapsed ? ' collapsed' : ''}${mobileOpen ? ' mobile-open' : ''}`}
        aria-label="Master Admin navigation"
      >
        <div className="adm-sidebar-head">
          <NavLink to="/master-admin" end className="adm-brand" onClick={onCloseMobile}>
            <span className="adm-brand-badge" aria-hidden="true">
              <ShieldCheck size={18} />
            </span>
            {showText && (
              <span className="adm-brand-text">
                <span className="adm-brand-title">INTERVIEW HUB</span>
                <span className="adm-brand-sub">Master Admin</span>
              </span>
            )}
          </NavLink>

          <button
            type="button"
            className="adm-icon-btn adm-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand admin sidebar' : 'Collapse admin sidebar'}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>

          {mobileOpen && (
            <button
              type="button"
              className="adm-icon-btn"
              onClick={onCloseMobile}
              aria-label="Close admin sidebar"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <nav className="adm-nav-scroll">
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.id} className="adm-nav-group">
              {showText && <div className="adm-nav-label">{group.label}</div>}
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={Boolean(item.end)}
                    onClick={onCloseMobile}
                    className={({ isActive }) => `adm-nav-link${isActive ? ' active' : ''}`}
                    title={!showText ? item.label : undefined}
                  >
                    <Icon size={17} aria-hidden="true" style={{ flexShrink: 0 }} />
                    {showText && <span>{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="adm-sidebar-foot">
          <NavLink to="/dashboard" className="adm-nav-link" onClick={onCloseMobile}>
            <ArrowLeft size={17} aria-hidden="true" style={{ flexShrink: 0 }} />
            {showText && <span>Student Portal</span>}
          </NavLink>
        </div>
      </aside>
    </>
  );
}
