import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapPin, Shield, User, Award, ArrowLeft } from 'lucide-react';
import { apiFetch, getImageUrl } from '../../lib/api';
import { Match, Player, Team, TeamStats } from '../../types';
import { TeamBadge } from '../../components/common/TeamBadge';
import { MatchCard } from '../../components/match/MatchCard';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';

interface TeamDetailData {
  team: Team;
  stats: TeamStats;
  squad: Player[];
  upcomingFixtures: Match[];
  matchHistory: Match[];
}

export const TeamDetailPage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<TeamDetailData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<TeamDetailData>(`/public/teams/${slug}`)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10">
        <LoadingSkeleton count={3} height="h-40" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold uppercase text-slate-900">Team Not Found</h1>
        <Link to="/teams" className="text-emerald-700 text-sm mt-3 inline-block hover:underline">
          ← Back to Teams
        </Link>
      </div>
    );
  }

  const { team, stats, squad, upcomingFixtures, matchHistory } = data;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-emerald-700"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center gap-6">
        <TeamBadge team={team} size="xl" />
        <div className="flex-1 space-y-2">
          <span className="inline-block px-2.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-xs font-bold">
            {team.shortName}
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-slate-900">{team.name}</h1>
          <p className="text-slate-600 text-sm max-w-2xl">{team.description}</p>
          <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-emerald-600" /> Coach: <strong className="text-slate-900">{team.coach || 'TBA'}</strong>
            </span>
            <span className="flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-emerald-600" /> Captain: <strong className="text-slate-900">{team.captain?.fullName || 'TBA'}</strong>
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Ground: <strong className="text-slate-900">{team.homeGround}</strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4 text-center w-full md:w-auto">
          <div>
            <p className="text-[11px] uppercase text-slate-500">Points</p>
            <p className="font-mono text-2xl font-bold text-emerald-700">{stats.points}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase text-slate-500">Played</p>
            <p className="font-mono text-2xl font-bold text-slate-900">{stats.played}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase text-slate-500">Goals</p>
            <p className="font-mono text-2xl font-bold text-slate-900">{stats.goalsFor}</p>
          </div>
        </div>
      </div>

      <section>
        <h2 className="font-display text-2xl font-extrabold uppercase text-slate-900 mb-4">
          Squad ({squad.length})
        </h2>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {squad.map((player) => (
            <Link
              key={player._id}
              to={`/players/${player.slug}`}
              className="group rounded-xl bg-white border border-slate-200 hover:border-emerald-500 p-4 flex items-center gap-3 transition"
            >
              <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                {player.photo ? (
                  <img src={getImageUrl(player.photo)} alt={player.fullName} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-6 h-6 text-slate-400" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-emerald-700">#{player.jerseyNumber}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                    {player.position}
                  </span>
                  {player.isCaptain && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                      C
                    </span>
                  )}
                </div>
                <p className="font-display text-lg font-bold uppercase text-slate-900 group-hover:text-emerald-700 truncate">
                  {player.fullName}
                </p>
                <p className="text-[11px] text-slate-500">
                  {player.stats?.goals ?? 0}G • {player.stats?.assists ?? 0}A • {player.stats?.appearances ?? 0} Apps
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid md:grid-cols-2 gap-6">
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-extrabold uppercase text-slate-900">Upcoming Fixtures</h2>
          {upcomingFixtures.length === 0 ? (
            <p className="text-sm text-slate-500">No upcoming fixtures scheduled.</p>
          ) : (
            upcomingFixtures.map((m) => <MatchCard key={m._id} match={m} />)
          )}
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-2xl font-extrabold uppercase text-slate-900">Match History</h2>
          {matchHistory.length === 0 ? (
            <p className="text-sm text-slate-500">No completed matches yet.</p>
          ) : (
            matchHistory.map((m) => <MatchCard key={m._id} match={m} />)
          )}
        </section>
      </div>
    </div>
  );
};
