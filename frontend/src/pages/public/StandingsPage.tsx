import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { StandingsRow } from '../../types';
import { TeamBadge } from '../../components/common/TeamBadge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';

export const StandingsPage: React.FC = () => {
  const [rows, setRows] = useState<StandingsRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<StandingsRow[]>('/public/standings')
      .then(setRows)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const hasMatchesStarted = rows.some((r) => r.played > 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">League Table</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-slate-900">Points Table</h1>
      </div>

      {loading ? (
        <LoadingSkeleton count={1} height="h-72" />
      ) : (
        <div className="space-y-2">
          <p className="sm:hidden text-[11px] font-medium text-slate-500">
            Swipe table horizontally to view W, D, L, GF, GA &amp; Form →
          </p>
          <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="sticky left-0 z-10 bg-slate-50 py-3 pl-3 pr-2 sm:px-4 w-10">Pos</th>
                  <th className="sticky left-10 z-10 bg-slate-50 py-3 px-2 sm:px-4 border-r border-slate-200/70 sm:border-r-0">Team</th>
                  <th className="py-3 px-2.5 text-center">MP</th>
                  <th className="py-3 px-2.5 text-center">W</th>
                  <th className="py-3 px-2.5 text-center">D</th>
                  <th className="py-3 px-2.5 text-center">L</th>
                  <th className="py-3 px-2.5 text-center">GF</th>
                  <th className="py-3 px-2.5 text-center">GA</th>
                  <th className="py-3 px-2.5 text-center">GD</th>
                  <th className="py-3 px-3 text-center">Form</th>
                  {hasMatchesStarted && <th className="py-3 px-3 text-center">Status</th>}
                  <th className="py-3 px-3 sm:px-4 text-right text-slate-900">PTS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => {
                  const isTop4 = hasMatchesStarted && r.position <= 4;
                  return (
                    <tr
                      key={r.team._id}
                      className={`group hover:bg-slate-50 transition ${isTop4 ? 'border-l-2 border-l-emerald-600' : ''}`}
                    >
                      <td className="sticky left-0 z-10 bg-white group-hover:bg-slate-50 py-3 pl-3 pr-2 sm:px-4 font-mono font-bold w-10">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded text-xs ${
                            isTop4 ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {r.position}
                        </span>
                      </td>
                      <td className="sticky left-10 z-10 bg-white group-hover:bg-slate-50 py-3 px-2 sm:px-4 border-r border-slate-100 sm:border-r-0">
                        <Link to={`/teams/${r.team.slug}`} className="flex items-center gap-2 font-semibold text-slate-900 hover:text-emerald-700">
                          <TeamBadge team={r.team} size="xs" />
                          <span className="whitespace-nowrap text-xs sm:text-sm">{r.team.name}</span>
                        </Link>
                      </td>
                      <td className="py-3 px-2.5 text-center font-mono text-xs sm:text-sm tabular-nums text-slate-700">{r.played}</td>
                      <td className="py-3 px-2.5 text-center font-mono text-xs sm:text-sm tabular-nums text-emerald-700">{r.won}</td>
                      <td className="py-3 px-2.5 text-center font-mono text-xs sm:text-sm tabular-nums text-slate-600">{r.drawn}</td>
                      <td className="py-3 px-2.5 text-center font-mono text-xs sm:text-sm tabular-nums text-rose-600">{r.lost}</td>
                      <td className="py-3 px-2.5 text-center font-mono text-xs sm:text-sm tabular-nums text-slate-600">{r.goalsFor}</td>
                      <td className="py-3 px-2.5 text-center font-mono text-xs sm:text-sm tabular-nums text-slate-600">{r.goalsAgainst}</td>
                      <td className="py-3 px-2.5 text-center font-mono text-xs sm:text-sm tabular-nums text-slate-600">
                        {r.goalDifference > 0 ? `+${r.goalDifference}` : r.goalDifference}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-center gap-1">
                          {(r.form || []).length === 0 ? (
                            <span className="text-xs text-slate-300">-</span>
                          ) : (
                            (r.form || []).map((f, idx) => (
                              <span
                                key={idx}
                                className={`w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center ${
                                  f === 'W'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : f === 'D'
                                    ? 'bg-slate-100 text-slate-600'
                                    : 'bg-rose-50 text-rose-600'
                                }`}
                              >
                                {f}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      {hasMatchesStarted && (
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          {isTop4 ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase">
                              <CheckCircle2 className="w-3 h-3" /> Semi-Final
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">Elimination</span>
                          )}
                        </td>
                      )}
                      <td className="py-3 px-3 sm:px-4 text-right font-mono text-sm sm:text-base font-extrabold text-slate-900 tabular-nums">
                        {r.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="text-xs text-slate-500 flex flex-wrap gap-4">
        <span><strong className="text-emerald-700">Top 4:</strong> Semi-Final Qualification (1st vs 4th, 2nd vs 3rd)</span>
        <span><strong>Tie-breakers:</strong> 1. Points • 2. Goal Difference • 3. Goals Scored • 4. Head-to-Head</span>
      </div>
    </div>
  );
};
