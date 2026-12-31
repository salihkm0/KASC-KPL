import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { User, ArrowLeft } from 'lucide-react';
import { apiFetch, getImageUrl } from '../../lib/api';
import { Match, MatchEvent, Player, PlayerStats } from '../../types';
import { TeamBadge } from '../../components/common/TeamBadge';
import { MatchCard } from '../../components/match/MatchCard';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';

interface PlayerDetailData {
  player: Player;
  stats: PlayerStats;
  events: MatchEvent[];
  matches: Match[];
}

export const PlayerDetailPage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<PlayerDetailData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<PlayerDetailData>(`/public/players/${slug}`)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10">
        <LoadingSkeleton count={2} height="h-44" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold uppercase text-slate-900">Player Not Found</h1>
        <Link to="/players" className="text-emerald-700 text-sm mt-3 inline-block hover:underline">
          ← Back to Players
        </Link>
      </div>
    );
  }

  const { player, stats, matches } = data;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-emerald-700"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 flex flex-col md:flex-row items-center gap-6">
        <div className="w-24 h-24 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
          {player.photo ? (
            <img src={getImageUrl(player.photo)} alt={player.fullName} className="w-full h-full object-cover" />
          ) : (
            <User className="w-12 h-12 text-slate-400" />
          )}
        </div>

        <div className="flex-1 text-center md:text-left space-y-1.5">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
            <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-slate-900 text-white">
              #{player.jerseyNumber}
            </span>
            <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              {player.position}
            </span>
            {player.isCaptain && (
              <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                Captain
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-slate-900">{player.fullName}</h1>
          <Link
            to={`/teams/${player.team?.slug}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-emerald-700"
          >
            <TeamBadge team={player.team} size="xs" />
            {player.team?.name}
          </Link>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 w-full md:w-auto">
          {[
            { label: 'Apps', val: stats.appearances, color: 'text-slate-900' },
            { label: 'Goals', val: stats.goals, color: 'text-emerald-700' },
            { label: 'Assists', val: stats.assists, color: 'text-sky-700' },
            { label: 'Clean', val: stats.cleanSheets, color: 'text-emerald-600' },
            { label: 'Yellow', val: stats.yellowCards, color: 'text-amber-600' },
            { label: 'Red', val: stats.redCards, color: 'text-rose-600' },
          ].map((item) => (
            <div key={item.label} className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-center">
              <p className="text-[10px] uppercase text-slate-500">{item.label}</p>
              <p className={`font-mono text-xl font-bold mt-0.5 ${item.color}`}>{item.val}</p>
            </div>
          ))}
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-2xl font-extrabold uppercase text-slate-900">Match History</h2>
        {matches.length === 0 ? (
          <p className="text-sm text-slate-500">No published match appearances recorded yet.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {matches.map((m) => (
              <MatchCard key={m._id} match={m} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
