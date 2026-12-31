import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Radio,
  MapPin,
  Calendar,
  Clock,
  ArrowRightLeft,
  Award,
  Users,
  Info,
  ArrowLeft,
  Video,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { getEmbedStreamUrl } from '../../lib/stream';
import { Match, MatchEvent, Player } from '../../types';
import { TeamBadge } from '../../components/common/TeamBadge';
import { ShareButtons } from '../../components/common/ShareButtons';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { LiveMatchClock, useLiveMatchTime } from '../../components/common/LiveMatchClock';

export const LiveMatchPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [match, setMatch] = useState<Match | null>(null);
  const [events, setEvents] = useState<MatchEvent[]>([]);
  const [homeSquad, setHomeSquad] = useState<Player[]>([]);
  const [awaySquad, setAwaySquad] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);

  const liveTime = useLiveMatchTime(match);

  useEffect(() => {
    if (!id) return;
    apiFetch<{ match: Match; events: MatchEvent[]; homeSquad?: Player[]; awaySquad?: Player[] }>(
      `/public/matches/${id}`
    )
      .then((res) => {
        setMatch(res.match);
        setEvents(res.events || []);
        setHomeSquad(res.homeSquad || []);
        setAwaySquad(res.awaySquad || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    const socket = getSocket();
    socket.emit('join_match', id);

    const onUpdate = (payload: { match: Match; events: MatchEvent[] }) => {
      if (payload?.match?._id === id) {
        setMatch(payload.match);
        if (payload.events) setEvents(payload.events);
      }
    };

    socket.on('match_update', onUpdate);
    return () => {
      socket.emit('leave_match', id);
      socket.off('match_update', onUpdate);
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <LoadingSkeleton count={2} height="h-48" />
      </div>
    );
  }

  if (!match) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold uppercase text-slate-900">Match Not Found</h1>
        <Link to="/fixtures" className="text-emerald-700 text-sm mt-3 inline-block hover:underline">
          ← Back to Fixtures
        </Link>
      </div>
    );
  }

  const isLive = match.status === 'Live' || match.status === 'Half Time';
  const progressPct = Math.min(100, Math.round((liveTime.totalSeconds / (liveTime.duration * 60)) * 100));

  const homeGoals = events.filter(
    (e) =>
      ['goal', 'penalty_goal'].includes(e.type) &&
      String(e.team?._id || e.team) === String(match.homeTeam?._id)
  );
  const awayGoals = events.filter(
    (e) =>
      ['goal', 'penalty_goal'].includes(e.type) &&
      String(e.team?._id || e.team) === String(match.awayTeam?._id)
  );

  const getEventBadge = (ev: MatchEvent) => {
    switch (ev.type) {
      case 'goal':
        return <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold uppercase">GOAL</span>;
      case 'penalty_goal':
        return <span className="px-2 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-bold uppercase">PEN</span>;
      case 'own_goal':
        return <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold uppercase">OG</span>;
      case 'yellow_card':
        return <span className="inline-block w-2.5 h-3.5 rounded-xs bg-amber-400" title="Yellow Card" />;
      case 'red_card':
        return <span className="inline-block w-2.5 h-3.5 rounded-xs bg-rose-600" title="Red Card" />;
      case 'substitution':
        return <ArrowRightLeft className="w-3.5 h-3.5 text-sky-600" />;
      default:
        return null;
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-5">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-emerald-700"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      {/* Live Stream Video Player (Only visible when Admin enables showStream) */}
      {match.showStream && match.streamUrl && (() => {
        const embed = getEmbedStreamUrl(match.streamUrl);
        if (!embed) return null;
        return (
          <div className="rounded-2xl bg-slate-950 border border-slate-200 overflow-hidden shadow-sm">
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 text-white text-xs">
              <span className="inline-flex items-center gap-2 font-bold uppercase tracking-wider">
                <Video className="w-4 h-4 text-rose-500" />
                Live Match Stream
              </span>
              <span className="px-2 py-0.5 rounded-full bg-rose-600 text-[10px] font-bold uppercase">
                Live
              </span>
            </div>
            <div className="aspect-video w-full bg-black">
              {embed.type === 'video' ? (
                <video src={embed.src} controls autoPlay playsInline className="w-full h-full" />
              ) : (
                <iframe
                  src={embed.src}
                  title="KPL Live Stream"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              )}
            </div>
          </div>
        );
      })()}

      {/* Scoreboard Card */}
      <div
        className={`rounded-2xl bg-white border p-5 sm:p-8 space-y-6 ${
          isLive ? 'border-rose-300 ring-1 ring-rose-100' : 'border-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-semibold uppercase tracking-wider text-slate-500">
            {match.stage || 'League'} • {match.round} • Match #{match.matchNumber}
          </span>
          <div className="flex items-center gap-2.5">
            {isLive ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 font-bold uppercase">
                <Radio className="w-3 h-3 animate-pulse" />
                {match.half && match.half !== 'Not Started' ? `${match.half} • ` : ''}
                <LiveMatchClock match={match} />
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold uppercase">
                {match.status === 'Upcoming' ? 'Scheduled' : match.status === 'Full Time' ? 'Completed' : match.status}
              </span>
            )}
            <ShareButtons
              title={`${match.homeTeam?.name || match.homePlaceholder} ${match.homeScore} - ${match.awayScore} ${match.awayTeam?.name || match.awayPlaceholder} | KPL`}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 items-start gap-3 text-center">
          <div className="flex flex-col items-center gap-2">
            <Link to={match.homeTeam ? `/teams/${match.homeTeam.slug}` : '#'} className="flex flex-col items-center gap-2 group">
              <TeamBadge team={match.homeTeam || { shortName: 'TBD', primaryColor: '#E2E8F0' }} size="lg" />
              <h2 className="font-display text-lg sm:text-2xl font-extrabold uppercase text-slate-900 group-hover:text-emerald-700 transition">
                {match.homeTeam?.name || match.homePlaceholder || 'TBD'}
              </h2>
            </Link>
            {homeGoals.length > 0 && (
              <div className="text-[11px] text-slate-500 space-y-0.5">
                {homeGoals.map((g) => (
                  <p key={g._id}>
                    ⚽ {g.player?.fullName} {g.minute}&apos;
                  </p>
                ))}
              </div>
            )}
          </div>

          <div className="py-3 px-2 rounded-xl bg-slate-50 border border-slate-200 self-center">
            <div className="font-mono text-3xl sm:text-5xl font-extrabold text-slate-900 tabular-nums">
              {match.status === 'Upcoming' ? 'VS' : `${match.homeScore} - ${match.awayScore}`}
            </div>
            {match.decidedByPenalties && (
              <p className="font-mono text-[11px] text-emerald-700 font-semibold mt-1">
                Pens: {match.homePenalties} - {match.awayPenalties}
              </p>
            )}
          </div>

          <div className="flex flex-col items-center gap-2">
            <Link to={match.awayTeam ? `/teams/${match.awayTeam.slug}` : '#'} className="flex flex-col items-center gap-2 group">
              <TeamBadge team={match.awayTeam || { shortName: 'TBD', primaryColor: '#E2E8F0' }} size="lg" />
              <h2 className="font-display text-lg sm:text-2xl font-extrabold uppercase text-slate-900 group-hover:text-emerald-700 transition">
                {match.awayTeam?.name || match.awayPlaceholder || 'TBD'}
              </h2>
            </Link>
            {awayGoals.length > 0 && (
              <div className="text-[11px] text-slate-500 space-y-0.5">
                {awayGoals.map((g) => (
                  <p key={g._id}>
                    ⚽ {g.player?.fullName} {g.minute}&apos;
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Live Match Progress Bar */}
        {match.status !== 'Upcoming' && (
          <div className="space-y-1">
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden relative">
              <div
                className="h-full bg-emerald-600 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
              <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-slate-300" />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span>0&apos;</span>
              <span>HT ({liveTime.halfDuration}&apos;)</span>
              <span>FT ({liveTime.duration}&apos;)</span>
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 flex flex-wrap justify-center gap-5 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            {new Date(match.matchDate).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {match.kickOffTime} ({liveTime.duration} min)
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {match.venue}
          </span>
        </div>
      </div>

      {/* Match Events & Match Info */}
      <div className="grid md:grid-cols-12 gap-6">
        <div className="md:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
          <h3 className="font-display text-xl font-bold uppercase text-slate-900 mb-4">
            Match Events ({events.length})
          </h3>
          {events.length === 0 ? (
            <p className="text-sm text-slate-500">No match events recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {events.map((ev) => {
                const isHome = String(ev.team?._id || ev.team) === String(match.homeTeam?._id);
                return (
                  <div
                    key={ev._id}
                    className={`flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 ${
                      isHome ? 'flex-row' : 'flex-row-reverse text-right'
                    }`}
                  >
                    <span className="font-mono text-xs font-bold text-emerald-700 w-9 shrink-0">
                      {ev.minute}&apos;{ev.addedTime ? `+${ev.addedTime}` : ''}
                    </span>
                    <div className="shrink-0">{getEventBadge(ev)}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {ev.player?.fullName}
                        {ev.type === 'substitution' && ev.playerOut && (
                          <span className="text-xs text-slate-500 font-normal"> (for {ev.playerOut.fullName})</span>
                        )}
                      </p>
                      {ev.assistPlayer && (
                        <p className="text-xs text-slate-500">Assist: {ev.assistPlayer.fullName}</p>
                      )}
                      {ev.notes && <p className="text-xs text-slate-400">{ev.notes}</p>}
                    </div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase shrink-0">
                      {ev.team?.shortName}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="md:col-span-5 space-y-5">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <h3 className="font-display text-xl font-bold uppercase text-slate-900 flex items-center gap-2">
              <Info className="w-4 h-4 text-emerald-600" />
              Match Details
            </h3>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Stage</dt>
                <dd className="font-semibold text-slate-900">{match.stage || 'League'}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Round</dt>
                <dd className="font-semibold text-slate-900">{match.round}</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Duration</dt>
                <dd className="font-semibold text-slate-900">{liveTime.duration} Minutes ({liveTime.halfDuration}m / half)</dd>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">Venue</dt>
                <dd className="font-semibold text-slate-900">{match.venue}</dd>
              </div>
              {match.homeTeam?.coach && (
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">{match.homeTeam.shortName} Coach</dt>
                  <dd className="font-semibold text-slate-900">{match.homeTeam.coach}</dd>
                </div>
              )}
              {match.awayTeam?.coach && (
                <div className="flex justify-between py-1.5">
                  <dt className="text-slate-500">{match.awayTeam.shortName} Coach</dt>
                  <dd className="font-semibold text-slate-900">{match.awayTeam.coach}</dd>
                </div>
              )}
            </dl>
          </div>

          {(match.manOfTheMatch || match.matchReport) && (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
              <h3 className="font-display text-xl font-bold uppercase text-slate-900">Match Report</h3>
              {match.manOfTheMatch && (
                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <Award className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="text-xs font-bold text-emerald-900">
                    Man of the Match: {match.manOfTheMatch.fullName}
                  </span>
                </div>
              )}
              {match.matchReport && (
                <p className="text-xs text-slate-600 leading-relaxed">{match.matchReport}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Team Squads */}
      {(homeSquad.length > 0 || awaySquad.length > 0) && (
        <div className="grid md:grid-cols-2 gap-6">
          {[
            { team: match.homeTeam, squad: homeSquad },
            { team: match.awayTeam, squad: awaySquad },
          ].map(({ team, squad }, idx) => (
            <div key={team?._id || idx} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <TeamBadge team={team} size="sm" />
                  <h3 className="font-display text-xl font-bold uppercase text-slate-900">
                    {team?.name || 'TBD'} Squad
                  </h3>
                </div>
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> {squad.length}
                </span>
              </div>
              <ul className="divide-y divide-slate-100">
                {squad.map((p) => {
                  const pGoals = events.filter(
                    (e) =>
                      ['goal', 'penalty_goal'].includes(e.type) &&
                      String(e.player?._id || e.player) === String(p._id)
                  ).length;
                  const pYellow = events.filter(
                    (e) => e.type === 'yellow_card' && String(e.player?._id || e.player) === String(p._id)
                  ).length;
                  const pRed = events.filter(
                    (e) => e.type === 'red_card' && String(e.player?._id || e.player) === String(p._id)
                  ).length;

                  return (
                    <li key={p._id} className="py-2 flex items-center justify-between text-xs">
                      <Link to={`/players/${p.slug}`} className="flex items-center gap-2.5 text-slate-800 hover:text-emerald-700 font-medium">
                        <span className="font-mono font-bold text-slate-400 w-6">#{p.jerseyNumber}</span>
                        <span>{p.fullName}</span>
                        {p.isCaptain && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                            C
                          </span>
                        )}
                      </Link>
                      <div className="flex items-center gap-2">
                        {pGoals > 0 && <span className="text-emerald-700 font-bold">⚽ ×{pGoals}</span>}
                        {pYellow > 0 && <span className="inline-block w-2.5 h-3.5 rounded-xs bg-amber-400" />}
                        {pRed > 0 && <span className="inline-block w-2.5 h-3.5 rounded-xs bg-rose-600" />}
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px]">
                          {p.position}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
