import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../lib/api';
import { Match } from '../../types';
import { TeamBadge } from '../../components/common/TeamBadge';
import { ShareButtons } from '../../components/common/ShareButtons';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { EmptyState } from '../../components/common/EmptyState';

export const ResultsPage: React.FC = () => {
  const [results, setResults] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<Match[]>('/public/results')
      .then(setResults)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Confirmed Scores</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-slate-900">Results</h1>
      </div>

      {loading ? (
        <LoadingSkeleton count={3} height="h-36" />
      ) : results.length === 0 ? (
        <EmptyState title="No published results yet" description="Results appear here once confirmed by tournament officials." />
      ) : (
        <div className="space-y-4">
          {results.map((m) => (
            <div key={m._id} className="rounded-xl bg-white border border-slate-200 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-3">
                <span>
                  {m.round} • {new Date(m.matchDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} • {m.venue}
                </span>
                <ShareButtons
                  title={`Result: ${m.homeTeam?.name} ${m.homeScore}-${m.awayScore} ${m.awayTeam?.name} (KPL)`}
                  url={`${window.location.origin}/matches/${m._id}`}
                />
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                <Link to={m.homeTeam ? `/teams/${m.homeTeam.slug}` : '#'} className="flex items-center gap-2.5 hover:text-emerald-700 min-w-0">
                  <TeamBadge team={m.homeTeam} size="sm" />
                  <span className="font-display text-lg sm:text-2xl font-bold uppercase text-slate-900 truncate">{m.homeTeam?.name}</span>
                </Link>

                <Link
                  to={`/matches/${m._id}`}
                  className="px-4 py-1.5 rounded-lg bg-slate-100 border border-slate-200 font-mono text-xl sm:text-2xl font-extrabold text-slate-900 text-center"
                >
                  {m.homeScore} - {m.awayScore}
                </Link>

                <Link to={m.awayTeam ? `/teams/${m.awayTeam.slug}` : '#'} className="flex items-center justify-end gap-2.5 hover:text-emerald-700 min-w-0 text-right">
                  <span className="font-display text-lg sm:text-2xl font-bold uppercase text-slate-900 truncate">{m.awayTeam?.name}</span>
                  <TeamBadge team={m.awayTeam} size="sm" />
                </Link>
              </div>

              {m.goalScorers && m.goalScorers.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap gap-2 text-xs text-slate-600">
                  <span className="font-bold text-slate-400 uppercase">Goals:</span>
                  {m.goalScorers.map((g) => (
                    <span key={g._id} className="px-2 py-0.5 rounded bg-slate-100">
                      {g.player?.fullName} ({g.minute}&apos;)
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
