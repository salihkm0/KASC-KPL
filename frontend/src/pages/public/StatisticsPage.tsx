import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../lib/api';
import { Player, Team, TeamStats } from '../../types';
import { TeamBadge } from '../../components/common/TeamBadge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';

interface StatRow {
  _id: string;
  player: Player;
  team: Team;
  goals: number;
  assists: number;
  appearances: number;
  cleanSheets: number;
  yellowCards: number;
  redCards: number;
}

interface StatsResponse {
  summary: { totalMatchesPlayed: number; totalGoalsScored: number; avgGoalsPerMatch: number };
  topScorers: StatRow[];
  topAssists: StatRow[];
  mostAppearances: StatRow[];
  mostCleanSheets: StatRow[];
  mostYellowCards: StatRow[];
  mostRedCards: StatRow[];
  bestAttack: (TeamStats & { team: Team })[];
  bestDefence: (TeamStats & { team: Team })[];
}

export const StatisticsPage: React.FC = () => {
  const [data, setData] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<StatsResponse>('/public/statistics')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10">
        <LoadingSkeleton count={4} height="h-44" />
      </div>
    );
  }

  const renderLeaderboard = (title: string, rows: StatRow[], metricKey: keyof StatRow, color = 'text-emerald-700') => (
    <div className="rounded-xl bg-white border border-slate-200 p-5">
      <h3 className="font-display text-xl font-bold uppercase text-slate-900 mb-3">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-slate-500">No data recorded yet.</p>
      ) : (
        <div className="space-y-2">
          {rows.map((r, i) => (
            <Link
              key={r._id}
              to={`/players/${r.player?.slug}`}
              className="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-slate-100 transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono text-xs font-bold text-slate-400 w-4">{i + 1}</span>
                <TeamBadge team={r.team} size="xs" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{r.player?.fullName}</p>
                  <p className="text-[11px] text-slate-500">{r.team?.shortName} • {r.player?.position}</p>
                </div>
              </div>
              <span className={`font-mono text-base font-extrabold tabular-nums ${color}`}>
                {String(r[metricKey])}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Analytics</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-slate-900">Statistics</h1>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-wider text-slate-500">Matches</p>
          <p className="font-mono text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            {data?.summary.totalMatchesPlayed ?? 0}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-wider text-slate-500">Goals</p>
          <p className="font-mono text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-1">
            {data?.summary.totalGoalsScored ?? 0}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-wider text-slate-500">Goals / Match</p>
          <p className="font-mono text-2xl sm:text-3xl font-extrabold text-sky-700 mt-1">
            {data?.summary.avgGoalsPerMatch ?? 0}
          </p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {renderLeaderboard('Top Goal Scorers', data?.topScorers || [], 'goals', 'text-emerald-700')}
        {renderLeaderboard('Top Assists', data?.topAssists || [], 'assists', 'text-sky-700')}
        {renderLeaderboard('Clean Sheets (GK)', data?.mostCleanSheets || [], 'cleanSheets', 'text-emerald-600')}
        {renderLeaderboard('Most Appearances', data?.mostAppearances || [], 'appearances', 'text-slate-900')}
        {renderLeaderboard('Yellow Cards', data?.mostYellowCards || [], 'yellowCards', 'text-amber-600')}
        {renderLeaderboard('Red Cards', data?.mostRedCards || [], 'redCards', 'text-rose-600')}
      </div>
    </div>
  );
};
