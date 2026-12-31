import React, { useEffect, useState } from 'react';
import { Match } from '../../types';

export function computeElapsedSeconds(match: Match | null | undefined): number {
  if (!match) return 0;
  let total = match.elapsedSeconds ?? (match.currentMinute || 0) * 60;
  if (match.timerRunning && match.status === 'Live' && match.timerStartedAt) {
    total += Math.max(0, Math.floor((Date.now() - new Date(match.timerStartedAt).getTime()) / 1000));
  }
  return total;
}

export function useLiveMatchTime(match: Match | null | undefined) {
  const [totalSeconds, setTotalSeconds] = useState(() => computeElapsedSeconds(match));

  useEffect(() => {
    setTotalSeconds(computeElapsedSeconds(match));
    if (!match?.timerRunning || match?.status !== 'Live') return;

    const id = setInterval(() => {
      setTotalSeconds(computeElapsedSeconds(match));
    }, 1000);
    return () => clearInterval(id);
  }, [
    match?._id,
    match?.status,
    match?.half,
    match?.timerRunning,
    match?.timerStartedAt,
    match?.elapsedSeconds,
    match?.currentMinute,
  ]);

  const duration = match?.matchDuration || 16;
  const halfDuration = Math.floor(duration / 2);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const formattedClock = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const liveMinute = match?.status === 'Live' ? Math.max(1, mins + (secs > 0 ? 1 : 0)) : mins;

  let displayMinute = `${liveMinute}'`;
  if (match?.status === 'Half Time') displayMinute = 'HT';
  else if (match?.status === 'Full Time') displayMinute = 'FT';
  else if (match?.half === '1st Half' && liveMinute > halfDuration) {
    displayMinute = `${halfDuration}+${liveMinute - halfDuration}'`;
  } else if (match?.half === '2nd Half' && liveMinute > duration) {
    displayMinute = `${duration}+${liveMinute - duration}'`;
  }

  return {
    totalSeconds,
    mins,
    secs,
    liveMinute,
    formattedClock,
    displayMinute,
    duration,
    halfDuration,
    isHalfTimeReached: match?.half === '1st Half' && totalSeconds >= halfDuration * 60,
    isFullTimeReached: match?.half === '2nd Half' && totalSeconds >= duration * 60,
  };
}

export const LiveMatchClock: React.FC<{ match: Match; showClock?: boolean }> = ({
  match,
  showClock = true,
}) => {
  const { formattedClock, displayMinute } = useLiveMatchTime(match);

  if (match.status === 'Half Time') {
    return <span className="font-mono font-bold">HT ({formattedClock})</span>;
  }
  if (match.status === 'Full Time') {
    return <span className="font-mono font-bold">FT</span>;
  }
  return (
    <span className="font-mono font-bold tabular-nums">
      {displayMinute}
      {showClock ? ` (${formattedClock})` : ''}
    </span>
  );
};
