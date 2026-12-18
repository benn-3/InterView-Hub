import React from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, Sun, Moon, ShieldCheck } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import UserProfileMenu from '../auth/UserProfileMenu';

const ROUTE_TITLES = {
  '/master-admin': 'Master Admin Overview',
  '/master-admin/users': 'User Lifecycle Management',
  '/master-admin/admins': 'Admin Privilege Management',
  '/master-admin/roles': 'Roles & Permission Matrix',
  '/master-admin/content': 'Curriculum Content Hub',
  '/master-admin/mcqs': 'MCQ Bank Management',
  '/master-admin/flashcards': 'Flashcard Deck Management',
  '/master-admin/materials': 'Study Materials & Coding Bank',
  '/master-admin/analytics': 'Platform Analytics',
  '/master-admin/monitoring': 'System Health & Monitoring',
  '/master-admin/audit-logs': 'Administrative Audit Logs',
  '/master-admin/settings': 'Platform Settings'
};

export default function AdminHeader({ mobileOpen, onOpenMobile }) {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const title = ROUTE_TITLES[location.pathname] || 'Master Admin Control Center';

  return (
    <header className="adm-header">
      <div className="adm-header-left">
        <button
          type="button"
          className="adm-icon-btn adm-mobile-menu"
          onClick={onOpenMobile}
          aria-label="Open admin menu"
          aria-expanded={Boolean(mobileOpen)}
        >
          <Menu size={18} aria-hidden="true" />
        </button>
        <span className="adm-header-title">{title}</span>
      </div>

      <div className="adm-header-right">
        <span className="adm-role-chip">
          <ShieldCheck size={13} aria-hidden="true" />
          Master Admin
        </span>

        <button
          type="button"
          className="adm-icon-btn"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        <UserProfileMenu />
      </div>
    </header>
  );
}
