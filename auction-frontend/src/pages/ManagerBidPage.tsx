import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Clock, Gavel, LogOut, Shield, User } from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import { apiFetch, formatMoney, getImageUrl, getTierIncrement } from '../lib/api';
import { AuctionState } from '../types';
import { TeamBadge } from '../components/TeamBadge';
import { HammerCelebration } from '../components/HammerCelebration';

const MANAGER_TOKEN_KEY = 'kpl_auction_manager_token';
const MANAGER_TEAM_KEY = 'kpl_auction_manager_team_id';

export const ManagerBidPage: React.FC = () => {
  const { state, setStateDirect, secondsLeft } = useAuction();
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(MANAGER_TOKEN_KEY));
  const [myTeamId, setMyTeamId] = useState<string>(() => localStorage.getItem(MANAGER_TEAM_KEY) || '');

  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [pin, setPin] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [bidding, setBidding] = useState(false);
  const [customAmount, setCustomAmount] = useState('');

  const currency = state?.settings?.currencySymbol || '₹';
  const teams = state?.teams || [];
  const myTeam = teams.find((t) => t._id === myTeamId);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeamId || !pin) {
      toast.error('Select a team and enter your PIN');
      return;
    }
    setLoggingIn(true);
    try {
      const res = await apiFetch<{ token: string; manager: { auctionTeamId: string } }>('/auction/manager/login', {
        method: 'POST',
        body: JSON.stringify({ auctionTeamId: selectedTeamId, pin }),
      });
      localStorage.setItem(MANAGER_TOKEN_KEY, res.token);
      localStorage.setItem(MANAGER_TEAM_KEY, res.manager.auctionTeamId);
      setToken(res.token);
      setMyTeamId(res.manager.auctionTeamId);
      setPin('');
      toast.success('Logged in to Team Manager Dashboard');
    } catch (err: any) {
      toast.error(err.message || 'Login failed');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(MANAGER_TOKEN_KEY);
    localStorage.removeItem(MANAGER_TEAM_KEY);
    setToken(null);
    setMyTeamId('');
  };

  const placeBid = async (amount: number) => {
    if (bidding) return;
    setBidding(true);
    try {
      const next = await apiFetch<AuctionState>('/auction/manager/bid', {
        method: 'POST',
        tokenKey: MANAGER_TOKEN_KEY,
        body: JSON.stringify({ amount }),
      });
      setStateDirect(next);
      toast.success(`Bid placed: ${formatMoney(amount, currency)}`);
      setCustomAmount('');
    } catch (err: any) {
      toast.error(err.message || 'Bid failed');
      if (String(err.message || '').toLowerCase().includes('session')) {
        handleLogout();
      }
    } finally {
      setBidding(false);
    }
  };

  if (!token || !myTeam) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="text-center space-y-1">
            <div className="mx-auto w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
              <Shield className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-extrabold uppercase text-slate-900">
              Team Manager Login
            </h1>
            <p className="text-xs text-slate-500">
              Select your franchise and enter your Manager PIN to view your live auction dashboard.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Team</label>
              <select
                value={selectedTeamId}
                onChange={(e) => setSelectedTeamId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                required
              >
                <option value="">Choose your team...</option>
                {teams.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.team?.name} ({t.managerName || t.team?.coach || 'Manager'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Manager PIN</label>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter PIN (e.g. 1001)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm uppercase tracking-wider transition disabled:opacity-60"
            >
              {loggingIn ? 'Signing In...' : 'Open Manager Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const settings = state!.settings;
  const cfg = {
    allowManagerBidding: false,
    showRemainingPurse: true,
    showMaxBidAllowed: true,
    showLivePlayerDetails: true,
    showBoughtPlayers: true,
    showOtherTeamsPurse: true,
    ...(settings.managerDashboardConfig || {}),
  };

  const current = settings.currentPlayer;
  const highest = settings.highestBidder;
  const isLeading = highest?._id === myTeam._id;
  const isLive = settings.status === 'Live' && Boolean(current);
  const hasBid = Boolean(highest);
  const tierIncrement = getTierIncrement(settings.currentBid, settings.bidTiers);
  const minNextBid = hasBid ? settings.currentBid + tierIncrement : current?.basePrice || 0;
  const currentCatRule = current
    ? (settings.categories || []).find((c) => c.name.toLowerCase() === current.category.toLowerCase())
    : null;
  const categoryMaxBid = currentCatRule?.maxBid && currentCatRule.maxBid > 0 ? currentCatRule.maxBid : 0;
  const effectiveMaxBid = categoryMaxBid > 0 ? Math.min(myTeam.maxBidAllowed, categoryMaxBid) : myTeam.maxBidAllowed;
  const catMaxPerTeam =
    currentCatRule?.maxPlayersPerTeam && currentCatRule.maxPlayersPerTeam > 0
      ? currentCatRule.maxPlayersPerTeam
      : 0;
  const myCatCount = current
    ? myTeam.squad.filter((p) => p.category?.toLowerCase() === current.category.toLowerCase()).length
    : 0;
  const isCategoryLimitReached = catMaxPerTeam > 0 && myCatCount >= catMaxPerTeam;

  return (
    <div className="min-h-screen bg-slate-50">
      <HammerCelebration />
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/kasc-logo.jpg" alt="KPL" className="w-7 h-7 rounded-full object-cover" />
            <span className="font-display text-lg font-extrabold uppercase text-slate-900">
              KPL Manager Dashboard
            </span>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="text-xs font-bold uppercase text-emerald-700 hover:underline"
            >
              Live Stage ↗
            </a>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
        {/* My Team Purse & Budget Summary */}
        <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <TeamBadge team={myTeam.team} size="md" />
            <div>
              <h1 className="font-display text-2xl font-extrabold uppercase text-slate-900">
                {myTeam.team?.name}
              </h1>
              <p className="text-xs text-slate-500">
                Squad Slots: <strong>{myTeam.squadCount}/{myTeam.maxPlayers}</strong> • Spent:{' '}
                <strong className="font-mono">{formatMoney(myTeam.spent, currency)}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5">
            {cfg.showRemainingPurse && (
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase text-slate-400">Remaining Purse</p>
                <p className="font-mono text-xl font-extrabold text-emerald-700 tabular-nums">
                  {formatMoney(myTeam.remainingPurse, currency)}
                </p>
              </div>
            )}
            {cfg.showMaxBidAllowed && (
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase text-slate-400">Max Bid Allowed</p>
                <p className="font-mono text-xl font-extrabold text-slate-900 tabular-nums">
                  {formatMoney(myTeam.maxBidAllowed, currency)}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Live Player Details */}
        {cfg.showLivePlayerDetails && (
          current ? (
            <div className="rounded-2xl bg-slate-950 text-white p-5 sm:p-6 space-y-5 shadow-lg">
              <div className="flex items-center justify-between">
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                    isLive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {isLive ? 'Live on Block' : 'Paused'}
                </span>
                {settings.timerSeconds > 0 && isLive && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-amber-300">
                    <Clock className="w-4 h-4" /> {secondsLeft}s
                  </span>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                <div className="w-24 h-28 rounded-xl bg-slate-900 border border-white/15 overflow-hidden flex items-center justify-center shrink-0">
                  {current.photo ? (
                    <img src={getImageUrl(current.photo)} alt={current.fullName} className="w-full h-full object-cover object-top" />
                  ) : (
                    <User className="w-10 h-10 text-slate-600" />
                  )}
                </div>
                <div className="min-w-0 flex-1 text-center sm:text-left">
                  <p className="text-xs font-bold uppercase text-emerald-400">
                    {current.position} • {current.category} • Lot #{current.order}
                    {current.age ? ` • Age ${current.age}` : ''}
                  </p>
                  <h2 className="font-display text-3xl font-extrabold uppercase truncate">{current.fullName}</h2>
                  <p className="text-xs text-slate-400">
                    Base: {formatMoney(current.basePrice, currency)}
                    {categoryMaxBid > 0 ? ` • Max Cap: ${formatMoney(categoryMaxBid, currency)}` : ''}
                  </p>

                  {current.ratings && (
                    <div className="mt-2.5 flex flex-wrap justify-center sm:justify-start gap-2 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-extrabold">
                        OVR {current.ratings.ovr ?? 80}
                      </span>
                      {(
                        current.position === 'GK'
                          ? [
                              ['DIV', current.ratings.pac],
                              ['HAN', current.ratings.sho],
                              ['KIC', current.ratings.pas],
                              ['REF', current.ratings.dri],
                              ['SPE', current.ratings.def],
                              ['POS', current.ratings.phy],
                            ]
                          : [
                              ['PAC', current.ratings.pac],
                              ['SHO', current.ratings.sho],
                              ['PAS', current.ratings.pas],
                              ['DRI', current.ratings.dri],
                              ['DEF', current.ratings.def],
                              ['PHY', current.ratings.phy],
                            ]
                      ).map(([lbl, val]) => (
                        <span key={String(lbl)} className="px-2 py-0.5 rounded bg-white/10 text-slate-200">
                          {lbl} {val ?? 75}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-white/10 rounded-xl p-4">
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Current Bid</p>
                  <p className="font-mono text-2xl sm:text-3xl font-extrabold text-amber-400 tabular-nums">
                    {formatMoney(settings.currentBid, currency)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Highest Bidder</p>
                  <p className="font-display text-xl font-extrabold uppercase text-white truncate">
                    {highest?.team?.name || 'No Bids Yet'}
                  </p>
                </div>
              </div>

              {/* Bidding Controls (Only shown if Admin enables allowManagerBidding) */}
              {!cfg.allowManagerBidding ? (
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center text-xs font-semibold text-slate-300">
                  Bidding is controlled by the Auctioneer / Admin.
                </div>
              ) : isLeading ? (
                <div className="p-4 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-center text-sm font-bold text-emerald-200">
                  You currently hold the highest bid!
                </div>
              ) : !isLive ? (
                <div className="p-4 rounded-xl bg-white/5 text-center text-sm font-semibold text-slate-300">
                  Bidding is currently paused by the auctioneer.
                </div>
              ) : myTeam.slotsLeft <= 0 ? (
                <div className="p-4 rounded-xl bg-rose-500/20 text-center text-sm font-bold text-rose-200">
                  Your squad is full ({myTeam.maxPlayers}/{myTeam.maxPlayers}).
                </div>
              ) : isCategoryLimitReached ? (
                <div className="p-4 rounded-xl bg-rose-500/20 border border-rose-400/40 text-center text-sm font-bold text-rose-200">
                  Category limit reached: you already bought {myCatCount}/{catMaxPerTeam} {current.category} player(s).
                </div>
              ) : (
                <div className="space-y-3">
                  {!hasBid ? (
                    <button
                      onClick={() => placeBid(current.basePrice)}
                      disabled={bidding || current.basePrice > effectiveMaxBid}
                      className="w-full py-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-base uppercase tracking-wider flex items-center justify-center gap-2 transition disabled:opacity-40"
                    >
                      <Gavel className="w-5 h-5" />
                      Open Bid at {formatMoney(current.basePrice, currency)}
                    </button>
                  ) : (
                    <button
                      onClick={() => placeBid(minNextBid)}
                      disabled={bidding || minNextBid > effectiveMaxBid}
                      className="w-full py-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-base uppercase tracking-wider flex items-center justify-center gap-2 transition disabled:opacity-40"
                    >
                      <Gavel className="w-5 h-5" />
                      Bid +{formatMoney(tierIncrement, currency)} ({formatMoney(minNextBid, currency)})
                    </button>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const val = Number(customAmount);
                      if (val > 0) placeBid(val);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="number"
                      placeholder={`Custom bid (${currency})`}
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400"
                    />
                    <button
                      type="submit"
                      disabled={bidding || !customAmount}
                      className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm uppercase disabled:opacity-40"
                    >
                      Bid
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
              Waiting for the auctioneer to bring the next player onto the block.
            </div>
          )
        )}

        {/* Bought Players & Prices */}
        {cfg.showBoughtPlayers && (
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <h3 className="font-display text-lg font-extrabold uppercase text-slate-900">
              Bought Players ({myTeam.squadCount}/{myTeam.maxPlayers})
            </h3>
            {myTeam.squad.length === 0 ? (
              <p className="text-xs text-slate-400">No players bought yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {myTeam.squad.map((p) => (
                  <div key={p._id} className="py-2.5 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center shrink-0">
                        {p.photo ? (
                          <img src={getImageUrl(p.photo)} alt={p.fullName} className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{p.fullName}</p>
                        <p className="text-[11px] text-slate-400">
                          {p.position} • {p.category}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono font-bold text-emerald-700">
                      {formatMoney(p.soldPrice, currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Other Teams Purse Overview */}
        {cfg.showOtherTeamsPurse && (
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <h3 className="font-display text-lg font-extrabold uppercase text-slate-900">
              All Teams Purse &amp; Slots
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {teams.map((t) => (
                <div
                  key={t._id}
                  className={`p-3 rounded-xl border flex items-center justify-between ${
                    t._id === myTeam._id ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <TeamBadge team={t.team} size="xs" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{t.team?.name}</p>
                      <p className="text-[10px] text-slate-500">
                        Squad: {t.squadCount}/{t.maxPlayers}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xs font-extrabold text-emerald-700">
                      {formatMoney(t.remainingPurse, currency)}
                    </p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      Max: {formatMoney(t.maxBidAllowed, currency)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
