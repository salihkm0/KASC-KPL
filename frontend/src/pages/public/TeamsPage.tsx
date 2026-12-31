import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Shield, UserCheck } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Team } from '../../types';
import { TeamBadge } from '../../components/common/TeamBadge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { EmptyState } from '../../components/common/EmptyState';

export const TeamsPage: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    apiFetch<Team[]>('/public/teams')
      .then(setTeams)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = teams.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.shortName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">KPL Clubs</p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-slate-900">
            Teams
          </h1>
        </div>
        <input
          type="text"
          placeholder="Search club..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 w-full sm:w-64"
        />
      </div>

      {loading ? (
        <LoadingSkeleton count={4} height="h-48" />
      ) : filtered.length === 0 ? (
        <EmptyState title="No teams found" description="Try another search query." />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((team) => (
            <Link
              key={team._id}
              to={`/teams/${team.slug}`}
              className="group rounded-xl bg-white border border-slate-200 hover:border-emerald-500 p-5 transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <TeamBadge team={team} size="md" />
                  <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-xs font-bold text-slate-700">
                    {team.shortName}
                  </span>
                </div>

                <h2 className="font-display text-2xl font-bold uppercase text-slate-900 group-hover:text-emerald-700 transition">
                  {team.name}
                </h2>

                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Captain: <strong className="text-slate-900">{team.captain?.fullName || 'TBA'}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Shield className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Coach: <strong className="text-slate-900">{team.coach || 'TBA'}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Squad: <strong className="text-slate-900">{team.playerCount ?? 0} Players</strong></span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 grid grid-cols-5 text-center text-xs">
                <div>
                  <p className="text-slate-400">MP</p>
                  <p className="font-mono font-bold text-slate-900">{team.stats?.played ?? 0}</p>
                </div>
                <div>
                  <p className="text-slate-400">W</p>
                  <p className="font-mono font-bold text-emerald-700">{team.stats?.won ?? 0}</p>
                </div>
                <div>
                  <p className="text-slate-400">D</p>
                  <p className="font-mono font-bold text-slate-600">{team.stats?.drawn ?? 0}</p>
                </div>
                <div>
                  <p className="text-slate-400">L</p>
                  <p className="font-mono font-bold text-rose-600">{team.stats?.lost ?? 0}</p>
                </div>
                <div>
                  <p className="text-slate-400">PTS</p>
                  <p className="font-mono font-bold text-slate-900">{team.stats?.points ?? 0}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
