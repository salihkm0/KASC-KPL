import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle2, Lock } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Team, TournamentSettings } from '../../types';

export const RegisterPage: React.FC = () => {
  const { settings } = useOutletContext<{ settings: TournamentSettings | null }>();
  const [type, setType] = useState<'player' | 'team' | 'volunteer'>('player');
  const [teams, setTeams] = useState<Team[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    applicantName: '',
    email: '',
    phone: '',
    teamName: '',
    teamShortName: '',
    coachName: '',
    preferredTeam: '',
    position: 'MID',
    jerseyNumber: '',
    volunteerRole: '',
    availability: '',
    notes: '',
  });

  useEffect(() => {
    apiFetch<Team[]>('/public/teams').then(setTeams).catch(() => {});
  }, []);

  if (settings && !settings.registrationEnabled) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <Lock className="w-12 h-12 text-slate-500 mx-auto" />
        <h1 className="font-display text-4xl font-extrabold uppercase">Registrations Closed</h1>
        <p className="text-sm text-slate-400">
          Public registration is currently disabled by the KPL Organizing Committee.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const res = await apiFetch<{ message: string }>('/registrations/public', {
        method: 'POST',
        body: JSON.stringify({ ...form, type }),
      });
      setSuccess(res.message);
      setForm({
        applicantName: '',
        email: '',
        phone: '',
        teamName: '',
        teamShortName: '',
        coachName: '',
        preferredTeam: '',
        position: 'MID',
        jerseyNumber: '',
        volunteerRole: '',
        availability: '',
        notes: '',
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-lime-400">Join KPL</p>
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase">
          Tournament Registration
        </h1>
      </div>

      <div className="flex gap-2">
        {(['player', 'team', 'volunteer'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setType(t)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition ${
              type === t
                ? 'bg-lime-400 text-black'
                : 'bg-[#11141B] text-slate-300 border border-white/10 hover:bg-white/5'
            }`}
          >
            {t} Registration
          </button>
        ))}
      </div>

      {success && (
        <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          {success}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-2xl bg-[#11141B] border border-white/10 p-6 sm:p-8 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
              Full Name *
            </label>
            <input
              required
              value={form.applicantName}
              onChange={(e) => setForm({ ...form, applicantName: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-[#090B0E] border border-white/10 text-sm text-white focus:border-lime-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
              Phone Number *
            </label>
            <input
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-[#090B0E] border border-white/10 text-sm text-white focus:border-lime-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">Email</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl bg-[#090B0E] border border-white/10 text-sm text-white focus:border-lime-400 focus:outline-none"
          />
        </div>

        {type === 'player' && (
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">Preferred Team</label>
              <select
                value={form.preferredTeam}
                onChange={(e) => setForm({ ...form, preferredTeam: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-[#090B0E] border border-white/10 text-sm text-white focus:border-lime-400 focus:outline-none"
              >
                <option value="">Open Trial</option>
                {teams.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">Position</label>
              <select
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-[#090B0E] border border-white/10 text-sm text-white focus:border-lime-400 focus:outline-none"
              >
                <option value="GK">GK</option>
                <option value="DEF">DEF</option>
                <option value="MID">MID</option>
                <option value="FWD">FWD</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">Jersey #</label>
              <input
                type="number"
                min={1}
                max={99}
                value={form.jerseyNumber}
                onChange={(e) => setForm({ ...form, jerseyNumber: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-[#090B0E] border border-white/10 text-sm text-white focus:border-lime-400 focus:outline-none"
              />
            </div>
          </div>
        )}

        {type === 'team' && (
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">Team Name *</label>
              <input
                required
                value={form.teamName}
                onChange={(e) => setForm({ ...form, teamName: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-[#090B0E] border border-white/10 text-sm text-white focus:border-lime-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">Short Code</label>
              <input
                maxLength={5}
                value={form.teamShortName}
                onChange={(e) => setForm({ ...form, teamShortName: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-[#090B0E] border border-white/10 text-sm text-white focus:border-lime-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">Coach / Manager</label>
              <input
                value={form.coachName}
                onChange={(e) => setForm({ ...form, coachName: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-[#090B0E] border border-white/10 text-sm text-white focus:border-lime-400 focus:outline-none"
              />
            </div>
          </div>
        )}

        {type === 'volunteer' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">Preferred Role</label>
              <input
                placeholder="e.g. Matchday Ops, Media, Medical"
                value={form.volunteerRole}
                onChange={(e) => setForm({ ...form, volunteerRole: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-[#090B0E] border border-white/10 text-sm text-white focus:border-lime-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">Availability</label>
              <input
                placeholder="e.g. Weekends / Full Season"
                value={form.availability}
                onChange={(e) => setForm({ ...form, availability: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-[#090B0E] border border-white/10 text-sm text-white focus:border-lime-400 focus:outline-none"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">Notes</label>
          <textarea
            rows={3}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl bg-[#090B0E] border border-white/10 text-sm text-white focus:border-lime-400 focus:outline-none"
          />
        </div>

        <button
          disabled={submitting}
          type="submit"
          className="w-full py-3.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-black font-bold text-sm uppercase tracking-wider transition disabled:opacity-50"
        >
          {submitting ? 'Submitting...' : 'Submit Registration'}
        </button>
      </form>
    </div>
  );
};
