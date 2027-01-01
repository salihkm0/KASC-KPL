import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Play,
  Pause,
  Flag,
  CheckCircle2,
  Plus,
  Minus,
  Trash2,
  Radio,
  RotateCcw,
  Clock,
  Video,
  Copy,
  Check,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiFetch } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { Match, MatchEvent, Player } from '../../types';
import { TeamBadge } from '../../components/common/TeamBadge';
import { useLiveMatchTime } from '../../components/common/LiveMatchClock';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export const AdminLiveControlPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedId, setSelectedId] = useState<string>(searchParams.get('match') || '');
  const [match, setMatch] = useState<Match | null>(null);
  const [events, setEvents] = useState<MatchEvent[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [minuteInput, setMinuteInput] = useState('0');
  const [durationInput, setDurationInput] = useState('16');
  const [streamUrlInput, setStreamUrlInput] = useState('');
  const [copiedOverlay, setCopiedOverlay] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [manualMinute, setManualMinute] = useState(false);

  const [eventForm, setEventForm] = useState({
    team: '',
    type: 'goal',
    minute: '1',
    player: '',
    assistPlayer: '',
    playerOut: '',
    notes: '',
  });

  const liveTime = useLiveMatchTime(match);

  useEffect(() => {
    apiFetch<Match[]>('/admin/matches').then((list) => {
      setMatches(list);
      if (!selectedId && list.length > 0) {
        const live = list.find((m) => m.status === 'Live' || m.status === 'Half Time') || list[0];
        setSelectedId(live._id);
      }
    });
    apiFetch<Player[]>('/admin/players').then(setPlayers).catch(() => {});
  }, []);

  const loadSelectedMatch = (id: string) => {
    if (!id) return;
    apiFetch<{ match: Match; events: MatchEvent[] }>(`/public/matches/${id}`).then((res) => {
      setMatch(res.match);
      setEvents(res.events || []);
      setMinuteInput(String(res.match.currentMinute || 0));
      setDurationInput(String(res.match.matchDuration || 16));
      setStreamUrlInput(res.match.streamUrl || '');
      setEventForm((prev) => ({
        ...prev,
        team: res.match.homeTeam?._id || '',
        minute: String(Math.max(1, res.match.currentMinute || 1)),
      }));
    });
  };

  useEffect(() => {
    if (!selectedId) return;
    setManualMinute(false);
    loadSelectedMatch(selectedId);

    const socket = getSocket();
    socket.emit('join_match', selectedId);
    const onMatchUpdate = (payload: { match: Match; events?: MatchEvent[] }) => {
      if (payload?.match?._id === selectedId) {
        syncMatchState(payload.match, payload.events);
      }
    };
    socket.on('match_update', onMatchUpdate);
    return () => {
      socket.emit('leave_match', selectedId);
      socket.off('match_update', onMatchUpdate);
    };
  }, [selectedId]);

  // Keep event minute synced automatically with live match time unless manually overridden
  useEffect(() => {
    if (!manualMinute && match) {
      setEventForm((prev) => ({ ...prev, minute: String(Math.max(1, liveTime.liveMinute)) }));
    }
  }, [liveTime.liveMinute, match?._id, match?.elapsedSeconds, match?.currentMinute, manualMinute]);

  const syncMatchState = (updated: Match, updatedEvents?: MatchEvent[]) => {
    setMatch(updated);
    if (updatedEvents) setEvents(updatedEvents);
    setMatches((prev) => prev.map((m) => (m._id === updated._id ? updated : m)));
    setDurationInput(String(updated.matchDuration || 16));
    if (updated.streamUrl !== undefined) setStreamUrlInput(updated.streamUrl);
  };

  const sendLiveAction = async (action: string, extra: Record<string, any> = {}) => {
    if (!match || actionBusy) return;
    setActionBusy(true);

    // Instant optimistic update for pause/resume/half_time/full_time/publish
    if (action === 'pause') {
      setMatch((prev) =>
        prev
          ? {
              ...prev,
              timerRunning: false,
              timerStartedAt: null,
              elapsedSeconds: liveTime.totalSeconds,
              currentMinute: Math.floor(liveTime.totalSeconds / 60),
            }
          : prev
      );
    } else if (action === 'resume' || action === 'start' || action === 'start_second_half') {
      const halfDur = Math.floor((match.matchDuration || 16) / 2);
      const nextHalf =
        action === 'start_second_half'
          ? '2nd Half'
          : action === 'start'
          ? match.half === 'Not Started' || match.half === 'Full Time'
            ? '1st Half'
            : match.half
          : match.half === 'Half Time'
          ? '2nd Half'
          : match.half === 'Not Started'
          ? '1st Half'
          : match.half;
      const nextElapsed =
        action === 'start_second_half'
          ? halfDur * 60
          : action === 'start' && (match.half === 'Not Started' || match.half === 'Full Time')
          ? 0
          : liveTime.totalSeconds;
      setMatch((prev) =>
        prev
          ? {
              ...prev,
              status: 'Live',
              half: nextHalf,
              elapsedSeconds: nextElapsed,
              currentMinute: Math.floor(nextElapsed / 60),
              timerRunning: true,
              timerStartedAt: new Date().toISOString(),
            }
          : prev
      );
    } else if (action === 'full_time' || action === 'publish_result') {
      setMatch((prev) =>
        prev
          ? {
              ...prev,
              status: 'Full Time',
              half: 'Full Time',
              timerRunning: false,
              timerStartedAt: null,
              isResultPublished: action === 'publish_result' ? true : prev.isResultPublished,
            }
          : prev
      );
    } else if (action === 'half_time') {
      setMatch((prev) =>
        prev
          ? {
              ...prev,
              status: 'Half Time',
              half: 'Half Time',
              timerRunning: false,
              timerStartedAt: null,
            }
          : prev
      );
    }

    try {
      const res = await apiFetch<{ match: Match; events: MatchEvent[] }>(
        `/admin/matches/${match._id}/live-action`,
        {
          method: 'POST',
          body: JSON.stringify({ action, ...extra }),
        }
      );
      syncMatchState(res.match, res.events || []);
      toast.success(`Updated: ${action.replace(/_/g, ' ')}`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to update match');
      loadSelectedMatch(match._id);
    } finally {
      setActionBusy(false);
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!match) return;
    const res = await apiFetch<{ match: Match; events: MatchEvent[] }>(
      `/admin/matches/${match._id}/events`,
      {
        method: 'POST',
        body: JSON.stringify({
          ...eventForm,
          minute: Number(eventForm.minute),
          assistPlayer: eventForm.assistPlayer || null,
          playerOut: eventForm.playerOut || null,
        }),
      }
    );
    syncMatchState(res.match, res.events || []);
    setManualMinute(false);
    toast.success('Match event recorded & broadcast live!');
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!match) return;
    const res = await apiFetch<{ match: Match; events: MatchEvent[] }>(
      `/admin/matches/${match._id}/events/${eventId}`,
      { method: 'DELETE' }
    );
    syncMatchState(res.match, res.events || []);
  };

  const teamPlayers = players.filter((p) => String(p.team?._id || p.team) === String(eventForm.team));
  const progressPct = Math.min(100, Math.round((liveTime.totalSeconds / (liveTime.duration * 60)) * 100));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-rose-600 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 animate-pulse" /> Real-Time Matchday Console
          </p>
          <h1 className="font-display text-3xl font-extrabold uppercase text-slate-900">Live Match Control</h1>
        </div>
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 min-w-[260px]"
        >
          {matches.map((m) => (
            <option key={m._id} value={m._id}>
              #{m.matchNumber}: {m.homeTeam?.shortName || 'TBD'} vs {m.awayTeam?.shortName || 'TBD'} ({m.status})
            </option>
          ))}
        </select>
      </div>

      {match && (
        <>
          {/* Half-Time / Full-Time Reached Prompt */}
          {liveTime.isHalfTimeReached && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold text-amber-900">
                1st Half ({liveTime.halfDuration}&apos;) completed! Ready to call Half Time?
              </span>
              <button
                onClick={() => sendLiveAction('half_time')}
                className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold uppercase"
              >
                Call Half Time ({liveTime.halfDuration}&apos;)
              </button>
            </div>
          )}

          {liveTime.isFullTimeReached && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold text-emerald-900">
                Full match duration ({liveTime.duration}&apos;) reached!
              </span>
              <button
                onClick={() => sendLiveAction('publish_result')}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase"
              >
                End &amp; Publish Result
              </button>
            </div>
          )}

          <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-5">
            {/* Live Scoreboard */}
            <div className="grid grid-cols-3 items-center text-center gap-3">
              <div className="flex flex-col items-center gap-2">
                <TeamBadge team={match.homeTeam} size="md" />
                <p className="font-display text-lg font-bold uppercase text-slate-900">
                  {match.homeTeam?.name || match.homePlaceholder}
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => sendLiveAction('update_score', { homeScore: Math.max(0, match.homeScore - 1) })}
                    className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700"
                    title="Decrease Home Score"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => sendLiveAction('update_score', { homeScore: match.homeScore + 1 })}
                    className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700"
                    title="Increase Home Score"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 text-[11px] font-bold uppercase">
                  {match.timerRunning && <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />}
                  {match.half && match.half !== 'Not Started' ? match.half : match.status}
                </div>
                <div className="font-mono text-4xl font-extrabold text-slate-900 tabular-nums">
                  {match.homeScore} - {match.awayScore}
                </div>
                <div className="font-mono text-base font-bold text-emerald-700 tabular-nums">
                  {liveTime.displayMinute} <span className="text-slate-400 text-xs">({liveTime.formattedClock} / {liveTime.duration}:00)</span>
                </div>
                {match.isResultPublished && (
                  <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase">
                    Published to Standings
                  </span>
                )}
              </div>

              <div className="flex flex-col items-center gap-2">
                <TeamBadge team={match.awayTeam} size="md" />
                <p className="font-display text-lg font-bold uppercase text-slate-900">
                  {match.awayTeam?.name || match.awayPlaceholder}
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => sendLiveAction('update_score', { awayScore: Math.max(0, match.awayScore - 1) })}
                    className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700"
                    title="Decrease Away Score"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => sendLiveAction('update_score', { awayScore: match.awayScore + 1 })}
                    className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700"
                    title="Increase Away Score"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Match Progress Bar */}
            <div className="space-y-1">
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden relative">
                <div
                  className="h-full bg-emerald-600 transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
                {/* Half-Time Marker */}
                <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-slate-400" title={`Half Time (${liveTime.halfDuration}')`} />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>0&apos;</span>
                <span>HT ({liveTime.halfDuration}&apos;)</span>
                <span>FT ({liveTime.duration}&apos;)</span>
              </div>
            </div>

            {/* Primary Match Phase Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-3 border-t border-slate-100">
              {(!match.half || match.half === 'Not Started') && (
                <button
                  onClick={() => sendLiveAction('start')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs uppercase"
                >
                  <Play className="w-3.5 h-3.5" /> Start 1st Half
                </button>
              )}

              {match.timerRunning && (
                <button
                  onClick={() => sendLiveAction('pause')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs uppercase"
                >
                  <Pause className="w-3.5 h-3.5" /> Pause Clock
                </button>
              )}

              {!match.timerRunning && (match.half === '1st Half' || match.half === '2nd Half') && (
                <button
                  onClick={() => sendLiveAction('resume')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs uppercase"
                >
                  <Play className="w-3.5 h-3.5" /> Resume Clock
                </button>
              )}

              {match.half === '1st Half' && (
                <button
                  onClick={() => sendLiveAction('half_time')}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold uppercase"
                >
                  Half Time ({liveTime.halfDuration}&apos;)
                </button>
              )}

              {match.half === 'Half Time' && (
                <button
                  onClick={() => sendLiveAction('start_second_half')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs uppercase"
                >
                  <Play className="w-3.5 h-3.5" /> Start 2nd Half ({liveTime.halfDuration}&apos;)
                </button>
              )}

              {(match.half === '1st Half' || match.half === 'Half Time' || match.half === '2nd Half') && (
                <button
                  onClick={() => sendLiveAction('full_time')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold uppercase"
                >
                  <Flag className="w-3.5 h-3.5" /> Full Time ({liveTime.duration}&apos;)
                </button>
              )}

              <button
                onClick={() => sendLiveAction(match.isResultPublished ? 'unpublish_result' : 'publish_result')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs uppercase"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {match.isResultPublished ? 'Unpublish Result' : 'Publish Result'}
              </button>

              <button
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-semibold text-xs uppercase"
                title="Reset Match"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>

            {/* Duration & Manual Minute Controls */}
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2 border-t border-slate-100 text-xs">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-600 font-medium">Match Duration (min):</span>
                <input
                  type="number"
                  min={2}
                  max={180}
                  value={durationInput}
                  onChange={(e) => setDurationInput(e.target.value)}
                  className="w-16 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-300 font-mono text-slate-900"
                />
                <button
                  onClick={() => sendLiveAction('set_duration', { matchDuration: Number(durationInput) })}
                  className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold uppercase"
                >
                  Save
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-600 font-medium">Jump to Minute:</span>
                <input
                  type="number"
                  min={0}
                  max={180}
                  value={minuteInput}
                  onChange={(e) => setMinuteInput(e.target.value)}
                  className="w-16 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-300 font-mono text-slate-900"
                />
                <button
                  onClick={() => sendLiveAction('update_timer', { minute: Number(minuteInput) })}
                  className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold uppercase"
                >
                  Set
                </button>
              </div>
            </div>

            {/* OBS & Live Stream Controls */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-slate-700">
                  <Video className="w-4 h-4 text-emerald-600" />
                  OBS / Live Stream
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      sendLiveAction('set_stream', {
                        streamUrl: streamUrlInput,
                        showStream: !match.showStream,
                      })
                    }
                    className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase transition ${
                      match.showStream
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {match.showStream ? 'Live Stream: ON (Public)' : 'Live Stream: OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(`${window.location.origin}/overlay/${match._id}`);
                      setCopiedOverlay(true);
                      setTimeout(() => setCopiedOverlay(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold"
                  >
                    {copiedOverlay ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedOverlay ? 'Copied OBS URL' : 'Copy OBS Overlay URL'}
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <input
                  type="url"
                  placeholder="Paste YouTube Live / Embed URL from OBS (e.g. https://youtube.com/live/...)"
                  value={streamUrlInput}
                  onChange={(e) => setStreamUrlInput(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900"
                />
                <button
                  type="button"
                  onClick={() =>
                    sendLiveAction('set_stream', {
                      streamUrl: streamUrlInput,
                      showStream: match.showStream,
                    })
                  }
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold uppercase"
                >
                  Save URL
                </button>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <form onSubmit={handleAddEvent} className="rounded-xl bg-white border border-slate-200 p-5 space-y-3.5">
              <h2 className="font-display text-xl font-bold uppercase text-slate-900">Record Match Event</h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-600 block mb-1">Team *</label>
                  <select
                    required
                    value={eventForm.team}
                    onChange={(e) => setEventForm({ ...eventForm, team: e.target.value, player: '', assistPlayer: '', playerOut: '' })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  >
                    {match.homeTeam && <option value={match.homeTeam._id}>{match.homeTeam.name}</option>}
                    {match.awayTeam && <option value={match.awayTeam._id}>{match.awayTeam.name}</option>}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-600 block mb-1">Event Type *</label>
                  <select
                    value={eventForm.type}
                    onChange={(e) => setEventForm({ ...eventForm, type: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  >
                    <option value="goal">Goal</option>
                    <option value="penalty_goal">Penalty Goal</option>
                    <option value="own_goal">Own Goal</option>
                    <option value="yellow_card">Yellow Card</option>
                    <option value="red_card">Red Card</option>
                    <option value="substitution">Substitution</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs text-slate-600">Minute *</label>
                    {manualMinute ? (
                      <button
                        type="button"
                        onClick={() => {
                          setManualMinute(false);
                          setEventForm((prev) => ({ ...prev, minute: String(Math.max(1, liveTime.liveMinute)) }));
                        }}
                        className="text-[10px] font-bold text-emerald-700 hover:underline"
                      >
                        Sync ({liveTime.liveMinute}&apos;)
                      </button>
                    ) : (
                      <span className="text-[10px] font-semibold text-emerald-700">Auto</span>
                    )}
                  </div>
                  <input
                    type="number"
                    required
                    min={0}
                    max={180}
                    value={eventForm.minute}
                    onChange={(e) => {
                      setManualMinute(true);
                      setEventForm({ ...eventForm, minute: e.target.value });
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm font-mono text-slate-900"
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-xs text-slate-600 block mb-1">
                    {eventForm.type === 'substitution' ? 'Player In *' : 'Player *'}
                  </label>
                  <select
                    required
                    value={eventForm.player}
                    onChange={(e) => setEventForm({ ...eventForm, player: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  >
                    <option value="">Select Player...</option>
                    {teamPlayers.map((p) => (
                      <option key={p._id} value={p._id}>
                        #{p.jerseyNumber} {p.fullName} ({p.position})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {(eventForm.type === 'goal' || eventForm.type === 'penalty_goal') && (
                <div>
                  <label className="text-xs text-slate-600 block mb-1">Assist (Optional)</label>
                  <select
                    value={eventForm.assistPlayer}
                    onChange={(e) => setEventForm({ ...eventForm, assistPlayer: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  >
                    <option value="">None</option>
                    {teamPlayers.map((p) => (
                      <option key={p._id} value={p._id}>
                        #{p.jerseyNumber} {p.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {eventForm.type === 'substitution' && (
                <div>
                  <label className="text-xs text-slate-600 block mb-1">Player Out *</label>
                  <select
                    required
                    value={eventForm.playerOut}
                    onChange={(e) => setEventForm({ ...eventForm, playerOut: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  >
                    <option value="">Select Player Out...</option>
                    {teamPlayers.map((p) => (
                      <option key={p._id} value={p._id}>
                        #{p.jerseyNumber} {p.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Event
              </button>
            </form>

            <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
              <h2 className="font-display text-xl font-bold uppercase text-slate-900">Match Timeline ({events.length})</h2>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {events.map((ev) => (
                  <div
                    key={ev._id}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold text-emerald-700">{ev.minute}&apos;</span>
                      <span className="uppercase font-bold text-slate-500">{ev.type.replace('_', ' ')}</span>
                      <span className="font-semibold text-slate-900">{ev.player?.fullName}</span>
                    </div>
                    <button
                      onClick={() => handleDeleteEvent(ev._id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmReset}
        title="Reset Match"
        message="This will reset the score to 0-0, clear all events, and return the match to Scheduled status."
        confirmLabel="Reset Match"
        onConfirm={() => {
          setConfirmReset(false);
          sendLiveAction('reset_match');
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
};
