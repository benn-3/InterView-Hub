import React from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, Search, Sun, Moon } from 'lucide-react';
import UserProfileMenu from '../auth/UserProfileMenu';
import './Header.css';

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/learning': 'Readiness & Plan',
  '/subjects': 'Study Subjects',
  '/questions': 'Interview Q&A Library',
  '/companies': 'Company-Wise Preparation',
  '/search': 'Global Search',
  '/bookmarks': 'Bookmarked Topics',
  '/practice': 'Practice Hub',
  '/practice/mcqs': 'MCQ Practice & Assessments',
  '/mcqs': 'MCQ Practice & Assessments',
  '/coding': 'Coding Interview Workspace',
  '/sql': 'SQL Practice Playground',
  '/sql-practice': 'SQL Practice Playground',
  '/flashcards': 'Concept Flashcards',
  '/mock-interview': 'Mock Interview Simulation',
  '/revision': 'Last-Minute Revision Sheet',
  '/progress': 'Analytics & Progress',
  '/settings': 'Preferences & Settings'
};

export default function Header({ mobileOpen, onOpenMobile, onOpenSearch, theme, onToggleTheme }) {
  const location = useLocation();

  const getPageTitle = () => {
    const path = location.pathname;
    if (path.startsWith('/topic/') || path.startsWith('/topics/') || path.startsWith('/learn/')) {
      return 'Study Material';
    }
    if (path.startsWith('/subjects/')) return 'Subject Overview';
    if (path.startsWith('/companies/')) return 'Company Preparation Kit';
    return PAGE_TITLES[path] || 'Interview Hub';
  };

  return (
    <header className="header">
      <div className="header-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          aria-expanded={Boolean(mobileOpen)}
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <span className="header-title">{getPageTitle()}</span>
      </div>

      <div className="header-center">
        <button
          type="button"
          className="search-trigger-btn"
          onClick={onOpenSearch}
          aria-label="Search topics, questions, and tags (Ctrl+K)"
        >
          <span className="search-hint">
            <Search size={15} aria-hidden="true" />
            <span>Search topics, questions, tags...</span>
          </span>
          <kbd className="kbd-shortcut">Ctrl K</kbd>
        </button>
      </div>

      <div className="header-right">
        <button
          type="button"
          className="header-icon-btn mobile-search-btn"
          onClick={onOpenSearch}
          aria-label="Search topics, questions, and tags"
          title="Search"
        >
          <Search size={18} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="header-icon-btn theme-toggle-btn"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </button>

        <UserProfileMenu />
      </div>
    </header>
  );
}
