import React, { useEffect, useState } from 'react';
import { Check, X, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';

interface RegistrationItem {
  _id: string;
  type: 'team' | 'player' | 'volunteer';
  status: 'pending' | 'approved' | 'rejected';
  applicantName: string;
  email?: string;
  phone: string;
  teamName?: string;
  position?: string;
  volunteerRole?: string;
  notes?: string;
  createdAt: string;
}

export const AdminRegistrationsPage: React.FC = () => {
  const [items, setItems] = useState<RegistrationItem[]>([]);
  const [typeFilter, setTypeFilter] = useState('');

  const load = () => {
    const q = typeFilter ? `?type=${typeFilter}` : '';
    apiFetch<RegistrationItem[]>(`/registrations${q}`).then(setItems).catch(() => {});
  };

  useEffect(() => {
    load();
  }, [typeFilter]);

  const updateStatus = async (id: string, status: 'approved' | 'rejected') => {
    await apiFetch(`/registrations/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const remove = async (id: string) => {
    await apiFetch(`/registrations/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-lime-400">Applications</p>
          <h1 className="font-display text-4xl font-extrabold uppercase">Registration Management</h1>
        </div>
        <div className="flex gap-2">
          {['', 'player', 'team', 'volunteer'].map((t) => (
            <button
              key={t || 'all'}
              onClick={() => setTypeFilter(t)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase ${
                typeFilter === t ? 'bg-lime-400 text-black' : 'bg-[#11141B] text-slate-300 border border-white/10'
              }`}
            >
              {t || 'All'}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <div key={item._id} className="rounded-2xl bg-[#11141B] border border-white/10 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded bg-white/10 uppercase font-bold text-lime-400">{item.type}</span>
                <span
                  className={`px-2 py-0.5 rounded-full uppercase font-bold text-[10px] ${
                    item.status === 'approved'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : item.status === 'rejected'
                      ? 'bg-rose-500/20 text-rose-400'
                      : 'bg-amber-500/20 text-amber-400'
                  }`}
                >
                  {item.status}
                </span>
              </div>
              <h3 className="font-display text-xl font-bold uppercase">{item.applicantName}</h3>
              <p className="text-xs text-slate-400">
                {item.phone} {item.email && `• ${item.email}`}
                {item.teamName && ` • Club: ${item.teamName}`}
                {item.position && ` • Pos: ${item.position}`}
                {item.volunteerRole && ` • Role: ${item.volunteerRole}`}
              </p>
              {item.notes && <p className="text-xs text-slate-500">{item.notes}</p>}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => updateStatus(item._id, 'approved')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 text-xs font-bold"
              >
                <Check className="w-3.5 h-3.5" /> Approve
              </button>
              <button
                onClick={() => updateStatus(item._id, 'rejected')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 text-xs font-bold"
              >
                <X className="w-3.5 h-3.5" /> Reject
              </button>
              <button
                onClick={() => remove(item._id)}
                className="p-2 rounded-lg bg-rose-500/15 text-rose-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
