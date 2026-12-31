import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Radio } from 'lucide-react';
import { Match } from '../../types';
import { TeamBadge } from '../common/TeamBadge';
import { LiveMatchClock } from '../common/LiveMatchClock';

export const MatchCard: React.FC<{ match: Match }> = ({ match }) => {
  const isLive = match.status === 'Live' || match.status === 'Half Time';
  const isFinished = match.status === 'Full Time';
  const showScore = isLive || (isFinished && match.isResultPublished);

  const formattedDate = new Date(match.matchDate).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });

  const homeName = match.homeTeam?.name || match.homePlaceholder || 'TBD';
  const awayName = match.awayTeam?.name || match.awayPlaceholder || 'TBD';

  return (
    <Link
      to={`/matches/${match._id}`}
      className={`group block rounded-xl bg-white border transition-all p-4 ${
        isLive
          ? 'border-rose-300 ring-1 ring-rose-200'
          : 'border-slate-200 hover:border-emerald-500/60 hover:shadow-sm'
      }`}
    >
      <div className="flex items-center justify-between text-[11px] mb-3">
        <span className="font-semibold uppercase tracking-wide text-slate-500">
          {match.round} • #{match.matchNumber}
        </span>

        {isLive ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 font-bold uppercase text-[10px]">
            <Radio className="w-3 h-3 animate-pulse" />
            <LiveMatchClock match={match} showClock={false} /> • {match.half && match.half !== 'Not Started' ? match.half : 'LIVE'}
          </span>
        ) : isFinished ? (
          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold uppercase text-[10px]">
            Completed
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold uppercase text-[10px]">
            {match.status === 'Upcoming' ? 'Scheduled' : match.status}
          </span>
        )}
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <TeamBadge team={match.homeTeam || { shortName: 'TBD', primaryColor: '#E2E8F0' }} size="sm" />
          <p className="font-display text-base sm:text-lg font-bold uppercase text-slate-900 truncate group-hover:text-emerald-700 transition">
            {homeName}
          </p>
        </div>

        <div className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-center min-w-[60px]">
          {showScore ? (
            <div>
              <span className="font-mono text-base sm:text-lg font-bold text-slate-900 tabular-nums">
                {match.homeScore}:{match.awayScore}
              </span>
              {match.decidedByPenalties && (
                <p className="font-mono text-[9px] text-emerald-700">
                  ({match.homePenalties}-{match.awayPenalties} P)
                </p>
              )}
            </div>
          ) : (
            <span className="font-display text-sm font-bold text-slate-500">VS</span>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 min-w-0 text-right">
          <p className="font-display text-base sm:text-lg font-bold uppercase text-slate-900 truncate group-hover:text-emerald-700 transition">
            {awayName}
          </p>
          <TeamBadge team={match.awayTeam || { shortName: 'TBD', primaryColor: '#E2E8F0' }} size="sm" />
        </div>
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3 h-3 text-slate-400" />
            {formattedDate}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3 text-slate-400" />
            {match.kickOffTime}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 truncate max-w-[140px] sm:max-w-[200px]">
          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
          {match.venue}
        </span>
      </div>
    </Link>
  );
};
