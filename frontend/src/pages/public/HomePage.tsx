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
  ChevronDown,
  ChevronUp,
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
  const [matchTab, setMatchTab] = useState<'upcoming' | 'results'>('upcoming');
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);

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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        <LoadingSkeleton count={1} height="h-48" />
        <LoadingSkeleton count={2} height="h-36" />
      </div>
    );
  }

  const settings = data?.settings;
  const tournament = data?.tournament;
  const champion = tournament?.champion;
  const hasMatchesStarted = data?.standings?.some((s) => s.played > 0);

  return (
    <div className="space-y-8 pb-8">
      {/* Clean Mobile-First Hero */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-12">
          <div className="grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold uppercase tracking-wider">
                <Trophy className="w-3 h-3" />
                KASC Kalarandi • {settings?.season || 'Season 04'}
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-slate-900 leading-[0.95]">
                {settings?.tournamentName || 'Kalarandi Premier League'}
              </h1>

              <p className="text-slate-600 text-xs sm:text-sm max-w-xl">
                Jan 5 • 6 PM – 11 PM • {settings?.defaultVenue || 'FIFO Turf, Veettukad'}
              </p>

              <div className="grid grid-cols-3 gap-2 max-w-sm pt-1">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[10px] uppercase font-semibold text-slate-500">League</p>
                  <p className="font-mono text-sm sm:text-base font-bold text-slate-900">
                    {tournament?.completedLeagueCount ?? 0}/{tournament?.leagueMatchesCount ?? 18}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[10px] uppercase font-semibold text-slate-500">Semi-Finals</p>
                  <p className="font-display text-sm font-bold uppercase text-slate-900">
                    {tournament?.leagueCompleted ? 'Qualified' : 'Top 4'}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[10px] uppercase font-semibold text-slate-500">Final</p>
                  <p className="font-display text-sm font-bold uppercase text-emerald-700">
                    {champion ? champion.shortName : 'Champion'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  to="/fixtures"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider transition"
                >
                  Fixtures <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/standings"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs uppercase tracking-wider border border-slate-300 transition"
                >
                  Points Table
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              {data?.liveMatches && data.liveMatches.length > 0 ? (
                <div className="rounded-2xl bg-white border border-rose-200 p-4 sm:p-5 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[11px] font-bold uppercase">
                      <Radio className="w-3 h-3 animate-pulse" />
                      {data.liveMatches[0].half && data.liveMatches[0].half !== 'Not Started'
                        ? data.liveMatches[0].half
                        : 'Live Match'}
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {data.liveMatches[0].currentMinute}&apos;
                    </span>
                  </div>
                  <div className="grid grid-cols-3 items-center gap-2 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <TeamBadge team={data.liveMatches[0].homeTeam} size="md" />
                      <p className="font-display text-sm sm:text-base font-bold uppercase text-slate-900 truncate max-w-full">
                        {data.liveMatches[0].homeTeam?.name}
                      </p>
                    </div>
                    <div className="py-2 px-2 rounded-xl bg-slate-100 font-mono text-xl sm:text-2xl font-extrabold text-slate-900">
                      {data.liveMatches[0].homeScore} - {data.liveMatches[0].awayScore}
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <TeamBadge team={data.liveMatches[0].awayTeam} size="md" />
                      <p className="font-display text-sm sm:text-base font-bold uppercase text-slate-900 truncate max-w-full">
                        {data.liveMatches[0].awayTeam?.name}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={`/matches/${data.liveMatches[0]._id}`}
                    className="mt-3.5 w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold uppercase tracking-wider transition"
                  >
                    Match Centre <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Next Match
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
                    <p className="text-slate-500 text-xs">All scheduled matches completed.</p>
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
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-6 text-center space-y-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold uppercase tracking-wider">
              <Crown className="w-3.5 h-3.5" />
              KPL {settings?.season || 'Season 04'} Champion
            </span>
            <div className="flex flex-col items-center gap-2">
              <TeamBadge team={champion} size="lg" />
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-slate-900">
                {champion.name}
              </h2>
            </div>
          </div>
        </section>
      )}

      {/* Points Table (Zero Horizontal Scroll on Mobile) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold uppercase text-slate-900">
              Points Table
            </h2>
            <Link to="/standings" className="text-xs font-semibold text-emerald-700 hover:underline">
              Full Table →
            </Link>
          </div>

          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-2">#</th>
                <th className="py-2">Team</th>
                <th className="py-2 text-center">MP</th>
                <th className="hidden sm:table-cell py-2 text-center">W</th>
                <th className="hidden sm:table-cell py-2 text-center">D</th>
                <th className="hidden sm:table-cell py-2 text-center">L</th>
                <th className="py-2 text-center">GD</th>
                <th className="py-2 text-right text-slate-900">PTS</th>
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
                  <td className="py-2.5 pr-2 font-mono text-xs font-semibold text-slate-500">{row.position}</td>
                  <td className="py-2.5">
                    <Link to={`/teams/${row.team.slug}`} className="flex items-center gap-2 font-semibold text-slate-900 hover:text-emerald-700">
                      <TeamBadge team={row.team} size="xs" />
                      <span className="truncate max-w-[130px] sm:max-w-none text-xs sm:text-sm">{row.team.name}</span>
                    </Link>
                  </td>
                  <td className="py-2.5 text-center font-mono text-xs sm:text-sm tabular-nums text-slate-600">{row.played}</td>
                  <td className="hidden sm:table-cell py-2.5 text-center font-mono tabular-nums text-emerald-700">{row.won}</td>
                  <td className="hidden sm:table-cell py-2.5 text-center font-mono tabular-nums text-slate-600">{row.drawn}</td>
                  <td className="hidden sm:table-cell py-2.5 text-center font-mono tabular-nums text-rose-600">{row.lost}</td>
                  <td className="py-2.5 text-center font-mono text-xs sm:text-sm tabular-nums text-slate-600">
                    {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                  </td>
                  <td className="py-2.5 text-right font-mono font-bold text-slate-900 tabular-nums">{row.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Matches Section: Tabbed on Mobile, 2-Column on Desktop */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5 sm:hidden">
            <button
              onClick={() => setMatchTab('upcoming')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase ${
                matchTab === 'upcoming' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              Upcoming
            </button>
            <button
              onClick={() => setMatchTab('results')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase ${
                matchTab === 'results' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              Results
            </button>
          </div>
          <Link
            to={matchTab === 'upcoming' ? '/fixtures' : '/results'}
            className="sm:hidden text-xs font-semibold text-emerald-700"
          >
            View All →
          </Link>
        </div>

        {/* Mobile Tabbed View */}
        <div className="sm:hidden space-y-3">
          {matchTab === 'upcoming' ? (
            data?.upcomingMatches?.slice(0, 2).map((m) => <MatchCard key={m._id} match={m} />)
          ) : data?.latestResults?.length === 0 ? (
            <div className="rounded-xl bg-white border border-slate-200 p-6 text-center text-xs text-slate-500">
              No completed matches yet.
            </div>
          ) : (
            data?.latestResults?.slice(0, 2).map((m) => <MatchCard key={m._id} match={m} />)
          )}
        </div>

        {/* Desktop 2-Column View */}
        <div className="hidden sm:grid md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-extrabold uppercase text-slate-900">Upcoming</h2>
              <Link to="/fixtures" className="text-xs font-semibold text-emerald-700 hover:underline">
                All Fixtures →
              </Link>
            </div>
            <div className="grid gap-3">
              {data?.upcomingMatches?.slice(0, 2).map((m) => (
                <MatchCard key={m._id} match={m} />
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-extrabold uppercase text-slate-900">Results</h2>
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
                {data?.latestResults?.slice(0, 2).map((m) => (
                  <MatchCard key={m._id} match={m} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Knockout Bracket */}
      {tournament && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold uppercase text-slate-900">
              Semi-Finals &amp; Final
            </h2>
            {!tournament.leagueCompleted ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-medium">
                <Lock className="w-3 h-3" />
                {tournament.completedLeagueCount}/{tournament.leagueMatchesCount} League
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
                <CheckCircle2 className="w-3 h-3" />
                Top 4 Qualified
              </span>
            )}
          </div>

          <div className="grid md:grid-cols-3 gap-3">
            {tournament.semiFinals.map((sf) => (
              <MatchCard key={sf._id} match={sf} />
            ))}
            {tournament.finalMatch && <MatchCard match={tournament.finalMatch} />}
          </div>
        </section>
      )}

      {/* Teams (Compact Cards with Expandable Squad on Mobile) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold uppercase text-slate-900">
            Teams
          </h2>
          <Link to="/teams" className="text-xs font-semibold text-emerald-700 hover:underline">
            All Teams →
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {data?.teams?.map((team) => {
            const isExpanded = expandedTeamId === team._id;
            return (
              <div
                key={team._id}
                className="rounded-xl bg-white border border-slate-200 p-4"
                style={{ borderTopWidth: '3px', borderTopColor: team.primaryColor || '#0F172A' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <Link to={`/teams/${team.slug}`} className="flex items-center gap-3 min-w-0 group">
                    <TeamBadge team={team} size="sm" />
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold uppercase text-slate-900 group-hover:text-emerald-700 truncate">
                        {team.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Users className="w-3 h-3" /> {team.players?.length ?? 0} Players
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setExpandedTeamId(isExpanded ? null : team._id)}
                    className="sm:hidden p-1.5 rounded-lg bg-slate-100 text-slate-600"
                    aria-label="Toggle Squad"
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>

                <ul className={`${isExpanded ? 'block' : 'hidden'} sm:block space-y-1 border-t border-slate-100 mt-3 pt-2.5`}>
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
            );
          })}
        </div>
      </section>
    </div>
  );
};
