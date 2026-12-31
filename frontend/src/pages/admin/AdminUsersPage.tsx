import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { User } from '../../types';

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'admin' });
  const [error, setError] = useState('');

  const load = () => {
    apiFetch<User[]>('/admin/users').then(setUsers).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/admin/users', { method: 'POST', body: JSON.stringify(form) });
      setModalOpen(false);
      setForm({ name: '', email: '', password: '', role: 'admin' });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/admin/users/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Access Control</p>
          <h1 className="font-display text-3xl font-extrabold uppercase text-slate-900">User Management</h1>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold text-xs uppercase"
        >
          <Plus className="w-4 h-4" /> Add Official
        </button>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[460px]">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 bg-slate-50">
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u._id} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-semibold text-slate-900">{u.name}</td>
                <td className="py-3 px-4 text-slate-600">{u.email}</td>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-xs font-bold uppercase">
                    {u.role}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    onClick={() => u._id && handleDelete(u._id)}
                    className="p-2 rounded-lg bg-rose-50 text-rose-600"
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
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold uppercase text-slate-900">Add Admin / Official</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            {error && <p className="text-xs text-rose-600">{error}</p>}
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                required
                placeholder="Full Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
              />
              <input
                required
                type="password"
                minLength={6}
                placeholder="Password (min 6 chars)"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
              />
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
              >
                <option value="admin">Admin</option>
                <option value="match_official">Match Official</option>
                <option value="editor">Editor</option>
                <option value="super_admin">Super Admin</option>
              </select>
              <button type="submit" className="w-full py-2.5 rounded-lg bg-slate-900 text-white font-semibold text-xs uppercase">
                Create User
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
