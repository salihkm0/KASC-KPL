import React, { useEffect, useState } from 'react';
import { Save, RotateCcw, AlertTriangle, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { TournamentSettings } from '../../types';

export const AdminSettingsPage: React.FC = () => {
  const [form, setForm] = useState<TournamentSettings>({
    tournamentName: '',
    shortName: 'KPL',
    season: '',
    tagline: '',
    startDate: '',
    endDate: '',
    numberOfTeams: 6,
    format: '',
    pointsForWin: 3,
    pointsForDraw: 1,
    pointsForLoss: 0,
    matchDuration: 16,
    defaultVenue: '',
    registrationEnabled: true,
    contactEmail: '',
    contactPhone: '',
    contactAddress: '',
  });
  const [saved, setSaved] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState('');

  useEffect(() => {
    apiFetch<TournamentSettings>('/admin/settings').then((s) => {
      setForm({
        ...s,
        startDate: s.startDate ? new Date(s.startDate).toISOString().split('T')[0] : '',
        endDate: s.endDate ? new Date(s.endDate).toISOString().split('T')[0] : '',
      });
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(form),
    });
    setSaved('Tournament settings saved successfully!');
    setTimeout(() => setSaved(''), 3000);
  };

  const handleResetTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmText.trim() !== 'RESET') return;
    setResetting(true);
    setResetError('');
    try {
      const res = await apiFetch<{ message: string }>('/admin/settings/reset-tournament', {
        method: 'POST',
        body: JSON.stringify({ confirmation: 'RESET' }),
      });
      setResetOpen(false);
      setConfirmText('');
      setSaved(res.message);
      setTimeout(() => setSaved(''), 4000);
    } catch (err: any) {
      setResetError(err.message || 'Reset failed');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Configuration</p>
        <h1 className="font-display text-3xl font-extrabold uppercase text-slate-900">Tournament Settings</h1>
      </div>

      {saved && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
          {saved}
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-slate-600 font-medium block mb-1">Tournament Name</label>
            <input
              value={form.tournamentName}
              onChange={(e) => setForm({ ...form, tournamentName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="text-xs text-slate-600 font-medium block mb-1">Season</label>
            <input
              value={form.season}
              onChange={(e) => setForm({ ...form, season: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-slate-600 font-medium block mb-1">Tagline</label>
            <input
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="text-xs text-slate-600 font-medium block mb-1">Default Venue</label>
            <input
              value={form.defaultVenue}
              onChange={(e) => setForm({ ...form, defaultVenue: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-slate-600 font-medium block mb-1">Start Date</label>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="text-xs text-slate-600 font-medium block mb-1">End Date</label>
            <input
              type="date"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-slate-600 font-medium block mb-1">Win Pts</label>
            <input
              type="number"
              value={form.pointsForWin}
              onChange={(e) => setForm({ ...form, pointsForWin: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="text-xs text-slate-600 font-medium block mb-1">Draw Pts</label>
            <input
              type="number"
              value={form.pointsForDraw}
              onChange={(e) => setForm({ ...form, pointsForDraw: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="text-xs text-slate-600 font-medium block mb-1">Duration (min)</label>
            <input
              type="number"
              value={form.matchDuration}
              onChange={(e) => setForm({ ...form, matchDuration: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
            />
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider"
        >
          <Save className="w-4 h-4" /> Save Settings
        </button>
      </form>

      {/* Danger Zone: Reset Tournament Results */}
      <div className="rounded-xl bg-white border border-rose-200 p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 text-rose-600">
          <AlertTriangle className="w-5 h-5" />
          <h2 className="font-display text-xl font-bold uppercase text-slate-900">
            Reset Tournament Data
          </h2>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          Clear all match scores, goals, cards, live timers, points table standings, and player statistics
          back to a fresh 0-0 tournament state. All teams, players, fixtures, and admin accounts will be preserved.
        </p>
        <button
          type="button"
          onClick={() => {
            setConfirmText('');
            setResetError('');
            setResetOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs uppercase tracking-wider transition"
        >
          <RotateCcw className="w-4 h-4" />
          Reset All Match Results
        </button>
      </div>

      {/* Type RESET Confirmation Modal */}
      {resetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-600">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="font-display text-2xl font-bold uppercase text-slate-900">
                  Confirm Tournament Reset
                </h3>
              </div>
              <button
                onClick={() => setResetOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              This will permanently clear all test/match scores, goals, assists, cards, and reset the
              Points Table and Semi-Final bracket to <strong>0/18</strong>. Teams, players, and fixtures remain intact.
            </p>

            {resetError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {resetError}
              </div>
            )}

            <form onSubmit={handleResetTournament} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Type <span className="font-mono text-rose-600 font-bold">RESET</span> to confirm:
                </label>
                <input
                  type="text"
                  autoFocus
                  placeholder="RESET"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-300 font-mono text-sm text-slate-900 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setResetOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={confirmText.trim() !== 'RESET' || resetting}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-xs font-semibold text-white uppercase tracking-wider transition"
                >
                  {resetting ? 'Resetting...' : 'Confirm Reset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
