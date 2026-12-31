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
    <div className="min-h-screen w-full bg-transparent p-7 select-none">
      <GoalCelebrationListener broadcastMode />

      <div className="flex items-start justify-between gap-6">
        {/* Top-Left Minimal Broadcast Scorebug */}
        <div className="inline-flex items-stretch h-12 rounded-lg overflow-hidden bg-white/95 text-slate-900 shadow-[0_8px_24px_rgba(0,0,0,0.35)] border border-slate-200/80">
          {/* League Tag */}
          <div className="bg-slate-950 text-white px-3.5 flex items-center gap-2">
            <img
              src="/kasc-logo.jpg"
              alt="KPL"
              className="w-6 h-6 rounded-full object-cover"
            />
            <span className="font-display text-sm font-bold uppercase tracking-widest">
              KPL
            </span>
          </div>

          {/* Home Team */}
          <div className="w-1.5" style={{ backgroundColor: homeColor }} />
          <div className="flex items-center gap-2.5 px-3.5">
            <TeamBadge team={match.homeTeam} size="sm" />
            <span className="font-display text-xl font-bold uppercase tracking-wide text-slate-900">
              {match.homeTeam?.shortName || 'HOM'}
            </span>
          </div>

          {/* Score */}
          <div className="bg-slate-950 text-white px-4 flex items-center gap-2 font-mono text-2xl font-bold tabular-nums">
            <span>{match.homeScore}</span>
            <span className="text-slate-500 text-lg">-</span>
            <span>{match.awayScore}</span>
          </div>

          {/* Away Team */}
          <div className="flex items-center gap-2.5 px-3.5">
            <span className="font-display text-xl font-bold uppercase tracking-wide text-slate-900">
              {match.awayTeam?.shortName || 'AWY'}
            </span>
            <TeamBadge team={match.awayTeam} size="sm" />
          </div>
          <div className="w-1.5" style={{ backgroundColor: awayColor }} />

          {/* Match Clock */}
          <div className="bg-slate-100 text-slate-900 px-3.5 flex items-center gap-2 font-mono border-l border-slate-200">
            {match.timerRunning && (
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            )}
            <span className="text-xs font-bold uppercase text-slate-500">
              {halfLabel}
            </span>
            <span className="text-base font-bold tabular-nums text-slate-900">
              {match.status === 'Full Time'
                ? 'FT'
                : match.status === 'Half Time'
                ? 'HT'
                : liveTime.formattedClock}
            </span>
          </div>
        </div>

        {/* Top-Right Minimal Broadcast Bug */}
        <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-slate-950/80 text-white shadow-[0_6px_18px_rgba(0,0,0,0.3)] border border-white/10">
          <img
            src="/kasc-logo.jpg"
            alt="KASC"
            className="w-6 h-6 rounded-full object-cover"
          />
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
            <span className="text-white">KASC Kalarandi</span>
            <span className="text-white/40">•</span>
            <span className="text-emerald-400">Live</span>
          </div>
        </div>
      </div>
    </div>
  );
};
