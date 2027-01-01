import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Clock, Gavel, LogOut, Shield, User } from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import { apiFetch, formatMoney, getImageUrl } from '../lib/api';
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
      toast.success('Logged in to Manager Bidding Console');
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
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="text-center space-y-1">
            <div className="mx-auto w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
              <Shield className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-extrabold uppercase text-slate-900">
              Team Manager Login
            </h1>
            <p className="text-xs text-slate-500">
              Select your franchise and enter your Manager PIN to place live bids.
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
              {loggingIn ? 'Signing In...' : 'Enter Bidding Room'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const settings = state!.settings;
  const current = settings.currentPlayer;
  const highest = settings.highestBidder;
  const isLeading = highest?._id === myTeam._id;
  const isLive = settings.status === 'Live' && Boolean(current);
  const increments = settings.bidIncrements?.length ? settings.bidIncrements : [1000, 2000, 5000, 10000];
  const hasBid = Boolean(highest);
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
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/kasc-logo.jpg" alt="KPL" className="w-7 h-7 rounded-full object-cover" />
            <span className="font-display text-lg font-extrabold uppercase text-slate-900">
              KPL Manager Console
            </span>
          </div>
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-bold uppercase text-emerald-700 hover:underline"
          >
            Live Stage ↗
          </a>
        </div>
      </header>
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
      {/* My Team Purse Header */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <TeamBadge team={myTeam.team} size="md" />
          <div>
            <h1 className="font-display text-2xl font-extrabold uppercase text-slate-900">
              {myTeam.team?.name}
            </h1>
            <p className="text-xs text-slate-500">
              Slots: <strong>{myTeam.squadCount}/{myTeam.maxPlayers}</strong> • Max Bid:{' '}
              <strong className="font-mono text-slate-900">{formatMoney(myTeam.maxBidAllowed, currency)}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase text-slate-400">Remaining Purse</p>
            <p className="font-mono text-xl font-extrabold text-emerald-700 tabular-nums">
              {formatMoney(myTeam.remainingPurse, currency)}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live Player Card + Bid Controls */}
      {current ? (
        <div className="rounded-2xl bg-slate-950 text-white p-5 sm:p-6 space-y-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                isLive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {isLive ? 'Bidding Open' : 'Paused'}
            </span>
            {settings.timerSeconds > 0 && isLive && (
              <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-amber-300">
                <Clock className="w-4 h-4" /> {secondsLeft}s
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-xl bg-slate-900 border border-white/15 overflow-hidden flex items-center justify-center shrink-0">
              {current.photo ? (
                <img src={getImageUrl(current.photo)} alt={current.fullName} className="w-full h-full object-cover" />
              ) : (
                <User className="w-8 h-8 text-slate-600" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase text-emerald-400">
                {current.position} • {current.category}
              </p>
              <h2 className="font-display text-3xl font-extrabold uppercase truncate">{current.fullName}</h2>
              <p className="text-xs text-slate-400">
                Base: {formatMoney(current.basePrice, currency)}
                {categoryMaxBid > 0 ? ` • Max Cap: ${formatMoney(categoryMaxBid, currency)}` : ''}
              </p>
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

          {/* Bid Action Buttons */}
          {isLeading ? (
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
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {increments.map((inc) => {
                    const target = settings.currentBid + inc;
                    const disabled = bidding || target > effectiveMaxBid;
                    return (
                      <button
                        key={inc}
                        onClick={() => placeBid(target)}
                        disabled={disabled}
                        className="py-3.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition disabled:opacity-35"
                      >
                        +{formatMoney(inc, currency)}
                        <span className="block text-[11px] font-mono opacity-80">
                          {formatMoney(target, currency)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Custom Bid */}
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
      )}

      {/* My Squad */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
        <h3 className="font-display text-lg font-extrabold uppercase text-slate-900">
          Your Squad ({myTeam.squadCount}/{myTeam.maxPlayers})
        </h3>
        {myTeam.squad.length === 0 ? (
          <p className="text-xs text-slate-400">No players bought yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {myTeam.squad.map((p) => (
              <div key={p._id} className="py-2 flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-900">
                  {p.fullName} <span className="text-xs text-slate-400">({p.position})</span>
                </span>
                <span className="font-mono font-bold text-emerald-700">{formatMoney(p.soldPrice, currency)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      </div>
    </div>
  );
};
