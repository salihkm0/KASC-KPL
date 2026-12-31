import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { NewsArticle } from '../../types';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export const AdminNewsPage: React.FC = () => {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<NewsArticle | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [form, setForm] = useState({
    title: '',
    summary: '',
    content: '',
    category: 'Tournament Announcement',
    status: 'published',
  });

  const load = () => {
    apiFetch<NewsArticle[]>('/admin/news').then(setArticles).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setImageFile(null);
    setForm({ title: '', summary: '', content: '', category: 'Tournament Announcement', status: 'published' });
    setModalOpen(true);
  };

  const openEdit = (a: NewsArticle) => {
    setEditing(a);
    setImageFile(null);
    setForm({
      title: a.title,
      summary: a.summary,
      content: a.content,
      category: a.category,
      status: a.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (imageFile) fd.append('image', imageFile);

    if (editing) {
      await apiFetch(`/admin/news/${editing._id}`, { method: 'PUT', body: fd });
    } else {
      await apiFetch('/admin/news', { method: 'POST', body: fd });
    }
    setModalOpen(false);
    load();
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await apiFetch(`/admin/news/${deleteId}`, { method: 'DELETE' });
    setDeleteId(null);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-lime-400">Editorial</p>
          <h1 className="font-display text-4xl font-extrabold uppercase">News Management</h1>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-lime-400 text-black font-bold text-xs uppercase"
        >
          <Plus className="w-4 h-4" /> Create Article
        </button>
      </div>

      <div className="space-y-3">
        {articles.map((a) => (
          <div key={a._id} className="rounded-2xl bg-[#11141B] border border-white/10 p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs mb-1">
                <span className="text-lime-400 font-bold uppercase">{a.category}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${a.status === 'published' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}`}>
                  {a.status}
                </span>
              </div>
              <h3 className="font-display text-xl font-bold uppercase truncate">{a.title}</h3>
              <p className="text-xs text-slate-400 truncate">{a.summary}</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={() => openEdit(a)} className="p-2 rounded-lg bg-white/5 hover:bg-white/10">
                <Pencil className="w-4 h-4" />
              </button>
              <button onClick={() => setDeleteId(a._id)} className="p-2 rounded-lg bg-rose-500/15 text-rose-400">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-[#11141B] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold uppercase">{editing ? 'Edit Article' : 'New Article'}</h2>
              <button onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                required
                placeholder="Article Title *"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#090B0E] border border-white/10 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#090B0E] border border-white/10 text-sm"
                >
                  {[
                    'Tournament Announcement',
                    'Match Preview',
                    'Match Report',
                    'Team Announcement',
                    'Important Notice',
                    'Sponsor Announcement',
                  ].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#090B0E] border border-white/10 text-sm"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <input
                required
                placeholder="Short Summary *"
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#090B0E] border border-white/10 text-sm"
              />
              <textarea
                required
                rows={5}
                placeholder="Full Article Content *"
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#090B0E] border border-white/10 text-sm"
              />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="text-xs text-slate-400"
              />
              <button type="submit" className="w-full py-3 rounded-xl bg-lime-400 text-black font-bold text-xs uppercase">
                Save Article
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        title="Delete Article"
        message="Are you sure you want to delete this news article?"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
};
