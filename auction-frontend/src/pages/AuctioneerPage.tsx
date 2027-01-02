import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Gavel,
  GripVertical,
  LogOut,
  Pause,
  Pencil,
  Play,
  Plus,
  Projector,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
  User,
  XCircle,
} from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import { apiFetch, formatMoney, getImageUrl, getTierIncrement } from '../lib/api';
import { AuctionCategory, AuctionPlayer, AuctionState, AuctionTeam, BidTier, ManagerDashboardConfig } from '../types';
import { TeamBadge } from '../components/TeamBadge';
import { HammerCelebration } from '../components/HammerCelebration';

const ADMIN_TOKEN_KEY = 'kpl_auction_admin_token';

export const AuctioneerPage: React.FC = () => {
  const { state, setStateDirect, refreshState } = useAuction();
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(ADMIN_TOKEN_KEY));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState<'live' | 'players' | 'teams' | 'settings'>('live');
  const [busy, setBusy] = useState(false);

  // Live control helpers
  const [selectedPlayerId, setSelectedPlayerId] = useState('');
  const [bidIncrement, setBidIncrement] = useState<number>(1000);

  // Admin teams (with PINs)
  const [adminTeams, setAdminTeams] = useState<AuctionTeam[]>([]);

  // New player form
  const [newPlayer, setNewPlayer] = useState({
    fullName: '',
    position: 'MID',
    category: 'Category A',
    basePrice: '5000',
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  // Settings form
  const [settingsForm, setSettingsForm] = useState({
    title: '',
    currencySymbol: '₹',
    defaultPurse: '2000000',
    maxSquadSize: '7',
    defaultBasePrice: '5000',
    timerSeconds: '30',
    bidIncrements: '25000, 50000, 100000',
  });
  const [categoriesForm, setCategoriesForm] = useState<AuctionCategory[]>([]);
  const [bidTiersForm, setBidTiersForm] = useState<BidTier[]>([
    { upTo: 500000, increment: 25000 },
    { upTo: 1000000, increment: 50000 },
    { upTo: 0, increment: 100000 },
  ]);
  const [draggedCatIdx, setDraggedCatIdx] = useState<number | null>(null);
  const [syncCategoryPrices, setSyncCategoryPrices] = useState(true);
  const [managerCfg, setManagerCfg] = useState<ManagerDashboardConfig>({
    allowManagerBidding: false,
    showRemainingPurse: true,
    showMaxBidAllowed: true,
    showLivePlayerDetails: true,
    showBoughtPlayers: true,
    showOtherTeamsPurse: true,
  });

  const moveCategory = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= categoriesForm.length || fromIdx === toIdx) return;
    const next = [...categoriesForm];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setCategoriesForm(next.map((c, i) => ({ ...c, sortOrder: i + 1 })));
  };
  const [resetText, setResetText] = useState('');
  const [showResetModal, setShowResetModal] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<AuctionPlayer | null>(null);
  const [editPlayerForm, setEditPlayerForm] = useState({
    fullName: '',
    position: 'MID',
    category: 'Category A',
    basePrice: '5000',
    age: '',
    ovr: '80',
    pac: '78',
    sho: '75',
    pas: '77',
    dri: '76',
    def: '72',
    phy: '79',
  });

  const openEditPlayer = (p: AuctionPlayer) => {
    setEditingPlayer(p);
    setEditPlayerForm({
      fullName: p.fullName,
      position: p.position,
      category: p.category,
      basePrice: String(p.basePrice),
      age: p.age ? String(p.age) : '',
      ovr: String(p.ratings?.ovr ?? 80),
      pac: String(p.ratings?.pac ?? 78),
      sho: String(p.ratings?.sho ?? 75),
      pas: String(p.ratings?.pas ?? 77),
      dri: String(p.ratings?.dri ?? 76),
      def: String(p.ratings?.def ?? 72),
      phy: String(p.ratings?.phy ?? 79),
    });
  };

  const handleSaveEditPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlayer) return;
    setBusy(true);
    try {
      const next = await apiFetch<AuctionState>(`/auction/players/${editingPlayer._id}`, {
        method: 'PUT',
        tokenKey: ADMIN_TOKEN_KEY,
        body: JSON.stringify({
          fullName: editPlayerForm.fullName.trim(),
          position: editPlayerForm.position,
          category: editPlayerForm.category,
          basePrice: Number(editPlayerForm.basePrice) || 0,
          age: editPlayerForm.age ? Number(editPlayerForm.age) : undefined,
          ratings: {
            ovr: Number(editPlayerForm.ovr) || 80,
            pac: Number(editPlayerForm.pac) || 78,
            sho: Number(editPlayerForm.sho) || 75,
            pas: Number(editPlayerForm.pas) || 77,
            dri: Number(editPlayerForm.dri) || 76,
            def: Number(editPlayerForm.def) || 72,
            phy: Number(editPlayerForm.phy) || 79,
          },
        }),
      });
      setStateDirect(next);
      setEditingPlayer(null);
      toast.success('Player details & ratings updated');
    } catch (err: any) {
      toast.error(err.message || 'Update failed');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (state?.settings) {
      setSettingsForm({
        title: state.settings.title || 'KPL Season 04 Player Auction',
        currencySymbol: state.settings.currencySymbol || '₹',
        defaultPurse: String(state.settings.defaultPurse || 2000000),
        maxSquadSize: String(state.settings.maxSquadSize || 7),
        defaultBasePrice: String(state.settings.defaultBasePrice || 5000),
        timerSeconds: String(state.settings.timerSeconds ?? 30),
        bidIncrements: (state.settings.bidIncrements || [25000, 50000, 100000]).join(', '),
      });
      setCategoriesForm(
        state.settings.categories?.length
          ? state.settings.categories
          : [
              { name: 'Category A', basePrice: 7000, maxBid: 0, sortOrder: 1 },
              { name: 'Category B', basePrice: 5000, maxBid: 0, sortOrder: 2 },
              { name: 'Uncapped', basePrice: 3000, maxBid: 0, sortOrder: 3 },
              { name: 'Marquee', basePrice: 15000, maxBid: 0, sortOrder: 4 },
              { name: 'Icon', basePrice: 10000, maxBid: 0, sortOrder: 5 },
            ]
      );
      if (state.settings.bidIncrements?.length) {
        setBidIncrement(state.settings.bidIncrements[0]);
      }
      if (state.settings.managerDashboardConfig) {
        setManagerCfg(state.settings.managerDashboardConfig);
      }
      if (state.settings.bidTiers?.length) {
        setBidTiersForm(state.settings.bidTiers);
      }
    }
  }, [state?.settings?._id]);

  const loadAdminTeams = async () => {
    if (!token) return;
    try {
      const list = await apiFetch<AuctionTeam[]>('/auction/admin/teams', { tokenKey: ADMIN_TOKEN_KEY });
      setAdminTeams(list);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (token && tab === 'teams') {
      loadAdminTeams();
    }
  }, [token, tab]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch<{ token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem(ADMIN_TOKEN_KEY, res.token);
      setToken(res.token);
      toast.success('Auctioneer signed in');
    } catch (err: any) {
      toast.error(err.message || 'Invalid credentials');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken(null);
  };

  const runAction = async (endpoint: string, body?: any, successMsg?: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const next = await apiFetch<AuctionState & { message?: string }>(endpoint, {
        method: 'POST',
        tokenKey: ADMIN_TOKEN_KEY,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      if (next.settings && next.teams) {
        setStateDirect(next);
      } else {
        await refreshState();
      }
      toast.success(successMsg || next.message || 'Updated');
    } catch (err: any) {
      toast.error(err.message || 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayer.fullName.trim()) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('fullName', newPlayer.fullName.trim());
      fd.append('position', newPlayer.position);
      fd.append('category', newPlayer.category);
      fd.append('basePrice', newPlayer.basePrice);
      if (photoFile) fd.append('photo', photoFile);

      const next = await apiFetch<AuctionState>('/auction/players', {
        method: 'POST',
        tokenKey: ADMIN_TOKEN_KEY,
        body: fd,
      });
      setStateDirect(next);
      setNewPlayer({ ...newPlayer, fullName: '' });
      setPhotoFile(null);
      toast.success('Player added to auction pool');
    } catch (err: any) {
      toast.error(err.message || 'Failed to add player');
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePlayer = async (id: string) => {
    try {
      const next = await apiFetch<AuctionState>(`/auction/players/${id}`, {
        method: 'DELETE',
        tokenKey: ADMIN_TOKEN_KEY,
      });
      setStateDirect(next);
      toast.success('Player removed');
    } catch (err: any) {
      toast.error(err.message || 'Delete failed');
    }
  };

  const handleSaveTeam = async (t: AuctionTeam) => {
    try {
      const next = await apiFetch<AuctionState>(`/auction/teams/${t._id}`, {
        method: 'PUT',
        tokenKey: ADMIN_TOKEN_KEY,
        body: JSON.stringify({
          totalPurse: t.totalPurse,
          maxPlayers: t.maxPlayers,
          managerName: t.managerName,
          managerPin: t.managerPin,
        }),
      });
      setStateDirect(next);
      toast.success(`Saved ${t.team?.shortName}`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to update team');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const increments = settingsForm.bidIncrements
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => n > 0);
      const next = await apiFetch<AuctionState>('/auction/settings', {
        method: 'PUT',
        tokenKey: ADMIN_TOKEN_KEY,
        body: JSON.stringify({
          title: settingsForm.title,
          currencySymbol: settingsForm.currencySymbol,
          defaultPurse: Number(settingsForm.defaultPurse),
          maxSquadSize: Number(settingsForm.maxSquadSize),
          defaultBasePrice: Number(settingsForm.defaultBasePrice),
          timerSeconds: Number(settingsForm.timerSeconds),
          bidIncrements: increments,
          categories: categoriesForm,
          syncCategoryPrices,
          managerDashboardConfig: managerCfg,
          bidTiers: bidTiersForm,
        }),
      });
      setStateDirect(next);
      toast.success(
        syncCategoryPrices
          ? 'Settings saved & category base prices applied to upcoming players'
          : 'Auction settings saved'
      );
    } catch (err: any) {
      toast.error(err.message || 'Save failed');
    }
  };

  if (!token) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="text-center space-y-1">
            <h1 className="font-display text-2xl font-extrabold uppercase text-slate-900">
              Auctioneer Admin Login
            </h1>
            <p className="text-xs text-slate-500">Sign in with your KPL Admin email &amp; password.</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="email"
              placeholder="Admin Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              required
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm uppercase"
            >
              {busy ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!state) return null;

  const { settings, teams, players } = state;
  const currency = settings.currencySymbol || '₹';
  const current = settings.currentPlayer;
  const highest = settings.highestBidder;
  const upcomingPlayers = players.filter((p) => p.status === 'Upcoming' || p.status === 'Unsold');
  const increments = settings.bidIncrements?.length ? settings.bidIncrements : [1000, 2000, 5000, 10000];

  return (
    <div className="min-h-screen bg-slate-50">
      <HammerCelebration />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/kasc-logo.jpg" alt="KPL" className="w-10 h-10 rounded-full object-cover border border-slate-200" />
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Admin Control Room</p>
              <h1 className="font-display text-3xl font-extrabold uppercase text-slate-900">
                Auctioneer Console
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/projector"
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
            >
              <Projector className="w-3.5 h-3.5" /> Projector Screen
            </a>
            {(['live', 'players', 'teams', 'settings'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider ${
                tab === t ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {t}
            </button>
          ))}
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-rose-600"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* TAB: LIVE CONSOLE */}
      {tab === 'live' && (
        <div className="space-y-6">
          {/* Bring Player to Block */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <select
                value={selectedPlayerId}
                onChange={(e) => setSelectedPlayerId(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white min-w-[240px]"
              >
                <option value="">Auto: Next Upcoming Player</option>
                {upcomingPlayers.map((p) => (
                  <option key={p._id} value={p._id}>
                    #{p.order} {p.fullName} ({p.position} • {p.status})
                  </option>
                ))}
              </select>
              <button
                onClick={() =>
                  runAction('/auction/control/start-player', selectedPlayerId ? { playerId: selectedPlayerId } : {})
                }
                disabled={busy}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
              >
                <Play className="w-4 h-4" /> Bring Player Live
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {state.stats.unsoldCount > 0 && (
                <button
                  onClick={() => runAction('/auction/control/requeue-unsold')}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold uppercase text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Re-queue Unsold ({state.stats.unsoldCount})
                </button>
              )}
              <button
                onClick={() => runAction('/auction/import-kpl')}
                className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold uppercase flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Import KPL Teams &amp; Players
              </button>
              <button
                onClick={() => {
                  setResetText('');
                  setShowResetModal(true);
                }}
                className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold uppercase flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>
          </div>

          {/* Active Player Control */}
          {current && (
            <div className="rounded-2xl bg-slate-950 text-white p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl bg-slate-900 border border-white/15 overflow-hidden flex items-center justify-center">
                    {current.photo ? (
                      <img src={getImageUrl(current.photo)} alt={current.fullName} className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-7 h-7 text-slate-500" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-emerald-400">
                      {current.position} • {current.category}
                    </p>
                    <h2 className="font-display text-3xl font-extrabold uppercase">{current.fullName}</h2>
                    <p className="text-xs text-slate-400">
                      Current Bid:{' '}
                      <strong className="font-mono text-lg text-amber-400">
                        {formatMoney(settings.currentBid, currency)}
                      </strong>{' '}
                      • Leader: <strong>{highest?.team?.name || 'None'}</strong>
                    </p>
                  </div>
                </div>

                {/* Hammer Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  {settings.status === 'Live' ? (
                    <button
                      onClick={() => runAction('/auction/control/pause')}
                      className="px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold uppercase flex items-center gap-1.5"
                    >
                      <Pause className="w-4 h-4" /> Pause
                    </button>
                  ) : (
                    <button
                      onClick={() => runAction('/auction/control/resume')}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold uppercase flex items-center gap-1.5"
                    >
                      <Play className="w-4 h-4" /> Resume
                    </button>
                  )}
                  <button
                    onClick={() => runAction('/auction/control/undo-bid')}
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase flex items-center gap-1.5"
                  >
                    <Undo2 className="w-4 h-4" /> Undo Bid
                  </button>
                  <button
                    onClick={() => runAction('/auction/control/sold')}
                    disabled={!highest}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold uppercase flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <Gavel className="w-4 h-4" /> SOLD!
                  </button>
                  <button
                    onClick={() => runAction('/auction/control/unsold')}
                    className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold uppercase flex items-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" /> Unsold
                  </button>
                </div>
              </div>

              {/* Quick Bid for Any Team */}
              <div className="pt-4 border-t border-white/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Place Bid for Team
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded bg-amber-400/20 border border-amber-400/40 text-xs font-mono font-bold text-amber-300">
                      Auto Tier Increment: +{formatMoney(getTierIncrement(settings.currentBid, settings.bidTiers), currency)}
                    </span>
                    <button
                      onClick={() => setBidIncrement(getTierIncrement(settings.currentBid, settings.bidTiers))}
                      className="text-[11px] text-slate-400 hover:text-white underline"
                    >
                      Use Tier
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {teams.map((t) => {
                    const activeInc = getTierIncrement(settings.currentBid, settings.bidTiers);
                    const nextBid = highest ? settings.currentBid + activeInc : current.basePrice;
                    const catRule = (settings.categories || []).find(
                      (c) => c.name.toLowerCase() === current.category.toLowerCase()
                    );
                    const catMax = catRule?.maxBid && catRule.maxBid > 0 ? catRule.maxBid : 0;
                    const exceedsCatMax = catMax > 0 && nextBid > catMax;
                    const catMaxPlayers =
                      catRule?.maxPlayersPerTeam && catRule.maxPlayersPerTeam > 0
                        ? catRule.maxPlayersPerTeam
                        : 0;
                    const teamCatCount = t.squad.filter(
                      (p) => p.category?.toLowerCase() === current.category.toLowerCase()
                    ).length;
                    const catLimitReached = catMaxPlayers > 0 && teamCatCount >= catMaxPlayers;
                    const isLeader = highest?._id === t._id;
                    const disabled =
                      isLeader ||
                      nextBid > t.maxBidAllowed ||
                      exceedsCatMax ||
                      catLimitReached ||
                      t.slotsLeft <= 0 ||
                      busy;
                    return (
                      <button
                        key={t._id}
                        disabled={disabled}
                        onClick={() =>
                          runAction('/auction/control/bid', { auctionTeamId: t._id, amount: nextBid })
                        }
                        className={`p-3 rounded-xl border text-left transition ${
                          isLeader
                            ? 'bg-emerald-500/20 border-emerald-400 text-white'
                            : 'bg-white/10 border-white/10 hover:bg-white/20 text-white disabled:opacity-35'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <TeamBadge team={t.team} size="xs" />
                          <span className="font-display font-bold uppercase">{t.team?.shortName}</span>
                        </div>
                        <p className="font-mono text-xs font-bold text-amber-300">
                          {isLeader
                            ? 'LEADING'
                            : catLimitReached
                            ? `MAX (${teamCatCount}/${catMaxPlayers})`
                            : formatMoney(nextBid, currency)}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Rem: {formatMoney(t.remainingPurse, currency)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: PLAYERS */}
      {tab === 'players' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-extrabold uppercase text-slate-900">
                Sync &amp; Import
              </h2>
              <p className="text-xs text-slate-500">
                Import KPL squads into the auction, or sync sold players back to their KPL teams.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => runAction('/auction/import-kpl')}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold uppercase flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Import KPL Teams &amp; Players
              </button>
              <button
                onClick={() => runAction('/auction/control/sync-to-kpl')}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold uppercase flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Sync Sold Players to KPL
              </button>
            </div>
          </div>

          {/* Add New Player */}
          <form onSubmit={handleAddPlayer} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <h3 className="font-display text-lg font-extrabold uppercase text-slate-900">Add Auction Player</h3>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              <input
                type="text"
                placeholder="Player Full Name"
                value={newPlayer.fullName}
                onChange={(e) => setNewPlayer({ ...newPlayer, fullName: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                required
              />
              <select
                value={newPlayer.position}
                onChange={(e) => setNewPlayer({ ...newPlayer, position: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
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
              <select
                value={newPlayer.category}
                onChange={(e) => {
                  const catName = e.target.value;
                  const found = (settings.categories || []).find((c) => c.name === catName);
                  setNewPlayer({
                    ...newPlayer,
                    category: catName,
                    basePrice: found ? String(found.basePrice) : newPlayer.basePrice,
                  });
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {(settings.categories?.length ? settings.categories : [{ name: 'Category A', basePrice: 5000 }]).map(
                  (c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({formatMoney(c.basePrice, currency)})
                    </option>
                  )
                )}
              </select>
              <input
                type="number"
                placeholder="Base Price"
                value={newPlayer.basePrice}
                onChange={(e) => setNewPlayer({ ...newPlayer, basePrice: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                className="text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold uppercase inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Player
            </button>
          </form>

          {/* Players List (Category-wise) */}
          <div className="space-y-4">
            {Object.entries(
              players.reduce<Record<string, typeof players>>((acc, p) => {
                const key = p.category || 'Uncategorized';
                if (!acc[key]) acc[key] = [];
                acc[key].push(p);
                return acc;
              }, {})
            ).map(([catName, catPlayers]) => (
              <div key={catName} className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <span className="font-display text-base font-extrabold uppercase text-slate-900">
                    {catName} ({catPlayers.length})
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">
                    Base {formatMoney(catPlayers[0]?.basePrice || 0, currency)}
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {catPlayers.map((p) => (
                    <div key={p._id} className="p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-xs text-slate-400 w-6">#{p.order}</span>
                        <div className="w-9 h-9 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center shrink-0">
                          {p.photo ? (
                            <img src={getImageUrl(p.photo)} alt={p.fullName} className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{p.fullName}</p>
                          <p className="text-[11px] text-slate-500">
                            {p.position} • {p.category} • Base {formatMoney(p.basePrice, currency)}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        {(p.status === 'Upcoming' || p.status === 'Unsold') && (
                          <select
                            value={p.category}
                            onChange={async (e) => {
                              const catName = e.target.value;
                              const found = (settings.categories || []).find((c) => c.name === catName);
                              try {
                                const next = await apiFetch<AuctionState>(`/auction/players/${p._id}`, {
                                  method: 'PUT',
                                  tokenKey: ADMIN_TOKEN_KEY,
                                  body: JSON.stringify({
                                    category: catName,
                                    basePrice: found ? found.basePrice : p.basePrice,
                                  }),
                                });
                                setStateDirect(next);
                                toast.success(`Updated ${p.fullName} → ${catName}`);
                              } catch (err: any) {
                                toast.error(err.message || 'Update failed');
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                          >
                            {(settings.categories || []).map((c) => (
                              <option key={c.name} value={c.name}>
                                {c.name} ({formatMoney(c.basePrice, currency)})
                              </option>
                            ))}
                          </select>
                        )}
                        <span className="text-xs font-bold text-slate-700">
                          {p.status === 'Sold'
                            ? `${p.soldTo?.team?.shortName} (${formatMoney(p.soldPrice, currency)})`
                            : p.status}
                        </span>
                        <button
                          onClick={() => openEditPlayer(p)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                          title="Edit Player & Ratings"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeletePlayer(p._id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: TEAMS & PINS */}
      {tab === 'teams' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(adminTeams.length ? adminTeams : teams).map((t, idx) => (
            <div key={t._id} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
              <div className="flex items-center gap-3">
                <TeamBadge team={t.team} size="sm" />
                <h3 className="font-display text-xl font-extrabold uppercase text-slate-900">
                  {t.team?.name}
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-500 mb-1">Total Purse ({currency})</label>
                  <input
                    type="number"
                    value={t.totalPurse}
                    onChange={(e) => {
                      const next = [...(adminTeams.length ? adminTeams : teams)];
                      next[idx] = { ...t, totalPurse: Number(e.target.value) };
                      setAdminTeams(next);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-500 mb-1">Max Squad Size</label>
                  <input
                    type="number"
                    value={t.maxPlayers}
                    onChange={(e) => {
                      const next = [...(adminTeams.length ? adminTeams : teams)];
                      next[idx] = { ...t, maxPlayers: Number(e.target.value) };
                      setAdminTeams(next);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-500 mb-1">Manager Name</label>
                  <input
                    type="text"
                    value={t.managerName || ''}
                    onChange={(e) => {
                      const next = [...(adminTeams.length ? adminTeams : teams)];
                      next[idx] = { ...t, managerName: e.target.value };
                      setAdminTeams(next);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-500 mb-1">Manager PIN</label>
                  <input
                    type="text"
                    value={t.managerPin || ''}
                    placeholder="e.g. 1001"
                    onChange={(e) => {
                      const next = [...(adminTeams.length ? adminTeams : teams)];
                      next[idx] = { ...t, managerPin: e.target.value };
                      setAdminTeams(next);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                </div>
              </div>
              <button
                onClick={() => handleSaveTeam(t)}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold uppercase inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Save Team
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TAB: SETTINGS */}
      {tab === 'settings' && (
        <div className="space-y-6 max-w-2xl">
          <form onSubmit={handleSaveSettings} className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-xl font-extrabold uppercase text-slate-900">Auction Settings</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-500 mb-1">Auction Title</label>
                <input
                  type="text"
                  value={settingsForm.title}
                  onChange={(e) => setSettingsForm({ ...settingsForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">Currency Symbol</label>
                <input
                  type="text"
                  value={settingsForm.currencySymbol}
                  onChange={(e) => setSettingsForm({ ...settingsForm, currencySymbol: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">Default Purse</label>
                <input
                  type="number"
                  value={settingsForm.defaultPurse}
                  onChange={(e) => setSettingsForm({ ...settingsForm, defaultPurse: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">Max Squad Size</label>
                <input
                  type="number"
                  value={settingsForm.maxSquadSize}
                  onChange={(e) => setSettingsForm({ ...settingsForm, maxSquadSize: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">Default Base Price</label>
                <input
                  type="number"
                  value={settingsForm.defaultBasePrice}
                  onChange={(e) => setSettingsForm({ ...settingsForm, defaultBasePrice: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">Timer Seconds (0 = off)</label>
                <input
                  type="number"
                  value={settingsForm.timerSeconds}
                  onChange={(e) => setSettingsForm({ ...settingsForm, timerSeconds: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">Bid Increments (comma separated)</label>
                <input
                  type="text"
                  value={settingsForm.bidIncrements}
                  onChange={(e) => setSettingsForm({ ...settingsForm, bidIncrements: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            {/* Tiered Bid Increments */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-lg font-extrabold uppercase text-slate-900">
                    Tiered Bid Increments
                  </h3>
                  <p className="text-xs text-slate-500">
                    Set automatic bid step by price range (<span className="font-mono">0</span> = Above all other tiers).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBidTiersForm([...bidTiersForm, { upTo: 0, increment: 25000 }])}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold uppercase text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Tier
                </button>
              </div>
              <div className="space-y-2">
                <div className="grid grid-cols-12 gap-2 text-[10px] font-bold uppercase text-slate-400 px-1">
                  <span className="col-span-6">Up To ({currency}, 0 = Above All)</span>
                  <span className="col-span-5">Increment ({currency})</span>
                  <span className="col-span-1" />
                </div>
                {bidTiersForm.map((tier, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="number"
                      value={tier.upTo}
                      onChange={(e) => {
                        const next = [...bidTiersForm];
                        next[idx] = { ...tier, upTo: Number(e.target.value) };
                        setBidTiersForm(next);
                      }}
                      placeholder="0 = Above All"
                      className="col-span-6 px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                    <input
                      type="number"
                      value={tier.increment}
                      onChange={(e) => {
                        const next = [...bidTiersForm];
                        next[idx] = { ...tier, increment: Number(e.target.value) };
                        setBidTiersForm(next);
                      }}
                      placeholder="Increment"
                      className="col-span-5 px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setBidTiersForm(bidTiersForm.filter((_, i) => i !== idx))}
                      className="col-span-1 p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Categories & Base Prices */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-lg font-extrabold uppercase text-slate-900">
                    Categories &amp; Base Prices
                  </h3>
                  <p className="text-xs text-slate-500">Set the base price ({currency}) for each player category.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCategoriesForm([
                      ...categoriesForm,
                      {
                        name: 'New Category',
                        basePrice: 5000,
                        maxBid: 0,
                        maxPlayersPerTeam: 0,
                        sortOrder: categoriesForm.length + 1,
                      },
                    ])
                  }
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold uppercase text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Category
                </button>
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-12 gap-2 text-[10px] font-bold uppercase text-slate-400 px-1">
                  <span className="col-span-2">Order</span>
                  <span className="col-span-3">Category</span>
                  <span className="col-span-2">Base ({currency})</span>
                  <span className="col-span-2">Max Bid</span>
                  <span className="col-span-2">Max/Team</span>
                  <span className="col-span-1" />
                </div>
                {categoriesForm.map((cat, idx) => (
                  <div
                    key={idx}
                    draggable
                    onDragStart={() => setDraggedCatIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedCatIdx !== null) {
                        moveCategory(draggedCatIdx, idx);
                        setDraggedCatIdx(null);
                      }
                    }}
                    className={`grid grid-cols-12 gap-2 items-center rounded-xl p-1 transition ${
                      draggedCatIdx === idx ? 'opacity-50 bg-slate-100' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="col-span-2 flex items-center gap-1">
                      <span
                        className="cursor-grab text-slate-400 hover:text-slate-700 p-1"
                        title="Drag to reorder"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-600 w-4 text-center">
                        {idx + 1}
                      </span>
                      <div className="flex flex-col">
                        <button
                          type="button"
                          onClick={() => moveCategory(idx, idx - 1)}
                          disabled={idx === 0}
                          className="text-slate-400 hover:text-slate-800 disabled:opacity-25"
                          title="Move Up"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveCategory(idx, idx + 1)}
                          disabled={idx === categoriesForm.length - 1}
                          className="text-slate-400 hover:text-slate-800 disabled:opacity-25"
                          title="Move Down"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={cat.name}
                      onChange={(e) => {
                        const next = [...categoriesForm];
                        next[idx] = { ...cat, name: e.target.value };
                        setCategoriesForm(next);
                      }}
                      placeholder="Category"
                      className="col-span-3 px-2.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <input
                      type="number"
                      value={cat.basePrice}
                      onChange={(e) => {
                        const next = [...categoriesForm];
                        next[idx] = { ...cat, basePrice: Number(e.target.value) };
                        setCategoriesForm(next);
                      }}
                      placeholder="Base"
                      className="col-span-2 px-2 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                    <input
                      type="number"
                      value={cat.maxBid ?? 0}
                      onChange={(e) => {
                        const next = [...categoriesForm];
                        next[idx] = { ...cat, maxBid: Number(e.target.value) };
                        setCategoriesForm(next);
                      }}
                      placeholder="0=No Cap"
                      title="Max Bid (0 = No Limit)"
                      className="col-span-2 px-2 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                    <input
                      type="number"
                      value={cat.maxPlayersPerTeam ?? 0}
                      onChange={(e) => {
                        const next = [...categoriesForm];
                        next[idx] = { ...cat, maxPlayersPerTeam: Number(e.target.value) };
                        setCategoriesForm(next);
                      }}
                      placeholder="0=All"
                      title="Max Players Allowed Per Team (0 = Unlimited)"
                      className="col-span-2 px-2 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setCategoriesForm(
                          categoriesForm
                            .filter((_, i) => i !== idx)
                            .map((c, i) => ({ ...c, sortOrder: i + 1 }))
                        )
                      }
                      className="col-span-1 p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={syncCategoryPrices}
                  onChange={(e) => setSyncCategoryPrices(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Apply updated category base prices to all Upcoming &amp; Unsold players
              </label>
            </div>

            {/* Manager Dashboard Customization */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <div>
                <h3 className="font-display text-lg font-extrabold uppercase text-slate-900">
                  Manager Dashboard Customization
                </h3>
                <p className="text-xs text-slate-500">
                  Choose what Team Managers can see and do on <span className="font-mono">/manager</span>.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {(
                  [
                    ['showRemainingPurse', 'Show Remaining Purse'],
                    ['showMaxBidAllowed', 'Show Max Bid Allowed'],
                    ['showLivePlayerDetails', 'Show Live Player Details & Ratings'],
                    ['showBoughtPlayers', 'Show Bought Players & Prices'],
                    ['showOtherTeamsPurse', 'Show Other Teams Purse & Slots'],
                    ['allowManagerBidding', 'Allow Managers to Place Bids (Admin-only when off)'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={managerCfg[key]}
                      onChange={(e) => setManagerCfg({ ...managerCfg, [key]: e.target.checked })}
                      className="rounded border-slate-300"
                    />
                    <span className="font-semibold text-slate-700">{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold uppercase inline-flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Save Settings
            </button>
          </form>

          {/* Reset Auction */}
          <div className="rounded-2xl bg-white border border-rose-200 p-6 space-y-3">
            <h3 className="font-display text-lg font-extrabold uppercase text-rose-700">Reset Auction</h3>
            <p className="text-xs text-slate-600">
              Clears all sold/unsold statuses, bids, and team spending back to fresh state. Type{' '}
              <strong>RESET</strong> to confirm.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Type RESET"
                value={resetText}
                onChange={(e) => setResetText(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <button
                disabled={resetText !== 'RESET' || busy}
                onClick={async () => {
                  await runAction('/auction/control/reset');
                  setResetText('');
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold uppercase inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Auction
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Edit Player & Ratings Modal */}
      {editingPlayer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={() => setEditingPlayer(null)}
        >
          <form
            onSubmit={handleSaveEditPlayer}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display text-2xl font-extrabold uppercase text-slate-900">
              Edit Player Details
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="block font-bold text-slate-500 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editPlayerForm.fullName}
                  onChange={(e) => setEditPlayerForm({ ...editPlayerForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">Position</label>
                <select
                  value={editPlayerForm.position}
                  onChange={(e) => setEditPlayerForm({ ...editPlayerForm, position: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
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
                <label className="block font-bold text-slate-500 mb-1">Age</label>
                <input
                  type="number"
                  min={14}
                  max={60}
                  value={editPlayerForm.age}
                  onChange={(e) => setEditPlayerForm({ ...editPlayerForm, age: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">Category</label>
                <select
                  value={editPlayerForm.category}
                  onChange={(e) => {
                    const catName = e.target.value;
                    const found = (settings.categories || []).find((c) => c.name === catName);
                    setEditPlayerForm({
                      ...editPlayerForm,
                      category: catName,
                      basePrice: found ? String(found.basePrice) : editPlayerForm.basePrice,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {(settings.categories || []).map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-500 mb-1">Base Price ({currency})</label>
                <input
                  type="number"
                  value={editPlayerForm.basePrice}
                  onChange={(e) => setEditPlayerForm({ ...editPlayerForm, basePrice: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <label className="block text-xs font-bold uppercase text-slate-600 mb-2">
                Card Ratings (1–99) • OVR Auto-Calculated
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {(['ovr', 'pac', 'sho', 'pas', 'dri', 'def', 'phy'] as const).map((k) => {
                  const isOvr = k === 'ovr';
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
                    : editPlayerForm.position === 'GK'
                    ? gkLabels[k]
                    : k;
                  return (
                    <div key={k}>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 text-center mb-1">
                        {label}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        readOnly={isOvr}
                        value={editPlayerForm[k]}
                        onChange={(e) => {
                          if (isOvr) return;
                          const next = { ...editPlayerForm, [k]: e.target.value };
                          const sum = (['pac', 'sho', 'pas', 'dri', 'def', 'phy'] as const).reduce(
                            (acc, key) => acc + (Number(next[key]) || 0),
                            0
                          );
                          next.ovr = String(Math.min(99, Math.max(1, Math.round(sum / 6))));
                          setEditPlayerForm(next);
                        }}
                        className={`w-full px-1.5 py-1.5 rounded-lg border text-xs font-mono font-bold text-center ${
                          isOvr
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'border-slate-300 text-slate-900'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPlayer(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold uppercase text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold uppercase"
              >
                Save Player
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={() => setShowResetModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-2xl font-extrabold uppercase text-rose-700 flex items-center gap-2">
              <RotateCcw className="w-5 h-5" /> Reset Auction
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will clear all sold/unsold statuses, bid history, and team spending back to a fresh state. Type{' '}
              <strong className="text-slate-900">RESET</strong> below to confirm.
            </p>
            <input
              type="text"
              placeholder="Type RESET"
              value={resetText}
              onChange={(e) => setResetText(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              autoFocus
            />
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold uppercase text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resetText !== 'RESET' || busy}
                onClick={async () => {
                  await runAction('/auction/control/reset');
                  setResetText('');
                  setShowResetModal(false);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold uppercase disabled:opacity-40"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
