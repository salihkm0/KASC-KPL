import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiFetch } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { Match } from '../../types';
import { TeamBadge } from '../../components/common/TeamBadge';
import { useLiveMatchTime } from '../../components/common/LiveMatchClock';
import { GoalCelebrationListener } from '../../components/match/GoalCelebrationModal';

export const ObsOverlayPage: React.FC = () => {
  const { id } = useParams();
  const [match, setMatch] = useState<Match | null>(null);
  const liveTime = useLiveMatchTime(match);

  useEffect(() => {
    document.body.style.background = 'transparent';
    document.documentElement.style.background = 'transparent';
    return () => {
      document.body.style.background = '';
      document.documentElement.style.background = '';
    };
  }, []);

  useEffect(() => {
    if (!id) return;
    apiFetch<{ match: Match }>(`/public/matches/${id}`)
      .then((res) => setMatch(res.match))
      .catch(() => {});

    const socket = getSocket();
    socket.emit('join_match', id);

    const onUpdate = (payload: { match: Match }) => {
      if (payload?.match?._id === id) {
        setMatch(payload.match);
      }
    };
    socket.on('match_update', onUpdate);
    return () => {
      socket.emit('leave_match', id);
      socket.off('match_update', onUpdate);
    };
  }, [id]);

  if (!match) return null;

  const homeColor = match.homeTeam?.primaryColor || '#10B981';
  const awayColor = match.awayTeam?.primaryColor || '#38BDF8';
  const halfLabel =
    match.status === 'Half Time'
      ? 'HT'
      : match.status === 'Full Time'
      ? 'FT'
      : match.half === '2nd Half'
      ? '2H'
      : match.half === '1st Half'
      ? '1H'
      : 'PRE';

  return (
    <div className="min-h-screen w-full bg-transparent p-8 select-none">
      <GoalCelebrationListener />

      {/* Top Broadcast Row */}
      <div className="flex items-start justify-between gap-6">
        {/* Top-Left Pro TV Scorebug (High Contrast & Readable on Mobile) */}
        <div className="inline-flex flex-col items-start gap-2 drop-shadow-[0_10px_25px_rgba(0,0,0,0.65)]">
          <div className="inline-flex items-stretch h-14 rounded-xl overflow-hidden border-2 border-white/20 bg-[#0F172A] text-white">
            {/* KPL Crest Block */}
            <div className="bg-emerald-600 px-4 flex items-center gap-2.5">
              <img
                src="/kasc-logo.jpg"
                alt="KPL"
                className="w-8 h-8 rounded-full object-cover border-2 border-white/40"
              />
              <span className="font-display text-xl font-extrabold uppercase tracking-wider text-white">
                KPL
              </span>
            </div>

            {/* Home Team */}
            <div className="w-2" style={{ backgroundColor: homeColor }} />
            <div className="flex items-center gap-3 px-4 bg-[#0F172A]">
              <TeamBadge team={match.homeTeam} size="sm" />
              <span className="font-display text-2xl font-extrabold uppercase tracking-wide text-white">
                {match.homeTeam?.shortName || 'HOM'}
              </span>
            </div>

            {/* Score Box */}
            <div className="bg-white text-slate-950 px-5 flex items-center gap-2.5 font-mono text-3xl font-extrabold tabular-nums">
              <span>{match.homeScore}</span>
              <span className="text-slate-400 text-2xl">-</span>
              <span>{match.awayScore}</span>
            </div>

            {/* Away Team */}
            <div className="flex items-center gap-3 px-4 bg-[#0F172A]">
              <span className="font-display text-2xl font-extrabold uppercase tracking-wide text-white">
                {match.awayTeam?.shortName || 'AWY'}
              </span>
              <TeamBadge team={match.awayTeam} size="sm" />
            </div>
            <div className="w-2" style={{ backgroundColor: awayColor }} />

            {/* High-Contrast Clock Block */}
            <div className="bg-amber-400 text-slate-950 px-4 flex items-center gap-2.5 font-mono">
              {match.timerRunning && (
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
              )}
              <span className="px-1.5 py-0.5 rounded bg-slate-950 text-white text-xs font-extrabold">
                {halfLabel}
              </span>
              <span className="text-xl font-extrabold tabular-nums">
                {match.status === 'Full Time'
                  ? 'FT'
                  : match.status === 'Half Time'
                  ? 'HT'
                  : liveTime.formattedClock}
              </span>
            </div>
          </div>
        </div>

        {/* Top-Right Channel Bug */}
        <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#0F172A]/95 border-2 border-white/20 text-white drop-shadow-[0_10px_25px_rgba(0,0,0,0.55)]">
          <img
            src="/kasc-logo.jpg"
            alt="KASC"
            className="w-9 h-9 rounded-full object-cover border border-white/30"
          />
          <div className="leading-tight">
            <p className="font-display text-lg font-extrabold uppercase tracking-wider text-amber-400">
              KASC KALARANDI
            </p>
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-200">
              Season 04 • Live
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
