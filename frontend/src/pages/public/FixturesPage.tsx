import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Trophy, Shield } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Match, Team } from '../../types';
import { MatchCard } from '../../components/match/MatchCard';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { EmptyState } from '../../components/common/EmptyState';

export const FixturesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);

  const [stageTab, setStageTab] = useState<'League' | 'Semi-Final' | 'Final' | ''>('League');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [teamFilter, setTeamFilter] = useState('');
  const [matchdayFilter, setMatchdayFilter] = useState('');

  useEffect(() => {
    apiFetch<Team[]>('/public/teams').then(setTeams).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (stageTab) params.set('stage', stageTab);
    if (statusFilter) params.set('status', statusFilter);
    if (teamFilter) params.set('team', teamFilter);
    if (matchdayFilter) params.set('matchday', matchdayFilter);

    apiFetch<Match[]>(`/public/matches?${params}`)
      .then(setMatches)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [stageTab, statusFilter, teamFilter, matchdayFilter]);

  const groupedByRound = matches.reduce<Record<string, Match[]>>((acc, m) => {
    const key = m.round || `Round ${m.matchday}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(m);
    return acc;
  }, {});

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Schedule</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-slate-900">Fixtures</h1>
      </div>

      {/* Stage Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { label: 'League Stage', val: 'League' as const },
          { label: 'Semi-Finals', val: 'Semi-Final' as const },
          { label: 'Final', val: 'Final' as const },
          { label: 'All Stages', val: '' as const },
        ].map((tab) => (
          <button
            key={tab.label}
            onClick={() => setStageTab(tab.val)}
            className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wide transition ${
              stageTab === tab.val
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Compact Filters */}
      <div className="grid sm:grid-cols-3 gap-3 bg-white border border-slate-200 p-3.5 rounded-xl">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
        >
          <option value="">All Statuses</option>
          <option value="Live">Live</option>
          <option value="Upcoming">Scheduled</option>
          <option value="Full Time">Completed</option>
        </select>

        <select
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
        >
          <option value="">All Teams</option>
          {teams.map((t) => (
            <option key={t._id} value={t._id}>{t.name}</option>
          ))}
        </select>

        <select
          value={matchdayFilter}
          onChange={(e) => setMatchdayFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
        >
          <option value="">All Rounds</option>
          {[1, 2, 3, 4, 5, 6].map((md) => (
            <option key={md} value={md}>Round {md}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSkeleton count={4} height="h-36" />
      ) : matches.length === 0 ? (
        <EmptyState title="No matches found" description="Try clearing one of the filters above." />
      ) : (
        <div className="space-y-7">
          {Object.entries(groupedByRound).map(([roundName, roundMatches]) => {
            const byeTeam = roundMatches.find((m) => m.byeTeam)?.byeTeam;
            return (
              <div key={roundName} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <h2 className="font-display text-xl font-extrabold uppercase text-slate-900 flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-emerald-600" />
                    {roundName}
                  </h2>
                  {byeTeam && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700">
                      <Shield className="w-3 h-3 text-amber-600" />
                      BYE: <strong>{byeTeam.name}</strong>
                    </span>
                  )}
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {roundMatches.map((m) => (
                    <MatchCard key={m._id} match={m} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
