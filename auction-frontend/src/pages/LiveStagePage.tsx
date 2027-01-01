import React from 'react';
import { Clock, Gavel, Shield, Trophy, User, Users } from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import { formatMoney, getImageUrl } from '../lib/api';
import { TeamBadge } from '../components/TeamBadge';

export const LiveStagePage: React.FC = () => {
  const { state, loading, secondsLeft } = useAuction();

  if (loading || !state) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  const { settings, teams, players, bids, stats } = state;
  const currency = settings.currencySymbol || '₹';
  const current = settings.currentPlayer;
  const highest = settings.highestBidder;
  const recentSold = players.filter((p) => p.status === 'Sold').slice(-6).reverse();
  const currentCatRule = current
    ? (settings.categories || []).find((c) => c.name.toLowerCase() === current.category.toLowerCase())
    : null;
  const categoryMaxBid = currentCatRule?.maxBid && currentCatRule.maxBid > 0 ? currentCatRule.maxBid : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Players Sold</p>
          <p className="font-mono text-2xl font-extrabold text-emerald-700 mt-0.5">
            {stats.soldCount} <span className="text-sm text-slate-400 font-semibold">/ {stats.totalPlayers}</span>
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Remaining Pool</p>
          <p className="font-mono text-2xl font-extrabold text-slate-900 mt-0.5">{stats.upcomingCount}</p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Unsold</p>
          <p className="font-mono text-2xl font-extrabold text-amber-600 mt-0.5">{stats.unsoldCount}</p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Spent</p>
          <p className="font-mono text-2xl font-extrabold text-slate-900 mt-0.5">
            {formatMoney(stats.totalSpent, currency)}
          </p>
        </div>
      </div>

      {/* Main Live Stage */}
      {current ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Player Spotlight */}
          <div className="lg:col-span-2 rounded-2xl bg-slate-950 text-white p-6 sm:p-8 shadow-xl relative overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                  settings.status === 'Live'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
                {settings.status === 'Live' ? 'Live Bidding' : 'Bidding Paused'}
              </span>

              {settings.timerSeconds > 0 && settings.status === 'Live' && (
                <div
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-mono text-lg font-extrabold tabular-nums ${
                    secondsLeft <= 5 ? 'bg-rose-600 text-white animate-pulse' : 'bg-white/10 text-white'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  {secondsLeft}s
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
              <div className="w-44 h-44 sm:w-52 sm:h-52 rounded-2xl bg-slate-900 border-2 border-white/15 overflow-hidden flex items-center justify-center shrink-0">
                {current.photo ? (
                  <img
                    src={getImageUrl(current.photo)}
                    alt={current.fullName}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <User className="w-20 h-20 text-slate-700" />
                )}
              </div>

              <div className="flex-1 text-center sm:text-left space-y-4">
                <div>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-xs font-extrabold uppercase">
                      {current.position}
                    </span>
                    <span className="px-2.5 py-0.5 rounded bg-white/10 text-slate-200 text-xs font-bold uppercase">
                      {current.category}
                    </span>
                    {current.age && (
                      <span className="px-2.5 py-0.5 rounded bg-white/10 text-slate-200 text-xs font-bold">
                        Age {current.age}
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded bg-white/10 text-slate-300 font-mono text-xs font-bold">
                      Lot #{current.order}
                    </span>
                  </div>
                  <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
                    {current.fullName}
                  </h1>
                  <p className="text-sm text-slate-400 mt-1">
                    Base Price:{' '}
                    <span className="font-mono font-bold text-white">
                      {formatMoney(current.basePrice, currency)}
                    </span>
                    {categoryMaxBid > 0 && (
                      <>
                        {' '}• Max Bid:{' '}
                        <span className="font-mono font-bold text-amber-300">
                          {formatMoney(categoryMaxBid, currency)}
                        </span>
                      </>
                    )}
                  </p>
                </div>

                {/* Current Bid & Highest Bidder */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="rounded-xl bg-white/10 border border-white/10 p-4">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                      {highest ? 'Current Highest Bid' : 'Opening Bid'}
                    </p>
                    <p className="font-mono text-3xl sm:text-4xl font-extrabold text-amber-400 tabular-nums mt-1">
                      {formatMoney(settings.currentBid, currency)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white/10 border border-white/10 p-4 flex items-center gap-3">
                    {highest?.team ? (
                      <>
                        <TeamBadge team={highest.team} size="md" />
                        <div className="text-left min-w-0">
                          <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                            Leading Team
                          </p>
                          <p className="font-display text-xl font-extrabold uppercase truncate">
                            {highest.team.name}
                          </p>
                        </div>
                      </>
                    ) : (
                      <div className="text-left">
                        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                          Leading Team
                        </p>
                        <p className="text-sm font-semibold text-slate-300 mt-1">Waiting for opening bid...</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Live Bid History */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-extrabold uppercase text-slate-900 flex items-center gap-2">
                <Gavel className="w-4 h-4 text-emerald-600" /> Bid Feed
              </h2>
              <span className="text-xs font-semibold text-slate-400">{bids.length} bids</span>
            </div>

            {bids.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-10 text-slate-400">
                <Gavel className="w-8 h-8 mb-2 opacity-40" />
                <p className="text-xs font-medium">No bids placed yet for {current.fullName}.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {bids.map((b, i) => (
                  <div
                    key={b._id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border ${
                      i === 0
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-slate-50 border-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <TeamBadge team={b.auctionTeam?.team} size="xs" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {b.auctionTeam?.team?.name}
                        </p>
                        <p className="text-[10px] text-slate-500 uppercase">{b.placedBy}</p>
                      </div>
                    </div>
                    <span
                      className={`font-mono text-sm font-extrabold tabular-nums ${
                        i === 0 ? 'text-emerald-700' : 'text-slate-700'
                      }`}
                    >
                      {formatMoney(b.amount, currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Gavel className="w-7 h-7" />
          </div>
          <h1 className="font-display text-3xl font-extrabold uppercase text-slate-900">
            {settings.title || 'KPL Player Auction'}
          </h1>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {stats.totalPlayers === 0
              ? 'No players in the auction pool yet. Go to the Auctioneer console to import KPL teams & players.'
              : 'Waiting for the auctioneer to bring the next player onto the live block.'}
          </p>
        </div>
      )}

      {/* Team Purses Strip */}
      <div className="space-y-3">
        <h2 className="font-display text-xl font-extrabold uppercase text-slate-900 flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-600" /> Team Purses &amp; Squad Slots
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {teams.map((t) => (
            <div key={t._id} className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <TeamBadge team={t.team} size="sm" />
                  <div className="min-w-0">
                    <p className="font-display text-lg font-extrabold uppercase text-slate-900 truncate">
                      {t.team?.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      Mgr: {t.managerName || t.team?.coach || '—'}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-mono text-xs font-bold text-slate-700">
                  {t.squadCount}/{t.maxPlayers}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400">Remaining Purse</p>
                  <p className="font-mono text-base font-extrabold text-emerald-700 tabular-nums">
                    {formatMoney(t.remainingPurse, currency)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Max Bid Allowed</p>
                  <p className="font-mono text-base font-bold text-slate-800 tabular-nums">
                    {formatMoney(t.maxBidAllowed, currency)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Sales */}
      {recentSold.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-display text-xl font-extrabold uppercase text-slate-900 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" /> Recent Sold Players
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentSold.map((p) => (
              <div
                key={p._id}
                className="rounded-xl bg-white border border-slate-200 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center shrink-0">
                    {p.photo ? (
                      <img src={getImageUrl(p.photo)} alt={p.fullName} className="w-full h-full object-cover" />
                    ) : (
                      <Users className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{p.fullName}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {p.position} • {p.soldTo?.team?.shortName || 'Sold'}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-extrabold text-emerald-700 tabular-nums">
                  {formatMoney(p.soldPrice, currency)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
