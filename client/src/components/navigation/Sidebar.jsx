import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home,
  BookOpen,
  Bookmark,
  Brain,
  Code2,
  Database,
  Layers,
  Zap,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  MessageSquareCode,
  HelpCircle,
  Building2,
  Compass,
  ShieldCheck,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isMasterAdminUser } from '../../../../shared/utils/adminRoles.js';
import './Sidebar.css';

const NAV_SECTIONS = [
  {
    id: 'overview',
    label: 'OVERVIEW',
    items: [
      { path: '/dashboard', label: 'Dashboard', icon: Home },
      { path: '/learning', label: 'Readiness & Plan', icon: Compass },
      { path: '/progress', label: 'Progress', icon: BarChart3 },
    ],
  },
  {
    id: 'learn',
    label: 'LEARN',
    items: [
      { path: '/subjects', label: 'Subjects', icon: BookOpen },
      { path: '/questions', label: 'Questions', icon: HelpCircle },
      { path: '/companies', label: 'Companies', icon: Building2 },
      { path: '/bookmarks', label: 'Bookmarks', icon: Bookmark },
      { path: '/revision', label: 'Revision', icon: Zap },
    ],
  },
  {
    id: 'practice',
    label: 'PRACTICE',
    items: [
      { path: '/practice', label: 'Practice Hub', icon: Brain },
      { path: '/coding', label: 'Coding', icon: Code2 },
      { path: '/sql', label: 'SQL', icon: Database },
      { path: '/flashcards', label: 'Flashcards', icon: Layers },
      { path: '/mock-interview', label: 'Mock Interview', icon: MessageSquareCode },
    ],
  },
  {
    id: 'system',
    label: 'SYSTEM',
    items: [
      { path: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile
}) {
  const { user } = useAuth();
  const isMasterAdmin = isMasterAdminUser(user);

  const visibleSections = React.useMemo(() => {
    if (!isMasterAdmin) return NAV_SECTIONS;
    return NAV_SECTIONS.map((sec) =>
      sec.id === 'system'
        ? {
            ...sec,
            items: [
              { path: '/master-admin', label: 'Master Admin', icon: ShieldCheck },
              ...sec.items,
            ],
          }
        : sec
    );
  }, [isMasterAdmin]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
        aria-label="Sidebar"
      >
        <div className="sidebar-header">
          <NavLink to="/dashboard" className="sidebar-brand" onClick={onCloseMobile}>
            <div className="brand-icon-box" aria-hidden="true">
              <Zap size={18} fill="currentColor" />
            </div>
            {(!collapsed || mobileOpen) && (
              <div className="brand-text">
                <span className="brand-title">INTERVIEW</span>
                <span className="brand-sub">HUB</span>
              </div>
            )}
          </NavLink>

          <button
            type="button"
            className="collapse-toggle"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>

          <button
            type="button"
            className="mobile-drawer-close"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          {visibleSections.map((section, idx) => (
            <div
              key={section.id}
              className={`sidebar-section ${idx > 0 ? 'has-divider' : ''}`}
              role="group"
              aria-labelledby={`nav-section-${section.id}`}
            >
              <span
                id={`nav-section-${section.id}`}
                className={`sidebar-section-label ${collapsed && !mobileOpen ? 'sr-only' : ''}`}
              >
                {section.label}
              </span>

              <div className="sidebar-section-items">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === '/dashboard' || item.path === '/practice'}
                      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                      onClick={onCloseMobile}
                      title={collapsed && !mobileOpen ? item.label : undefined}
                      aria-label={collapsed && !mobileOpen ? item.label : undefined}
                    >
                      <Icon size={18} className="nav-icon" aria-hidden="true" />
                      {(!collapsed || mobileOpen) && (
                        <span className="nav-text">{item.label}</span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
