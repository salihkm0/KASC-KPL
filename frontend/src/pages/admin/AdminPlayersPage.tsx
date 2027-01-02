import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, ArrowLeftRight, Camera, User } from 'lucide-react';
import { apiFetch, getImageUrl } from '../../lib/api';
import { Player, Team } from '../../types';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export const AdminPlayersPage: React.FC = () => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [search, setSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Player | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [transferPlayer, setTransferPlayer] = useState<Player | null>(null);
  const [transferTeamId, setTransferTeamId] = useState('');
  const [transferJersey, setTransferJersey] = useState('');
  const [transferError, setTransferError] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    team: '',
    jerseyNumber: '10',
    position: 'MID',
    dateOfBirth: '',
    phone: '',
    address: '',
    photo: '',
    age: '',
    isCaptain: false,
    isViceCaptain: false,
    ratings: {
      ovr: '80',
      pac: '78',
      sho: '75',
      pas: '77',
      dri: '76',
      def: '72',
      phy: '79',
    },
  });

  const load = () => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (teamFilter) params.set('team', teamFilter);
    apiFetch<Player[]>(`/admin/players?${params}`).then(setPlayers).catch(() => {});
  };

  useEffect(() => {
    apiFetch<Team[]>('/admin/teams').then(setTeams).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [search, teamFilter]);

  const openCreate = () => {
    setEditing(null);
    setPhotoFile(null);
    setPhotoPreview('');
    setError('');
    setForm({
      fullName: '',
      team: teams[0]?._id || '',
      jerseyNumber: '10',
      position: 'MID',
      dateOfBirth: '',
      phone: '',
      address: '',
      photo: '',
      age: '',
      isCaptain: false,
      isViceCaptain: false,
      ratings: { ovr: '80', pac: '78', sho: '75', pas: '77', dri: '76', def: '72', phy: '79' },
    });
    setModalOpen(true);
  };

  const openEdit = (p: Player) => {
    setEditing(p);
    setPhotoFile(null);
    setPhotoPreview(p.photo ? getImageUrl(p.photo) : '');
    setError('');
    setForm({
      fullName: p.fullName,
      team: p.team?._id || '',
      jerseyNumber: String(p.jerseyNumber),
      position: p.position,
      dateOfBirth: p.dateOfBirth ? p.dateOfBirth.split('T')[0] : '',
      phone: p.phone || '',
      address: p.address || '',
      photo: p.photo || '',
      age: p.age ? String(p.age) : '',
      isCaptain: p.isCaptain,
      isViceCaptain: p.isViceCaptain,
      ratings: {
        ovr: String(p.ratings?.ovr ?? 80),
        pac: String(p.ratings?.pac ?? 78),
        sho: String(p.ratings?.sho ?? 75),
        pas: String(p.ratings?.pas ?? 77),
        dri: String(p.ratings?.dri ?? 76),
        def: String(p.ratings?.def ?? 72),
        phy: String(p.ratings?.phy ?? 79),
      },
    });
    setModalOpen(true);
  };

  const handlePhotoSelect = (file: File | null) => {
    setPhotoFile(file);
    if (file) {
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'ratings') {
          const rObj = Object.fromEntries(
            Object.entries(v as Record<string, string>).map(([rk, rv]) => [rk, Number(rv) || 75])
          );
          fd.append('ratings', JSON.stringify(rObj));
        } else {
          fd.append(k, String(v));
        }
      });
      if (photoFile) fd.append('photo', photoFile);

      if (editing) {
        await apiFetch(`/admin/players/${editing._id}`, { method: 'PUT', body: fd });
      } else {
        await apiFetch('/admin/players', { method: 'POST', body: fd });
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await apiFetch(`/admin/players/${deleteId}`, { method: 'DELETE' });
    setDeleteId(null);
    load();
  };

  const openTransfer = (p: Player) => {
    setTransferPlayer(p);
    setTransferError('');
    const otherTeam = teams.find((t) => String(t._id) !== String(p.team?._id));
    setTransferTeamId(otherTeam?._id || '');
    setTransferJersey(String(p.jerseyNumber));
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferPlayer) return;
    setTransferError('');
    try {
      await apiFetch(`/admin/players/${transferPlayer._id}/transfer`, {
        method: 'POST',
        body: JSON.stringify({
          targetTeamId: transferTeamId,
          newJerseyNumber: transferJersey ? Number(transferJersey) : undefined,
        }),
      });
      setTransferPlayer(null);
      load();
    } catch (err: any) {
      setTransferError(err.message || 'Transfer failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Roster</p>
          <h1 className="font-display text-3xl font-extrabold uppercase text-slate-900">Player Management</h1>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider"
        >
          <Plus className="w-4 h-4" /> Add Player
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <input
          placeholder="Search player..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900"
        />
        <select
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900"
        >
          <option value="">All Teams</option>
          {teams.map((t) => (
            <option key={t._id} value={t._id}>{t.name}</option>
          ))}
        </select>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-2.5">
        {players.map((p) => (
          <div key={p._id} className="rounded-xl bg-white border border-slate-200 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                {p.photo ? (
                  <img src={getImageUrl(p.photo)} alt={p.fullName} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-5 h-5 text-slate-400" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm text-slate-900 truncate">
                  <span className="font-mono text-emerald-700 mr-1.5">#{p.jerseyNumber}</span>
                  {p.fullName}
                  {p.isCaptain && (
                    <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">C</span>
                  )}
                </p>
                <p className="text-xs text-slate-500">
                  {p.team?.name || '-'} • {p.position} • {p.stats?.goals ?? 0}G / {p.stats?.assists ?? 0}A
                </p>
              </div>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button
                onClick={() => openTransfer(p)}
                className="p-2 rounded-lg bg-emerald-50 text-emerald-700"
                title="Transfer Player"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
              <button onClick={() => openEdit(p)} className="p-2 rounded-lg bg-slate-100 text-slate-700">
                <Pencil className="w-4 h-4" />
              </button>
              <button onClick={() => setDeleteId(p._id)} className="p-2 rounded-lg bg-rose-50 text-rose-600">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block rounded-xl bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[540px]">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 bg-slate-50">
              <th className="py-3 px-4">Player</th>
              <th className="py-3 px-4">Team</th>
              <th className="py-3 px-4">Pos</th>
              <th className="py-3 px-4 text-center">G / A</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {players.map((p) => (
              <tr key={p._id} className="hover:bg-slate-50">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                      {p.photo ? (
                        <img src={getImageUrl(p.photo)} alt={p.fullName} className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                    <div>
                      <span className="font-mono text-emerald-700 font-bold mr-2">#{p.jerseyNumber}</span>
                      <span className="font-semibold text-slate-900">{p.fullName}</span>
                      {p.isCaptain && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">C</span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 text-slate-600">{p.team?.name || '-'}</td>
                <td className="py-3 px-4 text-slate-600">{p.position}</td>
                <td className="py-3 px-4 text-center font-mono text-slate-700">
                  {p.stats?.goals ?? 0} / {p.stats?.assists ?? 0}
                </td>
                <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                  <button
                    onClick={() => openTransfer(p)}
                    className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                    title="Transfer to another team"
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </button>
                  <button onClick={() => openEdit(p)} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteId(p._id)}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold uppercase text-slate-900">
                {editing ? 'Edit Player' : 'Add Player'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && <p className="text-xs text-rose-600">{error}</p>}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs text-slate-600 font-medium block mb-1">Full Name *</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="text-xs text-slate-600 font-medium block mb-1">Team *</label>
                  <select
                    required
                    value={form.team}
                    onChange={(e) => setForm({ ...form, team: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  >
                    {teams.map((t) => (
                      <option key={t._id} value={t._id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Jersey # *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={99}
                    value={form.jerseyNumber}
                    onChange={(e) => setForm({ ...form, jerseyNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Position *</label>
                  <select
                    value={form.position}
                    onChange={(e) => setForm({ ...form, position: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  >
                    <optgroup label="Goalkeeper">
                      <option value="GK">GK</option>
                    </optgroup>
                    <optgroup label="Defenders">
                      <option value="CB">CB</option>
                      <option value="LB">LB</option>
                      <option value="RB">RB</option>
                      <option value="LWB">LWB</option>
                      <option value="RWB">RWB</option>
                      <option value="DEF">DEF</option>
                    </optgroup>
                    <optgroup label="Midfielders">
                      <option value="DMF">DMF</option>
                      <option value="CMF">CMF</option>
                      <option value="AMF">AMF</option>
                      <option value="LMF">LMF</option>
                      <option value="RMF">RMF</option>
                      <option value="CDM">CDM</option>
                      <option value="CM">CM</option>
                      <option value="CAM">CAM</option>
                      <option value="LM">LM</option>
                      <option value="RM">RM</option>
                      <option value="MID">MID</option>
                    </optgroup>
                    <optgroup label="Forwards">
                      <option value="CF">CF</option>
                      <option value="SS">SS</option>
                      <option value="ST">ST</option>
                      <option value="LWF">LWF</option>
                      <option value="RWF">RWF</option>
                      <option value="LW">LW</option>
                      <option value="RW">RW</option>
                      <option value="FWD">FWD</option>
                    </optgroup>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-600 font-medium block mb-1">Age</label>
                  <input
                    type="number"
                    min={14}
                    max={60}
                    placeholder="e.g. 24"
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-600 font-medium block mb-1">Phone (Private)</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                />
              </div>
              {/* Player Card Ratings (OVR Auto-Calculated from 6 stats) */}
              <div className="pt-2 border-t border-slate-100">
                <label className="text-xs text-slate-700 font-bold uppercase tracking-wider block mb-2">
                  Player Card Ratings (1–99) • OVR Auto-Calculated
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {(['ovr', 'pac', 'sho', 'pas', 'dri', 'def', 'phy'] as const).map((statKey) => {
                    const isOvr = statKey === 'ovr';
                    const gkLabels: Record<string, string> = {
                      pac: 'DIV',
                      sho: 'HAN',
                      pas: 'KIC',
                      dri: 'REF',
                      def: 'SPE',
                      phy: 'POS',
                    };
                    const label = isOvr
                      ? 'OVR (Auto)'
                      : form.position === 'GK'
                      ? gkLabels[statKey]
                      : statKey;
                    return (
                      <div key={statKey}>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 text-center mb-1">
                          {label}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={99}
                          readOnly={isOvr}
                          value={form.ratings[statKey]}
                          onChange={(e) => {
                            if (isOvr) return;
                            const nextRatings = { ...form.ratings, [statKey]: e.target.value };
                            const sum = (['pac', 'sho', 'pas', 'dri', 'def', 'phy'] as const).reduce(
                              (acc, k) => acc + (Number(nextRatings[k]) || 0),
                              0
                            );
                            const autoOvr = Math.min(99, Math.max(1, Math.round(sum / 6)));
                            nextRatings.ovr = String(autoOvr);
                            setForm({ ...form, ratings: nextRatings });
                          }}
                          className={`w-full px-1.5 py-1.5 rounded-lg border text-xs font-mono font-bold text-center ${
                            isOvr
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-slate-50 border-slate-300 text-slate-900'
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs text-slate-600 font-medium block">Player Photo</label>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                    {photoPreview ? (
                      <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-7 h-7 text-slate-400" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer transition">
                      <Camera className="w-4 h-4 text-emerald-600" />
                      {photoFile ? photoFile.name : 'Upload Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handlePhotoSelect(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="url"
                      placeholder="Or paste image URL (https://...)"
                      value={form.photo}
                      onChange={(e) => {
                        setForm({ ...form, photo: e.target.value });
                        if (!photoFile) setPhotoPreview(e.target.value);
                      }}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900"
                    />
                  </div>
                </div>
              </div>
              <div className="flex gap-6 text-xs text-slate-700">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isCaptain}
                    onChange={(e) => setForm({ ...form, isCaptain: e.target.checked })}
                  />
                  Team Captain
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isViceCaptain}
                    onChange={(e) => setForm({ ...form, isViceCaptain: e.target.checked })}
                  />
                  Vice-Captain
                </label>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider"
              >
                {editing ? 'Update Player' : 'Add Player'}
              </button>
            </form>
          </div>
        </div>
      )}

      {transferPlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold uppercase text-slate-900 flex items-center gap-2">
                <ArrowLeftRight className="w-5 h-5 text-emerald-600" />
                Transfer Player
              </h2>
              <button onClick={() => setTransferPlayer(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <p className="font-bold text-slate-900 text-sm">{transferPlayer.fullName}</p>
              <p className="text-slate-500 mt-0.5">
                Current Team: <strong>{transferPlayer.team?.name}</strong> (#{transferPlayer.jerseyNumber})
              </p>
            </div>

            {transferError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {transferError}
              </div>
            )}

            <form onSubmit={handleTransfer} className="space-y-3.5">
              <div>
                <label className="text-xs text-slate-600 font-medium block mb-1">Transfer To Team *</label>
                <select
                  required
                  value={transferTeamId}
                  onChange={(e) => setTransferTeamId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
                >
                  {teams
                    .filter((t) => String(t._id) !== String(transferPlayer.team?._id))
                    .map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-600 font-medium block mb-1">
                  New Jersey # (optional)
                </label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={transferJersey}
                  onChange={(e) => setTransferJersey(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm font-mono text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTransferPlayer(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white uppercase tracking-wider"
                >
                  Confirm Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        title="Delete Player"
        message="Are you sure you want to remove this player from the league?"
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
};
