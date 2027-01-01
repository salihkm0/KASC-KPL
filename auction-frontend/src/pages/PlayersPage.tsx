import React, { useMemo, useState } from 'react';
import { Search, User } from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import { formatMoney, getImageUrl } from '../lib/api';
import { TeamBadge } from '../components/TeamBadge';

export const PlayersPage: React.FC = () => {
  const { state, loading } = useAuction();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [posFilter, setPosFilter] = useState('ALL');

  const currency = state?.settings?.currencySymbol || '₹';

  const filtered = useMemo(() => {
    const list = state?.players || [];
    return list.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (posFilter !== 'ALL' && p.position !== posFilter) return false;
      if (search && !p.fullName.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [state?.players, statusFilter, posFilter, search]);

  if (loading || !state) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-64 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Auction Pool</p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-slate-900">
            Players ({filtered.length})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search player..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 rounded-lg bg-white border border-slate-200 text-sm w-48"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm"
          >
            <option value="ALL">All Status</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Live">Live</option>
            <option value="Sold">Sold</option>
            <option value="Unsold">Unsold</option>
          </select>
          <select
            value={posFilter}
            onChange={(e) => setPosFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm"
          >
            <option value="ALL">All Positions</option>
            <option value="FWD">FWD</option>
            <option value="MID">MID</option>
            <option value="DEF">DEF</option>
            <option value="GK">GK</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((p) => (
          <div key={p._id} className="rounded-xl bg-white border border-slate-200 p-4 flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-xl bg-slate-100 overflow-hidden flex items-center justify-center shrink-0">
              {p.photo ? (
                <img src={getImageUrl(p.photo)} alt={p.fullName} className="w-full h-full object-cover object-top" />
              ) : (
                <User className="w-6 h-6 text-slate-400" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-slate-900 truncate">{p.fullName}</p>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    p.status === 'Sold'
                      ? 'bg-emerald-50 text-emerald-700'
                      : p.status === 'Unsold'
                      ? 'bg-rose-50 text-rose-600'
                      : p.status === 'Live'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {p.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {p.position} • {p.category} • Base {formatMoney(p.basePrice, currency)}
              </p>

              {p.status === 'Sold' && p.soldTo?.team && (
                <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                    <TeamBadge team={p.soldTo.team} size="xs" />
                    {p.soldTo.team.shortName}
                  </span>
                  <span className="font-mono font-extrabold text-emerald-700">
                    {formatMoney(p.soldPrice, currency)}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
