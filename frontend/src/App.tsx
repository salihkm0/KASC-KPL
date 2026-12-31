import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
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

// Admin Pages
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminTeamsPage } from './pages/admin/AdminTeamsPage';
import { AdminPlayersPage } from './pages/admin/AdminPlayersPage';
import { AdminMatchesPage } from './pages/admin/AdminMatchesPage';
import { AdminLiveControlPage } from './pages/admin/AdminLiveControlPage';
import { AdminResultsPage } from './pages/admin/AdminResultsPage';
import { AdminStatisticsPage } from './pages/admin/AdminStatisticsPage';
import { AdminNewsPage } from './pages/admin/AdminNewsPage';
import { AdminSponsorsPage } from './pages/admin/AdminSponsorsPage';
import { AdminRegistrationsPage } from './pages/admin/AdminRegistrationsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminAuditLogsPage } from './pages/admin/AdminAuditLogsPage';

const ProtectedAdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#090B0E] flex items-center justify-center text-lime-400 font-display text-2xl uppercase">
        Loading KPL Admin...
      </div>
    );
  }
  if (!user) return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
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
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
