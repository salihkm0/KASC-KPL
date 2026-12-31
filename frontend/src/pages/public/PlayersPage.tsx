import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { User, Search } from 'lucide-react';
import { apiFetch, getImageUrl } from '../../lib/api';
import { Player, Team } from '../../types';
import { TeamBadge } from '../../components/common/TeamBadge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { EmptyState } from '../../components/common/EmptyState';

export const PlayersPage: React.FC = () => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState('');
  const [posFilter, setPosFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    apiFetch<Team[]>('/public/teams').then(setTeams).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: '24',
      ...(search ? { search } : {}),
      ...(teamFilter ? { team: teamFilter } : {}),
      ...(posFilter ? { position: posFilter } : {}),
    });
    apiFetch<{ players: Player[]; totalPages: number }>(`/public/players?${params}`)
      .then((res) => {
        setPlayers(res.players);
        setTotalPages(res.totalPages || 1);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, teamFilter, posFilter, page]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Directory</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-slate-900">Players</h1>
      </div>

      <div className="grid sm:grid-cols-3 gap-3 bg-white border border-slate-200 p-3.5 rounded-xl">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search player name..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
          />
        </div>
        <select
          value={teamFilter}
          onChange={(e) => {
            setTeamFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
        >
          <option value="">All Teams</option>
          {teams.map((t) => (
            <option key={t._id} value={t._id}>{t.name}</option>
          ))}
        </select>
        <select
          value={posFilter}
          onChange={(e) => {
            setPosFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
        >
          <option value="">All Positions</option>
          <option value="GK">Goalkeeper (GK)</option>
          <option value="DEF">Defender (DEF)</option>
          <option value="MID">Midfielder (MID)</option>
          <option value="FWD">Forward (FWD)</option>
        </select>
      </div>

      {loading ? (
        <LoadingSkeleton count={4} height="h-40" />
      ) : players.length === 0 ? (
        <EmptyState title="No players found" description="Adjust your filters to see registered players." />
      ) : (
        <>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {players.map((p) => (
              <Link
                key={p._id}
                to={`/players/${p.slug}`}
                className="group rounded-xl bg-white border border-slate-200 hover:border-emerald-500 p-4 transition"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
                    {p.photo ? (
                      <img src={getImageUrl(p.photo)} alt={p.fullName} className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-6 h-6 text-slate-400" />
                    )}
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-lg font-extrabold text-emerald-700">#{p.jerseyNumber}</span>
                    <p className="text-[10px] font-bold uppercase text-slate-500">{p.position}</p>
                  </div>
                </div>

                <h3 className="font-display text-lg font-bold uppercase text-slate-900 group-hover:text-emerald-700 truncate">
                  {p.fullName}
                </h3>
                <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500">
                  <TeamBadge team={p.team} size="xs" />
                  <span className="truncate">{p.team?.name}</span>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 grid grid-cols-4 text-center text-[11px]">
                  <div>
                    <p className="text-slate-400">APPS</p>
                    <p className="font-mono font-bold text-slate-900">{p.stats?.appearances ?? 0}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">GLS</p>
                    <p className="font-mono font-bold text-emerald-700">{p.stats?.goals ?? 0}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">AST</p>
                    <p className="font-mono font-bold text-sky-700">{p.stats?.assists ?? 0}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">YC/RC</p>
                    <p className="font-mono font-bold text-amber-600">
                      {p.stats?.yellowCards ?? 0}/{p.stats?.redCards ?? 0}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 pt-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-4 py-2 rounded-lg bg-white border border-slate-200 disabled:opacity-40 text-xs font-semibold"
              >
                Previous
              </button>
              <span className="px-3 py-2 text-xs text-slate-500 font-mono">
                {page} / {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-2 rounded-lg bg-white border border-slate-200 disabled:opacity-40 text-xs font-semibold"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
