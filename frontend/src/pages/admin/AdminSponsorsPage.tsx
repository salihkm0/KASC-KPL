import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Sponsor } from '../../types';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export const AdminSponsorsPage: React.FC = () => {
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Sponsor | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);

  const [form, setForm] = useState({
    name: '',
    website: '',
    category: 'Official Partner',
    displayOrder: '1',
    isActive: true,
  });

  const load = () => {
    apiFetch<Sponsor[]>('/admin/sponsors').then(setSponsors).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setLogoFile(null);
    setForm({ name: '', website: '', category: 'Official Partner', displayOrder: '1', isActive: true });
    setModalOpen(true);
  };

  const openEdit = (s: Sponsor) => {
    setEditing(s);
    setLogoFile(null);
    setForm({
      name: s.name,
      website: s.website || '',
      category: s.category,
      displayOrder: String(s.displayOrder),
      isActive: s.isActive,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
    if (logoFile) fd.append('logo', logoFile);

    if (editing) {
      await apiFetch(`/admin/sponsors/${editing._id}`, { method: 'PUT', body: fd });
    } else {
      await apiFetch('/admin/sponsors', { method: 'POST', body: fd });
    }
    setModalOpen(false);
    load();
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await apiFetch(`/admin/sponsors/${deleteId}`, { method: 'DELETE' });
    setDeleteId(null);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-lime-400">Partnerships</p>
          <h1 className="font-display text-4xl font-extrabold uppercase">Sponsor Management</h1>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-lime-400 text-black font-bold text-xs uppercase"
        >
          <Plus className="w-4 h-4" /> Add Sponsor
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sponsors.map((s) => (
          <div key={s._id} className="rounded-2xl bg-[#11141B] border border-white/10 p-5 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold text-lime-400">{s.category} • #{s.displayOrder}</span>
              <h3 className="font-display text-xl font-bold uppercase mt-1">{s.name}</h3>
            </div>
            <div className="flex gap-2">
              <button onClick={() => openEdit(s)} className="p-2 rounded-lg bg-white/5 hover:bg-white/10">
                <Pencil className="w-4 h-4" />
              </button>
              <button onClick={() => setDeleteId(s._id)} className="p-2 rounded-lg bg-rose-500/15 text-rose-400">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#11141B] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold uppercase">{editing ? 'Edit Sponsor' : 'Add Sponsor'}</h2>
              <button onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                required
                placeholder="Sponsor Name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#090B0E] border border-white/10 text-sm"
              />
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#090B0E] border border-white/10 text-sm"
              >
                {['Title Sponsor', 'Principal Partner', 'Official Partner', 'Kit Partner', 'Media Partner', 'Community Supporter'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                placeholder="Website URL"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#090B0E] border border-white/10 text-sm"
              />
              <input
                type="number"
                min={1}
                placeholder="Display Order"
                value={form.displayOrder}
                onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#090B0E] border border-white/10 text-sm"
              />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                className="text-xs text-slate-400"
              />
              <button type="submit" className="w-full py-3 rounded-xl bg-lime-400 text-black font-bold text-xs uppercase">
                Save Sponsor
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        title="Delete Sponsor"
        message="Remove this sponsor?"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
};
