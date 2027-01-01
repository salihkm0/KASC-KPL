import React from 'react';
import { User } from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import { formatMoney, getImageUrl } from '../lib/api';
import { TeamBadge } from '../components/TeamBadge';

export const TeamsPage: React.FC = () => {
  const { state, loading } = useAuction();
  const currency = state?.settings?.currencySymbol || '₹';

  if (loading || !state) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-64 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Franchises</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-slate-900">
          Teams &amp; Purses
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {state.teams.map((t) => (
          <div key={t._id} className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <TeamBadge team={t.team} size="md" />
                <div className="min-w-0">
                  <h2 className="font-display text-2xl font-extrabold uppercase text-slate-900 truncate">
                    {t.team?.name}
                  </h2>
                  <p className="text-xs text-slate-500">Manager: {t.managerName || t.team?.coach || '—'}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase text-slate-400">Remaining</p>
                <p className="font-mono text-xl font-extrabold text-emerald-700 tabular-nums">
                  {formatMoney(t.remainingPurse, currency)}
                </p>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                Squad: <strong>{t.squadCount}</strong> / {t.maxPlayers}
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                GK:{t.squad.filter((p) => p.position === 'GK').length} • DEF:
                {t.squad.filter((p) => p.position === 'DEF').length} • MID:
                {t.squad.filter((p) => p.position === 'MID').length} • FWD:
                {t.squad.filter((p) => p.position === 'FWD').length}
              </span>
              <span>
                Spent: <strong className="font-mono">{formatMoney(t.spent, currency)}</strong>
              </span>
              <span>
                Max Bid: <strong className="font-mono">{formatMoney(t.maxBidAllowed, currency)}</strong>
              </span>
            </div>

            <div className="p-4">
              {t.squad.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">No players bought yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {t.squad.map((p) => (
                    <div key={p._id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center shrink-0">
                          {p.photo ? (
                            <img src={getImageUrl(p.photo)} alt={p.fullName} className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{p.fullName}</p>
                          <p className="text-[11px] text-slate-500">
                            {p.position} • {p.category}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-sm font-extrabold text-emerald-700 tabular-nums">
                        {formatMoney(p.soldPrice, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
