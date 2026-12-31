import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Radio } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { Match, Team } from '../../types';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export const AdminMatchesPage: React.FC = () => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [stageFilter, setStageFilter] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Match | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    stage: 'League',
    homeTeam: '',
    awayTeam: '',
    round: 'Round 1',
    matchday: '1',
    matchDate: '',
    kickOffTime: '16:30',
    venue: 'Kalarandi Municipal Stadium',
    status: 'Upcoming',
    homeScore: '0',
    awayScore: '0',
    decidedByPenalties: false,
    homePenalties: '0',
    awayPenalties: '0',
  });

  const load = () => {
    apiFetch<Match[]>('/admin/matches').then(setMatches).catch(() => {});
  };

  useEffect(() => {
    load();
    apiFetch<Team[]>('/admin/teams').then(setTeams).catch(() => {});
    const socket = getSocket();
    const onLiveUpdate = () => load();
    socket.on('live_scoreboard_update', onLiveUpdate);
    return () => {
      socket.off('live_scoreboard_update', onLiveUpdate);
    };
  }, []);

  const openCreate = () => {
    setEditing(null);
    setError('');
    setForm({
      stage: 'League',
      homeTeam: teams[0]?._id || '',
      awayTeam: teams[1]?._id || '',
      round: 'Round 1',
      matchday: '1',
      matchDate: new Date().toISOString().split('T')[0],
      kickOffTime: '16:30',
      venue: 'Kalarandi Municipal Stadium',
      status: 'Upcoming',
      homeScore: '0',
      awayScore: '0',
      decidedByPenalties: false,
      homePenalties: '0',
      awayPenalties: '0',
    });
    setModalOpen(true);
  };

  const openEdit = (m: Match) => {
    setEditing(m);
    setError('');
    setForm({
      stage: m.stage || 'League',
      homeTeam: m.homeTeam?._id || '',
      awayTeam: m.awayTeam?._id || '',
      round: m.round,
      matchday: String(m.matchday),
      matchDate: new Date(m.matchDate).toISOString().split('T')[0],
      kickOffTime: m.kickOffTime,
      venue: m.venue,
      status: m.status,
      homeScore: String(m.homeScore ?? 0),
      awayScore: String(m.awayScore ?? 0),
      decidedByPenalties: Boolean(m.decidedByPenalties),
      homePenalties: String(m.homePenalties ?? 0),
      awayPenalties: String(m.awayPenalties ?? 0),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload: Record<string, any> = {
        stage: form.stage,
        round: form.round,
        matchday: Number(form.matchday),
        matchDate: form.matchDate,
        kickOffTime: form.kickOffTime,
        venue: form.venue,
        status: form.status,
        homeScore: Number(form.homeScore),
        awayScore: Number(form.awayScore),
        decidedByPenalties: form.decidedByPenalties,
        homePenalties: Number(form.homePenalties),
        awayPenalties: Number(form.awayPenalties),
      };

      if (form.homeTeam) payload.homeTeam = form.homeTeam;
      if (form.awayTeam) payload.awayTeam = form.awayTeam;

      if (editing) {
        await apiFetch(`/admin/matches/${editing._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/admin/matches', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await apiFetch(`/admin/matches/${deleteId}`, { method: 'DELETE' });
    setDeleteId(null);
    load();
  };

  const visibleMatches = stageFilter
    ? matches.filter((m) => (m.stage || 'League') === stageFilter)
    : matches;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Schedule &amp; Scores</p>
          <h1 className="font-display text-3xl font-extrabold uppercase text-slate-900">Matches &amp; Fixtures</h1>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider"
        >
          <Plus className="w-4 h-4" /> Create Match
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { label: 'All Stages', val: '' },
          { label: 'League Stage', val: 'League' },
          { label: 'Semi-Finals', val: 'Semi-Final' },
          { label: 'Final', val: 'Final' },
        ].map((tab) => (
          <button
            key={tab.label}
            onClick={() => setStageFilter(tab.val)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wide transition ${
              stageFilter === tab.val
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-3">
        {visibleMatches.map((m) => (
          <div key={m._id} className="rounded-xl bg-white border border-slate-200 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase text-emerald-700">
                #{m.matchNumber} • {m.round}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-semibold">
                {m.status === 'Upcoming' ? 'Scheduled' : m.status === 'Full Time' ? 'Completed' : m.status}
              </span>
            </div>
            <div className="font-semibold text-sm text-slate-900">
              {m.homeTeam?.name || m.homePlaceholder || 'TBD'}{' '}
              <span className="font-mono text-emerald-700 mx-1">{m.homeScore}-{m.awayScore}</span>{' '}
              {m.awayTeam?.name || m.awayPlaceholder || 'TBD'}
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-[11px] text-slate-500">
                {new Date(m.matchDate).toLocaleDateString()} • {m.kickOffTime}
              </span>
              <div className="flex gap-1.5">
                <Link
                  to={`/admin/live-control?match=${m._id}`}
                  className="p-2 rounded-lg bg-rose-50 text-rose-600"
                >
                  <Radio className="w-4 h-4" />
                </Link>
                <button
                  onClick={() => openEdit(m)}
                  className="p-2 rounded-lg bg-slate-100 text-slate-700"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDeleteId(m._id)}
                  className="p-2 rounded-lg bg-rose-50 text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block rounded-xl bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[600px]">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 bg-slate-50">
              <th className="py-3 px-4">#</th>
              <th className="py-3 px-4">Stage / Round</th>
              <th className="py-3 px-4">Fixture &amp; Score</th>
              <th className="py-3 px-4">Date &amp; Time</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visibleMatches.map((m) => (
              <tr key={m._id} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-mono text-slate-500">#{m.matchNumber}</td>
                <td className="py-3 px-4">
                  <span className="text-xs font-bold uppercase text-emerald-700">{m.stage || 'League'}</span>
                  <p className="text-[11px] text-slate-500">{m.round}</p>
                </td>
                <td className="py-3 px-4 font-semibold text-slate-900">
                  {m.homeTeam?.name || m.homePlaceholder || 'TBD'}{' '}
                  <span className="text-emerald-700 font-mono mx-1">
                    {m.homeScore}-{m.awayScore}
                  </span>{' '}
                  {m.awayTeam?.name || m.awayPlaceholder || 'TBD'}
                  {m.decidedByPenalties && (
                    <span className="ml-2 text-[11px] font-mono text-amber-700">
                      ({m.homePenalties}-{m.awayPenalties} P)
                    </span>
                  )}
                </td>
                <td className="py-3 px-4 text-xs text-slate-600">
                  {new Date(m.matchDate).toLocaleDateString()} • {m.kickOffTime}
                </td>
                <td className="py-3 px-4 text-center">
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">
                    {m.status === 'Upcoming' ? 'Scheduled' : m.status === 'Full Time' ? 'Completed' : m.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                  <Link
                    to={`/admin/live-control?match=${m._id}`}
                    className="inline-flex p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                    title="Live Control"
                  >
                    <Radio className="w-4 h-4" />
                  </Link>
                  <button
                    onClick={() => openEdit(m)}
                    className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                    title="Edit Match & Score"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteId(m._id)}
                    className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                    title="Delete Match"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold uppercase text-slate-900">
                {editing ? `Edit Match #${editing.matchNumber}` : 'Schedule Match'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Home Team</label>
                  <select
                    value={form.homeTeam}
                    onChange={(e) => setForm({ ...form, homeTeam: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  >
                    <option value="">TBD / Qualifier</option>
                    {teams.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Away Team</label>
                  <select
                    value={form.awayTeam}
                    onChange={(e) => setForm({ ...form, awayTeam: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  >
                    <option value="">TBD / Qualifier</option>
                    {teams.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Home Score</label>
                  <input
                    type="number"
                    min={0}
                    value={form.homeScore}
                    onChange={(e) => setForm({ ...form, homeScore: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Away Score</label>
                  <input
                    type="number"
                    min={0}
                    value={form.awayScore}
                    onChange={(e) => setForm({ ...form, awayScore: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm font-mono text-slate-900"
                  />
                </div>
              </div>

              {(form.stage === 'Semi-Final' || form.stage === 'Final') && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                  <label className="flex items-center gap-2 text-xs text-slate-800 font-semibold">
                    <input
                      type="checkbox"
                      checked={form.decidedByPenalties}
                      onChange={(e) => setForm({ ...form, decidedByPenalties: e.target.checked })}
                    />
                    Match Decided by Penalty Shootout
                  </label>
                  {form.decidedByPenalties && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-slate-600 block mb-1">Home Pens</label>
                        <input
                          type="number"
                          min={0}
                          value={form.homePenalties}
                          onChange={(e) => setForm({ ...form, homePenalties: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-600 block mb-1">Away Pens</label>
                        <input
                          type="number"
                          min={0}
                          value={form.awayPenalties}
                          onChange={(e) => setForm({ ...form, awayPenalties: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-sm font-mono"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Match Date *</label>
                  <input
                    type="date"
                    required
                    value={form.matchDate}
                    onChange={(e) => setForm({ ...form, matchDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Kick-off Time *</label>
                  <input
                    type="time"
                    required
                    value={form.kickOffTime}
                    onChange={(e) => setForm({ ...form, kickOffTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Venue *</label>
                  <input
                    required
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  >
                    <option value="Upcoming">Scheduled</option>
                    <option value="Live">Live</option>
                    <option value="Half Time">Half Time</option>
                    <option value="Full Time">Completed</option>
                    <option value="Postponed">Postponed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider"
              >
                {editing ? 'Save Match & Recalculate' : 'Create Match'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        title="Delete Match"
        message="Deleting this match will also remove all its events and recalculate standings."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
};
