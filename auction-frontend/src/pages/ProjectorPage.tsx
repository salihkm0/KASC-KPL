import React from 'react';
import { Clock, Crown, Gavel, Hand, Shield, User } from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import { formatMoney, getImageUrl } from '../lib/api';
import { TeamBadge } from '../components/TeamBadge';
import { HammerCelebration } from '../components/HammerCelebration';

const DEFAULT_RATINGS_BY_POS: Record<string, { ovr: number; pac: number; sho: number; pas: number; dri: number; def: number; phy: number }> = {
  GK: { ovr: 84, pac: 78, sho: 62, pas: 79, dri: 74, def: 85, phy: 82 },
  DEF: { ovr: 82, pac: 79, sho: 65, pas: 76, dri: 73, def: 84, phy: 83 },
  MID: { ovr: 83, pac: 81, sho: 76, pas: 84, dri: 82, def: 72, phy: 78 },
  FWD: { ovr: 84, pac: 86, sho: 84, pas: 77, dri: 83, def: 58, phy: 79 },
};

export const ProjectorPage: React.FC = () => {
  const { state, loading, secondsLeft } = useAuction();

  if (loading || !state) {
    return (
      <div className="min-h-screen bg-[#0B0D11] flex items-center justify-center text-slate-400 text-lg font-bold">
        Loading Projector Screen...
      </div>
    );
  }

  const { settings, teams, bids, stats } = state;
  const currency = settings.currencySymbol || '₹';
  const current = settings.currentPlayer;
  const highest = settings.highestBidder;

  const nameParts = (current?.fullName || '').trim().split(/\s+/);
  const firstName = nameParts[0] || '';
  const restName = nameParts.slice(1).join(' ');

  const posGroup =
    current?.position === 'GK'
      ? 'GK'
      : ['DEF', 'CB', 'LB', 'RB', 'LWB', 'RWB'].includes(current?.position || '')
      ? 'DEF'
      : ['FWD', 'CF', 'SS', 'ST', 'LWF', 'RWF', 'LW', 'RW'].includes(current?.position || '')
      ? 'FWD'
      : 'MID';
  const fallbackRatings = DEFAULT_RATINGS_BY_POS[posGroup] || DEFAULT_RATINGS_BY_POS.MID;
  const r = {
    ovr: current?.ratings?.ovr ?? fallbackRatings.ovr,
    pac: current?.ratings?.pac ?? fallbackRatings.pac,
    sho: current?.ratings?.sho ?? fallbackRatings.sho,
    pas: current?.ratings?.pas ?? fallbackRatings.pas,
    dri: current?.ratings?.dri ?? fallbackRatings.dri,
    def: current?.ratings?.def ?? fallbackRatings.def,
    phy: current?.ratings?.phy ?? fallbackRatings.phy,
  };

  return (
    <div className="min-h-screen bg-[#0B0D11] text-white flex flex-col justify-between p-5 lg:p-7 select-none overflow-hidden">
      <HammerCelebration />

      {/* Top Projector Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3.5">
        <div className="flex items-center gap-3">
          <img
            src="/kasc-logo.jpg"
            alt="KASC"
            className="w-11 h-11 rounded-full object-cover border-2 border-amber-400"
          />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-amber-400">
              KASC Kalarandi • Season 04
            </p>
            <h1 className="font-display text-2xl font-extrabold uppercase tracking-wide">
              {settings.title || 'KPL Player Auction'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-1.5 rounded-xl bg-white/5 border border-white/10 text-sm font-bold">
            <span className="text-slate-400 mr-2">SOLD:</span>
            <span className="font-mono text-emerald-400">
              {stats.soldCount}/{stats.totalPlayers}
            </span>
          </div>
          {current && settings.timerSeconds > 0 && settings.status === 'Live' && (
            <div
              className={`px-5 py-1.5 rounded-xl font-mono text-2xl font-extrabold tabular-nums flex items-center gap-2 ${
                secondsLeft <= 5 ? 'bg-rose-600 text-white animate-pulse' : 'bg-amber-400 text-slate-950'
              }`}
            >
              <Clock className="w-5 h-5" />
              {secondsLeft}s
            </div>
          )}
        </div>
      </div>

      {/* Main Projector Stage */}
      {current ? (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 py-5 items-stretch">
          {/* LEFT: KPL Black & Gold Player Card (No Base Price inside card) */}
          <div className="lg:col-span-8 relative rounded-3xl overflow-hidden bg-[#12141A] border border-amber-400/25 shadow-[0_24px_70px_rgba(0,0,0,0.65)] flex flex-col md:flex-row">
            {/* Diagonal Gold & Charcoal Geometric Accents */}
            <div
              className="pointer-events-none absolute -top-16 -left-16 w-48 h-48 rotate-45 bg-gradient-to-br from-amber-400/80 via-amber-500/40 to-transparent"
            />
            <div
              className="pointer-events-none absolute -bottom-20 -right-12 w-72 h-72 rotate-45 bg-gradient-to-tl from-amber-400 via-amber-500/80 to-transparent opacity-90"
            />
            <div
              className="pointer-events-none absolute top-0 right-16 w-40 h-full -skew-x-12 bg-white/[0.025]"
            />

            {/* Card Left Info */}
            <div className="relative z-10 flex-1 p-7 lg:p-9 flex flex-col justify-between gap-5">
              {/* KPL Crown Header */}
              <div className="space-y-1.5">
                <div className="inline-flex flex-col items-center">
                  <Crown className="w-7 h-7 text-amber-400 fill-amber-400 mb-0.5" />
                  <span className="font-display text-5xl font-black italic tracking-tight leading-none text-white">
                    KPL
                  </span>
                </div>
                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-slate-300">
                  Kalarandi Premier League
                </p>
                <div className="w-52 h-[2px] bg-gradient-to-r from-amber-400 via-amber-300 to-transparent" />
              </div>

              {/* Player Name */}
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold uppercase tracking-wider">
                    {current.category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded bg-white/10 text-slate-300 font-mono text-[11px] font-bold">
                    Lot #{current.order}
                  </span>
                  {current.age && (
                    <span className="px-2.5 py-0.5 rounded bg-white/10 text-slate-300 text-[11px] font-bold">
                      Age {current.age}
                    </span>
                  )}
                </div>
                <h2 className="font-display text-5xl lg:text-6xl uppercase tracking-tight leading-[0.95]">
                  <span className="font-black text-white block">{firstName}</span>
                  {restName && <span className="font-light text-slate-200 block">{restName}</span>}
                </h2>
              </div>

              {/* Position + OVR Gold Pills */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border-2 border-amber-400/80 bg-black/40 text-white font-display text-xl font-bold uppercase tracking-wider">
                  {current.position === 'GK' ? (
                    <Hand className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Shield className="w-4 h-4 text-amber-400" />
                  )}
                  <span className="text-amber-400/60">|</span>
                  <span>{current.position}</span>
                </div>

                <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border-2 border-amber-400/80 bg-black/40 font-display text-xl font-extrabold uppercase tracking-wider">
                  <span className="text-amber-400">{r.ovr}</span>
                  <span className="text-white">OVR</span>
                </div>
              </div>

              {/* 2-Column FIFA Ratings Grid (GK uses DIV/HAN/KIC | REF/SPE/POS) */}
              <div className="inline-grid grid-cols-2 gap-x-8 pt-1 max-w-xs font-display text-2xl tracking-wide">
                <div className="space-y-1.5 pr-6 border-r border-amber-400/50">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-amber-400 tabular-nums w-7">{r.pac}</span>
                    <span className="text-slate-200 font-semibold">
                      {current.position === 'GK' ? 'DIV' : 'PAC'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-amber-400 tabular-nums w-7">{r.sho}</span>
                    <span className="text-slate-200 font-semibold">
                      {current.position === 'GK' ? 'HAN' : 'SHO'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-amber-400 tabular-nums w-7">{r.pas}</span>
                    <span className="text-slate-200 font-semibold">
                      {current.position === 'GK' ? 'KIC' : 'PAS'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 pl-2">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-amber-400 tabular-nums w-7">{r.dri}</span>
                    <span className="text-slate-200 font-semibold">
                      {current.position === 'GK' ? 'REF' : 'DRI'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-amber-400 tabular-nums w-7">{r.def}</span>
                    <span className="text-slate-200 font-semibold">
                      {current.position === 'GK' ? 'SPE' : 'DEF'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-amber-400 tabular-nums w-7">{r.phy}</span>
                    <span className="text-slate-200 font-semibold">
                      {current.position === 'GK' ? 'POS' : 'PHY'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card Right: Properly Framed & Padded Player Portrait */}
            <div className="relative z-10 md:w-[46%] p-6 lg:p-8 flex items-center justify-center">
              <div className="relative w-full max-w-[330px] aspect-[4/5] rounded-2xl overflow-hidden border-2 border-amber-400/40 bg-slate-900 shadow-[0_18px_45px_rgba(0,0,0,0.65)] flex items-center justify-center">
                {current.photo ? (
                  <img
                    src={getImageUrl(current.photo)}
                    alt={current.fullName}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <User className="w-32 h-32 text-slate-700" />
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent" />
              </div>
            </div>
          </div>

          {/* RIGHT: Live Bid Status & Bid History */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="rounded-3xl bg-[#12141A] border border-amber-400/30 p-6 space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                  {highest ? 'Current Highest Bid' : 'Opening Bid'}
                </p>
                <p className="font-mono text-5xl font-extrabold text-amber-400 tabular-nums mt-1">
                  {formatMoney(settings.currentBid, currency)}
                </p>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center gap-4">
                {highest?.team ? (
                  <>
                    <TeamBadge team={highest.team} size="lg" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                        Leading Franchise
                      </p>
                      <p className="font-display text-3xl font-extrabold uppercase truncate">
                        {highest.team.name}
                      </p>
                    </div>
                  </>
                ) : (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                      Leading Franchise
                    </p>
                    <p className="text-lg font-semibold text-slate-300 mt-0.5">Waiting for opening bid...</p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 rounded-3xl bg-[#12141A] border border-white/10 p-5 flex flex-col">
              <h3 className="font-display text-xl font-extrabold uppercase tracking-wide flex items-center gap-2 mb-3">
                <Gavel className="w-5 h-5 text-amber-400" /> Live Bid Feed
              </h3>
              {bids.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
                  No bids placed yet
                </div>
              ) : (
                <div className="space-y-2 overflow-y-auto max-h-[240px]">
                  {bids.slice(0, 6).map((b, idx) => (
                    <div
                      key={b._id}
                      className={`flex items-center justify-between p-3 rounded-xl border ${
                        idx === 0
                          ? 'bg-emerald-500/20 border-emerald-400/50'
                          : 'bg-white/5 border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TeamBadge team={b.auctionTeam?.team} size="xs" />
                        <span className="font-display text-base font-bold uppercase truncate">
                          {b.auctionTeam?.team?.name}
                        </span>
                      </div>
                      <span className="font-mono text-lg font-extrabold text-amber-300 tabular-nums">
                        {formatMoney(b.amount, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4">
          <Crown className="w-16 h-16 text-amber-400" />
          <h2 className="font-display text-5xl font-extrabold uppercase">
            {settings.title || 'KPL Player Auction'}
          </h2>
          <p className="text-lg text-slate-400">Next player coming onto the auction block shortly...</p>
        </div>
      )}

      {/* Bottom: All Team Purses Strip */}
      <div className="border-t border-white/10 pt-3.5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {teams.map((t) => (
            <div
              key={t._id}
              className={`rounded-2xl p-3 border ${
                highest?._id === t._id
                  ? 'bg-emerald-500/20 border-emerald-400'
                  : 'bg-[#12141A] border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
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
