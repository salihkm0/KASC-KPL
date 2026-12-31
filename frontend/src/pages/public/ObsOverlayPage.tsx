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
    // Ensure transparent body for OBS Browser Source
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

  return (
    <div className="min-h-screen w-full bg-transparent p-6 sm:p-8 select-none">
      <GoalCelebrationListener />

      {/* Top-Left Broadcast Scorebug */}
      <div className="inline-flex items-stretch rounded-2xl overflow-hidden shadow-2xl border border-white/25 bg-slate-950/90 text-white origin-top-left sm:scale-110">
        {/* KPL Brand Pill */}
        <div className="bg-emerald-600 px-3.5 py-2.5 flex items-center gap-2">
          <img src="/kasc-logo.jpg" alt="KPL" className="w-7 h-7 rounded-full object-cover" />
          <span className="font-display text-base font-extrabold uppercase tracking-wider">KPL</span>
        </div>

        {/* Home Team */}
        <div className="flex items-center gap-2.5 px-4 py-2.5">
          <TeamBadge team={match.homeTeam} size="sm" />
          <span className="font-display text-xl font-extrabold uppercase tracking-wide">
            {match.homeTeam?.shortName || 'HOM'}
          </span>
        </div>

        {/* Score */}
        <div className="bg-white text-slate-950 px-4 py-2.5 flex items-center font-mono text-2xl font-extrabold tabular-nums">
          {match.homeScore} - {match.awayScore}
        </div>

        {/* Away Team */}
        <div className="flex items-center gap-2.5 px-4 py-2.5">
          <span className="font-display text-xl font-extrabold uppercase tracking-wide">
            {match.awayTeam?.shortName || 'AWY'}
          </span>
          <TeamBadge team={match.awayTeam} size="sm" />
        </div>

        {/* Live Clock */}
        <div className="bg-slate-800 px-4 py-2.5 flex items-center gap-2 text-sm font-mono font-bold text-amber-400">
          {match.timerRunning && <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />}
          <LiveMatchClock match={match} />
        </div>
      </div>
    </div>
  );
};
