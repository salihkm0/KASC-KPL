import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiFetch } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { Match } from '../../types';
import { TeamBadge } from '../../components/common/TeamBadge';
import { LiveMatchClock } from '../../components/common/LiveMatchClock';
import { GoalCelebrationListener } from '../../components/match/GoalCelebrationModal';

export const ObsOverlayPage: React.FC = () => {
  const { id } = useParams();
  const [match, setMatch] = useState<Match | null>(null);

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
    <div className="min-h-screen w-full bg-transparent p-7 select-none flex flex-col justify-between">
      <GoalCelebrationListener />

      {/* Top Broadcast Row: Left Scorebug + Right Channel Bug */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5 drop-shadow-[0_12px_28px_rgba(0,0,0,0.55)]">
          {/* Main Broadcast Scorebug */}
          <div className="inline-flex items-stretch rounded-xl overflow-hidden border border-white/15 bg-[#0B0F17]/95 text-white">
            {/* League Crest */}
            <div className="bg-gradient-to-b from-amber-400 to-amber-500 px-3 flex items-center gap-2 text-slate-950">
              <img
                src="/kasc-logo.jpg"
                alt="KPL"
                className="w-7 h-7 rounded-full object-cover border border-slate-900/20"
              />
              <span className="font-display text-base font-extrabold uppercase tracking-wider">
                KPL
              </span>
            </div>

            {/* Home Team Color Strip + Name */}
            <div className="w-1.5" style={{ backgroundColor: homeColor }} />
            <div className="flex items-center gap-2.5 px-3.5 py-2 bg-[#111827]/95">
              <TeamBadge team={match.homeTeam} size="sm" />
              <span className="font-display text-xl font-extrabold uppercase tracking-wide">
                {match.homeTeam?.shortName || 'HOM'}
              </span>
            </div>

            {/* Score Block */}
            <div className="bg-white text-slate-950 px-4 py-2 flex items-center gap-2 font-mono text-2xl font-extrabold tabular-nums">
              <span>{match.homeScore}</span>
              <span className="text-slate-400 text-lg">-</span>
              <span>{match.awayScore}</span>
            </div>

            {/* Away Team Name + Color Strip */}
            <div className="flex items-center gap-2.5 px-3.5 py-2 bg-[#111827]/95">
              <span className="font-display text-xl font-extrabold uppercase tracking-wide">
                {match.awayTeam?.shortName || 'AWY'}
              </span>
              <TeamBadge team={match.awayTeam} size="sm" />
            </div>
            <div className="w-1.5" style={{ backgroundColor: awayColor }} />

            {/* Live Half & Clock */}
            <div className="bg-[#070A10] px-3.5 py-2 flex items-center gap-2.5 border-l border-white/10">
              {match.timerRunning && (
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shadow-[0_0_8px_#f43f5e]" />
              )}
              <span className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-[11px] font-bold text-slate-200">
                {halfLabel}
              </span>
              <span className="font-mono text-base font-extrabold text-amber-400 tabular-nums">
                <LiveMatchClock match={match} />
              </span>
            </div>
          </div>

          {/* Subtle Broadcast Sub-Bar */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#0B0F17]/80 border border-white/10 text-[11px] font-semibold uppercase tracking-widest text-slate-300">
            <span className="text-amber-400 font-bold">{match.round}</span>
            <span className="text-slate-500">•</span>
            <span>{match.venue}</span>
          </div>
        </div>

        {/* Top-Right Broadcast Channel Watermark */}
        <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#0B0F17]/85 border border-white/15 text-white drop-shadow-lg">
          <img src="/kasc-logo.jpg" alt="KASC" className="w-7 h-7 rounded-full object-cover" />
          <div className="leading-tight">
            <p className="font-display text-sm font-extrabold uppercase tracking-wider text-amber-400">
              KASC KALARANDI
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-300">
              KPL Season 04 • Live
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
