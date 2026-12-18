import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/layout/Layout';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/Login';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AdminProtectedRoute from './components/admin/AdminProtectedRoute';
import AdminLayout from './components/admin/AdminLayout';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

const MasterAdminDashboard = lazy(() => import('./pages/admin/MasterAdminDashboard'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminAdminsPage = lazy(() => import('./pages/admin/AdminAdminsPage'));
const AdminRolesPage = lazy(() => import('./pages/admin/AdminRolesPage'));
const AdminContentHubPage = lazy(() => import('./pages/admin/AdminContentHubPage'));
const AdminMcqsPage = lazy(() => import('./pages/admin/AdminMcqsPage'));
const AdminFlashcardsPage = lazy(() => import('./pages/admin/AdminFlashcardsPage'));
const AdminMaterialsPage = lazy(() => import('./pages/admin/AdminMaterialsPage'));
const AdminAnalyticsPage = lazy(() => import('./pages/admin/AdminAnalyticsPage'));
const AdminMonitoringPage = lazy(() => import('./pages/admin/AdminMonitoringPage'));
const AdminAuditLogsPage = lazy(() => import('./pages/admin/AdminAuditLogsPage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));

const NotFound = lazy(() => import('./pages/NotFound'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Subjects = lazy(() => import('./pages/Subjects'));
const SubjectDetail = lazy(() => import('./pages/SubjectDetail'));
const StudyMaterial = lazy(() => import('./pages/StudyMaterial'));
const SearchPage = lazy(() => import('./pages/Search'));
const Bookmarks = lazy(() => import('./pages/Bookmarks'));
const PracticeHub = lazy(() => import('./pages/Practice'));
const MCQsPage = lazy(() => import('./pages/MCQsPage'));
const CodingPractice = lazy(() => import('./pages/Coding'));
const SQLPractice = lazy(() => import('./pages/SQLPractice'));
const Flashcards = lazy(() => import('./pages/Flashcards'));
const MockInterview = lazy(() => import('./pages/MockInterview'));
const RevisionMode = lazy(() => import('./pages/Revision'));
const ProgressPage = lazy(() => import('./pages/Progress'));
const SettingsPage = lazy(() => import('./pages/Settings'));
const QuestionsPage = lazy(() => import('./pages/Questions'));
const Companies = lazy(() => import('./pages/Companies'));
const CompanyDetail = lazy(() => import('./pages/CompanyDetail'));
const LearningHub = lazy(() => import('./pages/LearningHub'));

function RouteLoader() {
  return (
    <div className="route-loader" role="status" aria-live="polite" aria-label="Loading module">
      <div className="route-loader-bar" style={{ width: '38%', height: '24px' }} />
      <div className="route-loader-bar" style={{ width: '62%' }} />
      <div className="route-loader-card" />
      <div className="route-loader-card" />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />

            {/* Protected Routes (Requires verified Google SSO session) */}
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/subjects" element={<Subjects />} />
                <Route path="/subjects/:subject" element={<SubjectDetail />} />
                <Route path="/topic/:topicId" element={<StudyMaterial />} />
                <Route path="/topics/:topicId" element={<StudyMaterial />} />
                <Route path="/learn/:topicId" element={<StudyMaterial />} />
                <Route path="/learn" element={<Navigate to="/subjects" replace />} />
                <Route path="/study-material" element={<Navigate to="/subjects" replace />} />
                <Route path="/questions" element={<QuestionsPage />} />
                <Route path="/companies" element={<Companies />} />
                <Route path="/companies/:companyId" element={<CompanyDetail />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/bookmarks" element={<Bookmarks />} />
                <Route path="/practice" element={<PracticeHub />} />
                <Route path="/practice/mcqs" element={<MCQsPage />} />
                <Route path="/mcqs" element={<MCQsPage />} />
                <Route path="/coding" element={<CodingPractice />} />
                <Route path="/sql" element={<SQLPractice />} />
                <Route path="/sql-practice" element={<SQLPractice />} />
                <Route path="/flashcards" element={<Flashcards />} />
                <Route path="/mock-interview" element={<MockInterview />} />
                <Route path="/revision" element={<RevisionMode />} />
                <Route path="/progress" element={<ProgressPage />} />
                <Route path="/learning" element={<LearningHub />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Route>

            {/* Isolated Master Admin Control Center */}
            <Route element={<AdminProtectedRoute />}>
              <Route element={<AdminLayout />}>
                <Route path="/master-admin" element={<MasterAdminDashboard />} />
                <Route path="/master-admin/users" element={<AdminUsersPage />} />
                <Route path="/master-admin/admins" element={<AdminAdminsPage />} />
                <Route path="/master-admin/roles" element={<AdminRolesPage />} />
                <Route path="/master-admin/content" element={<AdminContentHubPage />} />
                <Route path="/master-admin/mcqs" element={<AdminMcqsPage />} />
                <Route path="/master-admin/flashcards" element={<AdminFlashcardsPage />} />
                <Route path="/master-admin/materials" element={<AdminMaterialsPage />} />
                <Route path="/master-admin/analytics" element={<AdminAnalyticsPage />} />
                <Route path="/master-admin/monitoring" element={<AdminMonitoringPage />} />
                <Route path="/master-admin/audit-logs" element={<AdminAuditLogsPage />} />
                <Route path="/master-admin/settings" element={<AdminSettingsPage />} />
              </Route>
            </Route>

            {/* Fallback 404 Route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
  );
}
