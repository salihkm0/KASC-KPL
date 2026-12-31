import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Team } from '../../types';
import { TeamBadge } from '../../components/common/TeamBadge';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export const AdminTeamsPage: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Team | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    shortName: '',
    primaryColor: '#10B981',
    coach: '',
    homeGround: 'Kalarandi Municipal Stadium',
    description: '',
    isActive: true,
  });

  const load = () => {
    apiFetch<Team[]>('/admin/teams').then(setTeams).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setLogoFile(null);
    setForm({
      name: '',
      shortName: '',
      primaryColor: '#10B981',
      coach: '',
      homeGround: 'Kalarandi Municipal Stadium',
      description: '',
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (t: Team) => {
    setEditing(t);
    setLogoFile(null);
    setForm({
      name: t.name,
      shortName: t.shortName,
      primaryColor: t.primaryColor || '#10B981',
      coach: t.coach || '',
      homeGround: t.homeGround || '',
      description: t.description || '',
      isActive: t.isActive,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (logoFile) fd.append('logo', logoFile);

      if (editing) {
        await apiFetch(`/admin/teams/${editing._id}`, { method: 'PUT', body: fd });
      } else {
        await apiFetch('/admin/teams', { method: 'POST', body: fd });
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await apiFetch(`/admin/teams/${deleteId}`, { method: 'DELETE' });
    setDeleteId(null);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Clubs</p>
          <h1 className="font-display text-3xl font-extrabold uppercase text-slate-900">Team Management</h1>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider"
        >
          <Plus className="w-4 h-4" /> Add Team
        </button>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[540px]">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 bg-slate-50">
              <th className="py-3 px-4">Team</th>
              <th className="py-3 px-4">Coach</th>
              <th className="py-3 px-4">Captain</th>
              <th className="py-3 px-4 text-center">Squad</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {teams.map((t) => (
              <tr key={t._id} className="hover:bg-slate-50">
                <td className="py-3 px-4 flex items-center gap-3">
                  <TeamBadge team={t} size="sm" />
                  <div>
                    <p className="font-semibold text-slate-900">{t.name}</p>
                    <p className="text-xs text-slate-500 font-mono">{t.shortName}</p>
                  </div>
                </td>
                <td className="py-3 px-4 text-slate-600">{t.coach || '-'}</td>
                <td className="py-3 px-4 text-slate-600">{t.captain?.fullName || '-'}</td>
                <td className="py-3 px-4 text-center font-mono text-slate-700">{t.playerCount ?? 0}</td>
                <td className="py-3 px-4 text-center">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      t.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {t.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="py-3 px-4 text-right space-x-1.5">
                  <button
                    onClick={() => openEdit(t)}
                    className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteId(t._id)}
                    className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold uppercase text-slate-900">
                {editing ? 'Edit Team' : 'Add New Team'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && <p className="text-xs text-rose-600">{error}</p>}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="text-xs text-slate-600 font-medium block mb-1">Team Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Short *</label>
                  <input
                    required
                    maxLength={5}
                    value={form.shortName}
                    onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm uppercase text-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Coach / Manager</label>
                  <input
                    value={form.coach}
                    onChange={(e) => setForm({ ...form, coach: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Brand Color</label>
                  <input
                    type="color"
                    value={form.primaryColor}
                    onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                    className="w-full h-9 rounded-lg bg-slate-50 border border-slate-300 px-1"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-600 font-medium block mb-1">Home Ground</label>
                <input
                  value={form.homeGround}
                  onChange={(e) => setForm({ ...form, homeGround: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="text-xs text-slate-600 font-medium block mb-1">Team Logo (optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                  className="text-xs text-slate-600"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                Team Active in League
              </label>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider"
              >
                {editing ? 'Save Changes' : 'Create Team'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        title="Delete Team"
        message="Are you sure you want to delete this team? This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
};
