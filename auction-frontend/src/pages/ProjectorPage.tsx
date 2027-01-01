import React from 'react';
import { Clock, Gavel, User } from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import { formatMoney, getImageUrl } from '../lib/api';
import { TeamBadge } from '../components/TeamBadge';
import { HammerCelebration } from '../components/HammerCelebration';

export const ProjectorPage: React.FC = () => {
  const { state, loading, secondsLeft } = useAuction();

  if (loading || !state) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-lg font-bold">
        Loading Projector Screen...
      </div>
    );
  }

  const { settings, teams, bids, stats } = state;
  const currency = settings.currencySymbol || '₹';
  const current = settings.currentPlayer;
  const highest = settings.highestBidder;
  const currentCatRule = current
    ? (settings.categories || []).find((c) => c.name.toLowerCase() === current.category.toLowerCase())
    : null;
  const categoryMaxBid = currentCatRule?.maxBid && currentCatRule.maxBid > 0 ? currentCatRule.maxBid : 0;

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-6 lg:p-8 select-none overflow-hidden">
      <HammerCelebration />

      {/* Top Projector Header */}
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3.5">
          <img
            src="/kasc-logo.jpg"
            alt="KASC"
            className="w-12 h-12 rounded-full object-cover border-2 border-amber-400"
          />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-emerald-400">
              KASC Kalarandi • Season 04
            </p>
            <h1 className="font-display text-2xl lg:text-3xl font-extrabold uppercase tracking-wide">
              {settings.title || 'KPL Player Auction'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm font-bold">
            <span className="text-slate-400 mr-2">SOLD:</span>
            <span className="font-mono text-emerald-400">
              {stats.soldCount}/{stats.totalPlayers}
            </span>
          </div>
          {current && settings.timerSeconds > 0 && settings.status === 'Live' && (
            <div
              className={`px-5 py-2 rounded-xl font-mono text-2xl font-extrabold tabular-nums flex items-center gap-2 ${
                secondsLeft <= 5 ? 'bg-rose-600 text-white animate-pulse' : 'bg-amber-400 text-slate-950'
              }`}
            >
              <Clock className="w-6 h-6" />
              {secondsLeft}s
            </div>
          )}
        </div>
      </div>

      {/* Main Projector Stage */}
      {current ? (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 py-6 items-center">
          {/* Player Photo + Full Details */}
          <div className="lg:col-span-8 flex flex-col md:flex-row items-center gap-8 bg-white/[0.04] border border-white/10 rounded-3xl p-6 lg:p-8">
            <div className="w-60 h-60 lg:w-72 lg:h-72 rounded-3xl bg-slate-900 border-2 border-white/15 overflow-hidden flex items-center justify-center shrink-0 shadow-2xl">
              {current.photo ? (
                <img
                  src={getImageUrl(current.photo)}
                  alt={current.fullName}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <User className="w-28 h-28 text-slate-700" />
              )}
            </div>

            <div className="flex-1 space-y-5 text-center md:text-left min-w-0">
              <div>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 mb-3">
                  <span className="px-3.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-display text-base font-extrabold uppercase tracking-wider">
                    {current.position}
                  </span>
                  <span className="px-3.5 py-1 rounded-lg bg-white/10 text-amber-300 font-display text-base font-extrabold uppercase tracking-wider">
                    {current.category}
                  </span>
                  {current.age && (
                    <span className="px-3.5 py-1 rounded-lg bg-white/10 text-slate-200 text-sm font-bold">
                      Age {current.age}
                    </span>
                  )}
                  <span className="px-3.5 py-1 rounded-lg bg-white/10 text-slate-300 font-mono text-sm font-bold">
                    Lot #{current.order}
                  </span>
                </div>
                <h2 className="font-display text-5xl lg:text-6xl font-extrabold uppercase tracking-tight leading-none truncate">
                  {current.fullName}
                </h2>
              </div>

              {/* Base Price & Max Cap */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 text-base text-slate-300">
                <div>
                  <span className="text-xs uppercase font-bold tracking-wider text-slate-400 block">Base Price</span>
                  <span className="font-mono text-2xl font-extrabold text-white">
                    {formatMoney(current.basePrice, currency)}
                  </span>
                </div>
                {categoryMaxBid > 0 && (
                  <div>
                    <span className="text-xs uppercase font-bold tracking-wider text-slate-400 block">Max Cap</span>
                    <span className="font-mono text-2xl font-extrabold text-amber-300">
                      {formatMoney(categoryMaxBid, currency)}
                    </span>
                  </div>
                )}
              </div>

              {/* Current Bid & Leading Team */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="rounded-2xl bg-slate-900 border border-amber-400/30 p-5">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    {highest ? 'Current Highest Bid' : 'Opening Bid'}
                  </p>
                  <p className="font-mono text-4xl lg:text-5xl font-extrabold text-amber-400 tabular-nums mt-1">
                    {formatMoney(settings.currentBid, currency)}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-900 border border-white/10 p-5 flex items-center gap-4">
                  {highest?.team ? (
                    <>
                      <TeamBadge team={highest.team} size="lg" />
                      <div className="min-w-0 text-left">
                        <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                          Leading Franchise
                        </p>
                        <p className="font-display text-2xl lg:text-3xl font-extrabold uppercase truncate">
                          {highest.team.name}
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="text-left">
                      <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                        Leading Franchise
                      </p>
                      <p className="text-lg font-semibold text-slate-300 mt-1">Waiting for bid...</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Live Bid Feed */}
          <div className="lg:col-span-4 rounded-3xl bg-white/[0.04] border border-white/10 p-6 h-full flex flex-col">
            <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide flex items-center gap-2 mb-4">
              <Gavel className="w-5 h-5 text-emerald-400" /> Live Bid History
            </h3>
            {bids.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
                No bids placed yet
              </div>
            ) : (
              <div className="space-y-2.5 overflow-y-auto max-h-[360px]">
                {bids.slice(0, 7).map((b, idx) => (
                  <div
                    key={b._id}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border ${
                      idx === 0
                        ? 'bg-emerald-500/20 border-emerald-400/50'
                        : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <TeamBadge team={b.auctionTeam?.team} size="sm" />
                      <span className="font-display text-lg font-bold uppercase truncate">
                        {b.auctionTeam?.team?.name}
                      </span>
                    </div>
                    <span className="font-mono text-xl font-extrabold text-amber-300 tabular-nums">
                      {formatMoney(b.amount, currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4">
          <Gavel className="w-16 h-16 text-emerald-400 opacity-80" />
          <h2 className="font-display text-5xl font-extrabold uppercase">
            {settings.title || 'KPL Player Auction'}
          </h2>
          <p className="text-lg text-slate-400">Next player coming onto the auction block shortly...</p>
        </div>
      )}

      {/* Bottom: All Team Purses Strip */}
      <div className="border-t border-white/10 pt-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {teams.map((t) => (
            <div
              key={t._id}
              className={`rounded-2xl p-3.5 border ${
                highest?._id === t._id
                  ? 'bg-emerald-500/20 border-emerald-400'
                  : 'bg-white/[0.04] border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <TeamBadge team={t.team} size="xs" />
                  <span className="font-display text-base font-extrabold uppercase truncate">
                    {t.team?.shortName}
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-slate-300">
                  {t.squadCount}/{t.maxPlayers}
                </span>
              </div>
              <p className="font-mono text-base font-extrabold text-emerald-400 tabular-nums">
                {formatMoney(t.remainingPurse, currency)}
              </p>
              <p className="text-[10px] text-slate-400">
                Max: <span className="font-mono">{formatMoney(t.maxBidAllowed, currency)}</span>
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
