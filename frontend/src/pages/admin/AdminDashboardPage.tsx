import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Users, Calendar, Trophy, Radio, Flame, Clock } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';

interface OverviewData {
  totalTeams: number;
  totalPlayers: number;
  totalMatches: number;
  completedMatches: number;
  upcomingMatches: number;
  liveMatches: number;
  totalGoals: number;
  recentActivities: {
    _id: string;
    action: string;
    userEmail: string;
    details: string;
    createdAt: string;
  }[];
}

export const AdminDashboardPage: React.FC = () => {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<OverviewData>('/admin/users/dashboard-overview')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton count={3} height="h-28" />;

  const kpis = [
    { label: 'Teams', val: data?.totalTeams ?? 0, icon: Shield, color: 'text-emerald-700', to: '/admin/teams' },
    { label: 'Players', val: data?.totalPlayers ?? 0, icon: Users, color: 'text-sky-700', to: '/admin/players' },
    { label: 'Matches', val: data?.totalMatches ?? 0, icon: Calendar, color: 'text-slate-900', to: '/admin/matches' },
    { label: 'Live', val: data?.liveMatches ?? 0, icon: Radio, color: 'text-rose-600', to: '/admin/live-control' },
    { label: 'Completed', val: data?.completedMatches ?? 0, icon: Trophy, color: 'text-emerald-600', to: '/admin/results' },
    { label: 'Scheduled', val: data?.upcomingMatches ?? 0, icon: Clock, color: 'text-amber-600', to: '/admin/matches' },
    { label: 'Goals', val: data?.totalGoals ?? 0, icon: Flame, color: 'text-emerald-700', to: '/admin/statistics' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Overview</p>
          <h1 className="font-display text-3xl font-extrabold uppercase text-slate-900">Admin Dashboard</h1>
        </div>
        <Link
          to="/admin/matches"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold uppercase tracking-wider transition"
        >
          Manage Matches &amp; Scores
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              className="rounded-xl bg-white border border-slate-200 hover:border-emerald-500 p-4 transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase text-slate-500">{item.label}</span>
                <Icon className={`w-4 h-4 ${item.color}`} />
              </div>
              <p className={`font-mono text-2xl font-extrabold mt-1.5 ${item.color}`}>{item.val}</p>
            </Link>
          );
        })}
      </div>

      <div className="rounded-xl bg-white border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl font-bold uppercase text-slate-900">Recent Activity</h2>
          <Link to="/admin/audit-logs" className="text-xs font-semibold text-emerald-700 hover:underline">
            View Logs →
          </Link>
        </div>
        <div className="space-y-2">
          {data?.recentActivities?.length === 0 ? (
            <p className="text-sm text-slate-500">No recent activities logged.</p>
          ) : (
            data?.recentActivities?.map((log) => (
              <div
                key={log._id}
                className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono font-bold">
                    {log.action}
                  </span>
                  <span className="text-slate-700">{log.details}</span>
                </div>
                <span className="text-slate-400">
                  {log.userEmail} • {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
