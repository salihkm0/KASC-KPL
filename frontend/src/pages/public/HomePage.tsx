import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Radio,
  Trophy,
  Crown,
  Lock,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import {
  Match,
  StandingsRow,
  Team,
  TournamentOverview,
  TournamentSettings,
} from '../../types';
import { CountdownTimer } from '../../components/common/CountdownTimer';
import { TeamBadge } from '../../components/common/TeamBadge';
import { MatchCard } from '../../components/match/MatchCard';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { LiveMatchClock } from '../../components/common/LiveMatchClock';

interface HomeData {
  settings: TournamentSettings;
  liveMatches: Match[];
  upcomingMatches: Match[];
  latestResults: Match[];
  standings: StandingsRow[];
  teams: Team[];
  tournament?: TournamentOverview;
}

export const HomePage: React.FC = () => {
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadHome = () => {
    apiFetch<HomeData>('/public/home')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHome();
    const socket = getSocket();
    socket.on('live_scoreboard_update', loadHome);
    return () => {
      socket.off('live_scoreboard_update', loadHome);
    };
  }, []);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <LoadingSkeleton count={1} height="h-56" />
        <LoadingSkeleton count={2} height="h-40" />
      </div>
    );
  }

  const settings = data?.settings;
  const tournament = data?.tournament;
  const champion = tournament?.champion;
  const hasMatchesStarted = data?.standings?.some((s) => s.played > 0);

  return (
    <div className="space-y-10 pb-8">
      {/* Clean White Hero */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold uppercase tracking-wider">
                <Trophy className="w-3.5 h-3.5" />
                KASC Kalarandi • {settings?.season || 'Season 04'} • {data?.teams?.length ?? 6} Teams • {tournament?.totalMatches ?? 21} Matches
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold uppercase tracking-tight text-slate-900 leading-[0.95]">
                {settings?.tournamentName || 'Kalarandi Premier League'}
              </h1>

              <p className="text-slate-600 text-sm sm:text-base max-w-xl">
                {settings?.tagline || 'KASC Kalarandi Present KPL Season 04'} • Jan 5 • 6 PM – 11 PM • {settings?.defaultVenue || 'FIFO Turf, Veettukad'}
              </p>

              <div className="grid grid-cols-3 gap-2.5 max-w-md pt-1">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[10px] uppercase font-semibold text-slate-500">League</p>
                  <p className="font-mono text-base font-bold text-slate-900 mt-0.5">
                    {tournament?.completedLeagueCount ?? 0}/{tournament?.leagueMatchesCount ?? 18}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[10px] uppercase font-semibold text-slate-500">Semi-Finals</p>
                  <p className="font-display text-sm font-bold uppercase text-slate-900 mt-1">
                    {tournament?.leagueCompleted ? 'Qualified' : 'Top 4'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[10px] uppercase font-semibold text-slate-500">Final</p>
                  <p className="font-display text-sm font-bold uppercase text-emerald-700 mt-1">
                    {champion ? champion.shortName : 'Champion'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <Link
                  to="/fixtures"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider transition"
                >
                  Fixtures <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/standings"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs uppercase tracking-wider border border-slate-300 transition"
                >
                  Points Table
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              {data?.liveMatches && data.liveMatches.length > 0 ? (
                <div className="rounded-2xl bg-white border border-rose-200 p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[11px] font-bold uppercase">
                      <Radio className="w-3 h-3 animate-pulse" />
                      {data.liveMatches[0].half && data.liveMatches[0].half !== 'Not Started'
                        ? data.liveMatches[0].half
                        : 'Live Match'}
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-900">
                      <LiveMatchClock match={data.liveMatches[0]} />
                    </span>
                  </div>
                  <div className="grid grid-cols-3 items-center gap-3 text-center">
                    <div className="flex flex-col items-center gap-1.5">
                      <TeamBadge team={data.liveMatches[0].homeTeam} size="md" />
                      <p className="font-display text-base font-bold uppercase text-slate-900">
                        {data.liveMatches[0].homeTeam?.name}
                      </p>
                    </div>
                    <div className="py-2 px-3 rounded-xl bg-slate-100 font-mono text-2xl font-extrabold text-slate-900">
                      {data.liveMatches[0].homeScore} - {data.liveMatches[0].awayScore}
                    </div>
                    <div className="flex flex-col items-center gap-1.5">
                      <TeamBadge team={data.liveMatches[0].awayTeam} size="md" />
                      <p className="font-display text-base font-bold uppercase text-slate-900">
                        {data.liveMatches[0].awayTeam?.name}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={`/matches/${data.liveMatches[0]._id}`}
                    className="mt-4 w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold uppercase tracking-wider transition"
                  >
                    Match Centre <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Next Scheduled Match
                    </span>
                    <CountdownTimer
                      targetDate={(() => {
                        const next = data?.upcomingMatches?.[0];
                        if (!next) return settings?.startDate;
                        const datePart = new Date(next.matchDate).toISOString().split('T')[0];
                        const timePart = next.kickOffTime || '16:00';
                        return `${datePart}T${timePart}:00`;
                      })()}
                    />
                  </div>
                  {data?.upcomingMatches?.[0] ? (
                    <MatchCard match={data.upcomingMatches[0]} />
                  ) : (
                    <p className="text-slate-500 text-sm">All scheduled matches completed.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Champion Banner */}
      {champion && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-6 sm:p-8 text-center space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold uppercase tracking-wider">
              <Crown className="w-3.5 h-3.5" />
              KPL {settings?.season || 'Season 2027'} Champion
            </span>
            <div className="flex flex-col items-center gap-2">
              <TeamBadge team={champion} size="xl" />
              <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-slate-900">
                {champion.name}
              </h2>
              {tournament?.finalMatch && (
                <p className="font-mono text-sm font-semibold text-slate-700">
                  Final: {tournament.finalMatch.homeTeam?.shortName} {tournament.finalMatch.homeScore} -{' '}
                  {tournament.finalMatch.awayScore} {tournament.finalMatch.awayTeam?.shortName}
                  {tournament.finalMatch.decidedByPenalties &&
                    ` (${tournament.finalMatch.homePenalties}-${tournament.finalMatch.awayPenalties} Pens)`}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Points Table */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-slate-900">
                Points Table
              </h2>
              <p className="text-xs text-slate-500">Top 4 qualify for Semi-Finals</p>
            </div>
            <Link to="/standings" className="text-xs font-semibold text-emerald-700 hover:underline">
              Full Table →
            </Link>
          </div>

          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-sm text-left min-w-[460px]">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-2">#</th>
                  <th className="py-2.5">Team</th>
                  <th className="py-2.5 text-center">MP</th>
                  <th className="py-2.5 text-center">W</th>
                  <th className="py-2.5 text-center">D</th>
                  <th className="py-2.5 text-center">L</th>
                  <th className="py-2.5 text-center">GD</th>
                  <th className="py-2.5 text-right text-slate-900">PTS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.standings?.map((row) => (
                  <tr
                    key={row.team._id}
                    className={`hover:bg-slate-50 transition ${
                      hasMatchesStarted && row.position <= 4 ? 'border-l-2 border-l-emerald-600' : ''
                    }`}
                  >
                    <td className="py-3 pr-2 font-mono font-semibold text-slate-500">{row.position}</td>
                    <td className="py-3">
                      <Link to={`/teams/${row.team.slug}`} className="flex items-center gap-2.5 font-semibold text-slate-900 hover:text-emerald-700">
                        <TeamBadge team={row.team} size="xs" />
                        <span className="truncate max-w-[140px] sm:max-w-none">{row.team.name}</span>
                      </Link>
                    </td>
                    <td className="py-3 text-center font-mono tabular-nums text-slate-600">{row.played}</td>
                    <td className="py-3 text-center font-mono tabular-nums text-emerald-700">{row.won}</td>
                    <td className="py-3 text-center font-mono tabular-nums text-slate-600">{row.drawn}</td>
                    <td className="py-3 text-center font-mono tabular-nums text-rose-600">{row.lost}</td>
                    <td className="py-3 text-center font-mono tabular-nums text-slate-600">
                      {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                    </td>
                    <td className="py-3 text-right font-mono font-bold text-slate-900 tabular-nums">{row.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Knockout Bracket */}
      {tournament && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-slate-900">
              Semi-Finals &amp; Final
            </h2>
            {!tournament.leagueCompleted ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-medium">
                <Lock className="w-3.5 h-3.5" />
                Unlocks after League Stage ({tournament.completedLeagueCount}/{tournament.leagueMatchesCount})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Top 4 Qualified
              </span>
            )}
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {tournament.semiFinals.map((sf) => (
              <MatchCard key={sf._id} match={sf} />
            ))}
            {tournament.finalMatch && <MatchCard match={tournament.finalMatch} />}
          </div>
        </section>
      )}

      {/* Upcoming & Results */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-slate-900">
              Upcoming Matches
            </h2>
            <Link to="/fixtures" className="text-xs font-semibold text-emerald-700 hover:underline">
              All Fixtures →
            </Link>
          </div>
          <div className="grid gap-3">
            {data?.upcomingMatches?.slice(0, 3).map((m) => (
              <MatchCard key={m._id} match={m} />
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-slate-900">
              Latest Results
            </h2>
            <Link to="/results" className="text-xs font-semibold text-emerald-700 hover:underline">
              All Results →
            </Link>
          </div>
          {data?.latestResults?.length === 0 ? (
            <div className="rounded-xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
              No completed matches yet.
            </div>
          ) : (
            <div className="grid gap-3">
              {data?.latestResults?.slice(0, 3).map((m) => (
                <MatchCard key={m._id} match={m} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Teams & Squads */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-slate-900">
            Teams &amp; Squads
          </h2>
          <Link to="/teams" className="text-xs font-semibold text-emerald-700 hover:underline">
            All Teams →
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data?.teams?.map((team) => (
            <div
              key={team._id}
              className="rounded-xl bg-white border border-slate-200 p-4"
              style={{ borderTopWidth: '3px', borderTopColor: team.primaryColor || '#0F172A' }}
            >
              <Link to={`/teams/${team.slug}`} className="flex items-center gap-3 mb-3 group">
                <TeamBadge team={team} size="md" />
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold uppercase text-slate-900 group-hover:text-emerald-700 truncate">
                    {team.name}
                  </h3>
                  <p className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Users className="w-3 h-3" /> {team.players?.length ?? 0} Players
                  </p>
                </div>
              </Link>

              <ul className="space-y-1 border-t border-slate-100 pt-2.5">
                {team.players?.map((p, idx) => (
                  <li key={p._id} className="flex items-center justify-between text-xs">
                    <Link
                      to={`/players/${p.slug}`}
                      className="text-slate-700 hover:text-emerald-700 truncate flex items-center gap-1.5"
                    >
                      <span className="font-mono text-[10px] text-slate-400 w-3.5">{idx + 1}.</span>
                      <span className="truncate">{p.fullName}</span>
                    </Link>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                      {p.position === 'GK' ? 'GK' : p.isCaptain ? 'C' : `#${p.jerseyNumber}`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
