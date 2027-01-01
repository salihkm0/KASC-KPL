import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PublicLayout } from './components/layout/PublicLayout';
import { AdminLayout } from './components/layout/AdminLayout';

// Public Pages
import { HomePage } from './pages/public/HomePage';
import { TeamsPage } from './pages/public/TeamsPage';
import { TeamDetailPage } from './pages/public/TeamDetailPage';
import { PlayersPage } from './pages/public/PlayersPage';
import { PlayerDetailPage } from './pages/public/PlayerDetailPage';
import { FixturesPage } from './pages/public/FixturesPage';
import { LiveMatchPage } from './pages/public/LiveMatchPage';
import { ResultsPage } from './pages/public/ResultsPage';
import { StandingsPage } from './pages/public/StandingsPage';
import { StatisticsPage } from './pages/public/StatisticsPage';
import { NewsPage } from './pages/public/NewsPage';
import { NewsDetailPage } from './pages/public/NewsDetailPage';
import { SponsorsPage } from './pages/public/SponsorsPage';
import { AboutPage } from './pages/public/AboutPage';
import { ContactPage } from './pages/public/ContactPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { NotFoundPage } from './pages/public/NotFoundPage';
import { ObsOverlayPage } from './pages/public/ObsOverlayPage';

// Lazy-loaded Admin Pages (keeps public bundle fast)
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const AdminTeamsPage = lazy(() => import('./pages/admin/AdminTeamsPage').then((m) => ({ default: m.AdminTeamsPage })));
const AdminPlayersPage = lazy(() => import('./pages/admin/AdminPlayersPage').then((m) => ({ default: m.AdminPlayersPage })));
const AdminMatchesPage = lazy(() => import('./pages/admin/AdminMatchesPage').then((m) => ({ default: m.AdminMatchesPage })));
const AdminLiveControlPage = lazy(() => import('./pages/admin/AdminLiveControlPage').then((m) => ({ default: m.AdminLiveControlPage })));
const AdminResultsPage = lazy(() => import('./pages/admin/AdminResultsPage').then((m) => ({ default: m.AdminResultsPage })));
const AdminStatisticsPage = lazy(() => import('./pages/admin/AdminStatisticsPage').then((m) => ({ default: m.AdminStatisticsPage })));
const AdminNewsPage = lazy(() => import('./pages/admin/AdminNewsPage').then((m) => ({ default: m.AdminNewsPage })));
const AdminSponsorsPage = lazy(() => import('./pages/admin/AdminSponsorsPage').then((m) => ({ default: m.AdminSponsorsPage })));
const AdminRegistrationsPage = lazy(() => import('./pages/admin/AdminRegistrationsPage').then((m) => ({ default: m.AdminRegistrationsPage })));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage })));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })));
const AdminAuditLogsPage = lazy(() => import('./pages/admin/AdminAuditLogsPage').then((m) => ({ default: m.AdminAuditLogsPage })));

const ProtectedAdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-emerald-700 font-display text-2xl uppercase">
        Loading KPL Admin...
      </div>
    );
  }
  if (!user) return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
};

const AdminFallback = () => (
  <div className="min-h-[40vh] flex items-center justify-center text-sm text-slate-500">
    Loading...
  </div>
);

export function App() {
  return (
    <AuthProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 2500,
          style: {
            fontSize: '13px',
            fontWeight: 600,
            borderRadius: '10px',
          },
        }}
      />
      <BrowserRouter>
        <Suspense fallback={<AdminFallback />}>
          <Routes>
            {/* Public Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/teams" element={<TeamsPage />} />
              <Route path="/teams/:slug" element={<TeamDetailPage />} />
              <Route path="/players" element={<PlayersPage />} />
              <Route path="/players/:slug" element={<PlayerDetailPage />} />
              <Route path="/fixtures" element={<FixturesPage />} />
              <Route path="/matches/:id" element={<LiveMatchPage />} />
              <Route path="/results" element={<ResultsPage />} />
              <Route path="/standings" element={<StandingsPage />} />
              <Route path="/statistics" element={<StatisticsPage />} />
              <Route path="/news" element={<NewsPage />} />
              <Route path="/news/:slug" element={<NewsDetailPage />} />
              <Route path="/sponsors" element={<SponsorsPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* OBS Transparent Broadcast Overlay */}
            <Route path="/overlay/:id" element={<ObsOverlayPage />} />

            {/* Admin Auth */}
            <Route path="/admin/login" element={<AdminLoginPage />} />

            {/* Protected Admin Dashboard */}
            <Route
              path="/admin"
              element={
                <ProtectedAdminRoute>
                  <AdminLayout />
                </ProtectedAdminRoute>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="teams" element={<AdminTeamsPage />} />
              <Route path="players" element={<AdminPlayersPage />} />
              <Route path="matches" element={<AdminMatchesPage />} />
              <Route path="live-control" element={<AdminLiveControlPage />} />
              <Route path="results" element={<AdminResultsPage />} />
              <Route path="statistics" element={<AdminStatisticsPage />} />
              <Route path="news" element={<AdminNewsPage />} />
              <Route path="sponsors" element={<AdminSponsorsPage />} />
              <Route path="registrations" element={<AdminRegistrationsPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="audit-logs" element={<AdminAuditLogsPage />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
