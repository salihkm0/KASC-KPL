import express from 'express';
import jwt from 'jsonwebtoken';
import AuctionSettings from '../models/AuctionSettings.js';
import AuctionTeam from '../models/AuctionTeam.js';
import AuctionPlayer from '../models/AuctionPlayer.js';
import AuctionBid from '../models/AuctionBid.js';
import Team from '../models/Team.js';
import Player from '../models/Player.js';
import { protect, authorize } from '../middleware/auth.js';
import { upload, saveUploadedImage } from '../middleware/upload.js';
import { emitAuctionUpdate } from '../socket/matchSocket.js';
import { clearPublicCache } from '../services/cacheService.js';

const router = express.Router();

const getOrCreateSettings = async () => {
  let settings = await AuctionSettings.findOne();
  if (!settings) {
    settings = await AuctionSettings.create({});
  }
  return settings;
};

const sortPlayersByCategory = (players, categories = []) => {
  const orderMap = new Map(
    categories.map((c, idx) => [
      String(c.name || '').toLowerCase(),
      c.sortOrder !== undefined ? Number(c.sortOrder) : idx + 1,
    ])
  );
  const getCatOrder = (cat) => {
    const key = String(cat || '').toLowerCase();
    if (orderMap.has(key)) return orderMap.get(key);
    return key === 'icon' ? 9999 : 500;
  };
  return [...players].sort((a, b) => {
    const diff = getCatOrder(a.category) - getCatOrder(b.category);
    if (diff !== 0) return diff;
    return (a.order || 0) - (b.order || 0);
  });
};

const buildAuctionState = async () => {
  const settings = await AuctionSettings.findOne()
    .populate({
      path: 'currentPlayer',
      populate: { path: 'soldTo', populate: { path: 'team', select: 'name shortName logo primaryColor' } },
    })
    .populate({
      path: 'highestBidder',
      populate: { path: 'team', select: 'name shortName logo primaryColor coach' },
    })
    .lean();

  const effectiveSettings = settings || (await getOrCreateSettings()).toObject();

  const [teams, rawPlayers, currentBids] = await Promise.all([
    AuctionTeam.find()
      .populate('team', 'name shortName slug logo primaryColor coach')
      .sort({ 'team.name': 1 })
      .lean(),
    AuctionPlayer.find()
      .populate({
        path: 'soldTo',
        populate: { path: 'team', select: 'name shortName logo primaryColor' },
      })
      .sort({ order: 1, createdAt: 1 })
      .lean(),
    effectiveSettings.currentPlayer?._id
      ? AuctionBid.find({ auctionPlayer: effectiveSettings.currentPlayer._id })
          .populate({
            path: 'auctionTeam',
            populate: { path: 'team', select: 'name shortName logo primaryColor' },
          })
          .sort({ createdAt: -1 })
          .limit(20)
          .lean()
      : [],
  ]);

  const sortedCategories = [...(effectiveSettings.categories || [])].sort(
    (a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)
  );
  effectiveSettings.categories = sortedCategories;
  const players = sortPlayersByCategory(rawPlayers, sortedCategories);

  const playersByTeam = new Map();
  for (const p of players) {
    if (p.status === 'Sold' && p.soldTo?._id) {
      const key = String(p.soldTo._id);
      if (!playersByTeam.has(key)) playersByTeam.set(key, []);
      playersByTeam.get(key).push(p);
    }
  }

  const enrichedTeams = teams.map((t) => {
    const squad = playersByTeam.get(String(t._id)) || [];
    const remainingPurse = Math.max(0, (t.totalPurse || 0) - (t.spent || 0));
    const slotsLeft = Math.max(0, (t.maxPlayers || effectiveSettings.maxSquadSize) - squad.length);
    const minReserve = Math.max(0, slotsLeft - 1) * (effectiveSettings.defaultBasePrice || 0);
    const maxBidAllowed = slotsLeft > 0 ? Math.max(0, remainingPurse - minReserve) : 0;

    return {
      ...t,
      squad,
      squadCount: squad.length,
      remainingPurse,
      slotsLeft,
      maxBidAllowed,
    };
  });

  const stats = {
    totalPlayers: players.length,
    upcomingCount: players.filter((p) => p.status === 'Upcoming').length,
    soldCount: players.filter((p) => p.status === 'Sold').length,
    unsoldCount: players.filter((p) => p.status === 'Unsold').length,
    totalSpent: enrichedTeams.reduce((sum, t) => sum + (t.spent || 0), 0),
  };

  return {
    settings: effectiveSettings,
    teams: enrichedTeams,
    players,
    bids: currentBids,
    stats,
  };
};

const broadcastState = async (req, eventName = 'auction_update', extra = {}) => {
  const io = req.app.get('io');
  const state = await buildAuctionState();
  emitAuctionUpdate(io, eventName, { ...state, ...extra });
  return state;
};

// Public: Full Live Auction State
router.get('/state', async (_req, res, next) => {
  try {
    const state = await buildAuctionState();
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Public: List Teams for Manager Login dropdown
router.get('/teams', async (_req, res, next) => {
  try {
    const state = await buildAuctionState();
    res.json(state.teams);
  } catch (err) {
    next(err);
  }
});

// Public: List Players with optional filters
router.get('/players', async (req, res, next) => {
  try {
    const { status, position, category, search } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (position) filter.position = position;
    if (category) filter.category = category;
    if (search) filter.fullName = { $regex: String(search), $options: 'i' };

    const players = await AuctionPlayer.find(filter)
      .populate({
        path: 'soldTo',
        populate: { path: 'team', select: 'name shortName logo primaryColor' },
      })
      .sort({ order: 1, createdAt: 1 })
      .lean();

    res.json(players);
  } catch (err) {
    next(err);
  }
});

// Manager Auth: Login with AuctionTeam ID + PIN
router.post('/manager/login', async (req, res, next) => {
  try {
    const { auctionTeamId, pin } = req.body;
    if (!auctionTeamId || !pin) {
      return res.status(400).json({ message: 'Team and PIN are required' });
    }

    const team = await AuctionTeam.findById(auctionTeamId)
      .select('+managerPin')
      .populate('team', 'name shortName logo primaryColor coach');

    if (!team) {
      return res.status(404).json({ message: 'Auction team not found' });
    }
    if (String(team.managerPin) !== String(pin).trim()) {
      return res.status(401).json({ message: 'Invalid manager PIN' });
    }

    const token = jwt.sign(
      {
        type: 'auction_manager',
        auctionTeamId: String(team._id),
        teamName: team.team?.name || 'Team',
      },
      process.env.JWT_SECRET,
      { expiresIn: '2d' }
    );

    res.json({
      token,
      manager: {
        auctionTeamId: String(team._id),
        managerName: team.managerName || team.team?.coach || 'Manager',
        team: team.team,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Manager Middleware
const protectManager = async (req, res, next) => {
  try {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Manager login required' });
    }
    const decoded = jwt.verify(auth.split(' ')[1], process.env.JWT_SECRET);
    if (decoded.type !== 'auction_manager' || !decoded.auctionTeamId) {
      return res.status(403).json({ message: 'Invalid manager session' });
    }
    req.managerTeamId = decoded.auctionTeamId;
    next();
  } catch {
    res.status(401).json({ message: 'Manager session expired. Please log in again.' });
  }
};

// Shared Bid Placement Helper
const placeBidForTeam = async ({ auctionTeamId, amount, placedBy }) => {
  const settings = await getOrCreateSettings();
  if (settings.status !== 'Live' || !settings.currentPlayer) {
    throw Object.assign(new Error('Auction is not currently live for bidding'), { status: 400 });
  }

  const player = await AuctionPlayer.findById(settings.currentPlayer);
  if (!player || player.status !== 'Live') {
    throw Object.assign(new Error('No active player on the auction block'), { status: 400 });
  }

  const team = await AuctionTeam.findById(auctionTeamId).populate('team', 'name shortName');
  if (!team) {
    throw Object.assign(new Error('Team not found'), { status: 404 });
  }

  if (settings.highestBidder && String(settings.highestBidder) === String(team._id)) {
    throw Object.assign(new Error(`${team.team?.shortName || 'Your team'} already holds the highest bid`), {
      status: 400,
    });
  }

  const bidAmount = Number(amount);
  const hasExistingBid = Boolean(settings.highestBidder);
  const getTierIncrement = (current) => {
    const tiers = settings.bidTiers?.length
      ? settings.bidTiers
      : [
          { upTo: 500000, increment: 25000 },
          { upTo: 1000000, increment: 50000 },
          { upTo: 0, increment: 100000 },
        ];
    const bounded = tiers.filter((t) => Number(t.upTo) > 0).sort((a, b) => a.upTo - b.upTo);
    for (const t of bounded) {
      if (current < Number(t.upTo)) return Number(t.increment);
    }
    const fallback = tiers.find((t) => Number(t.upTo) === 0) || bounded[bounded.length - 1];
    return Number(fallback?.increment || 25000);
  };
  const minValidBid = hasExistingBid
    ? settings.currentBid + getTierIncrement(settings.currentBid)
    : player.basePrice;
  if (Number.isNaN(bidAmount) || bidAmount < minValidBid) {
    throw Object.assign(
      new Error(`Bid must be at least ${settings.currencySymbol}${minValidBid.toLocaleString()}`),
      { status: 400 }
    );
  }

  const catRule = (settings.categories || []).find(
    (c) => String(c.name || '').toLowerCase() === String(player.category || '').toLowerCase()
  );
  if (catRule && Number(catRule.maxBid) > 0 && bidAmount > Number(catRule.maxBid)) {
    throw Object.assign(
      new Error(
        `Maximum bid for ${player.category} is ${settings.currencySymbol}${Number(catRule.maxBid).toLocaleString()}.`
      ),
      { status: 400 }
    );
  }

  if (catRule && Number(catRule.maxPlayersPerTeam) > 0) {
    const catCount = await AuctionPlayer.countDocuments({
      status: 'Sold',
      soldTo: team._id,
      category: player.category,
    });
    if (catCount >= Number(catRule.maxPlayersPerTeam)) {
      throw Object.assign(
        new Error(
          `${team.team?.shortName || 'Team'} already reached the ${player.category} limit (${catCount}/${catRule.maxPlayersPerTeam}).`
        ),
        { status: 400 }
      );
    }
  }

  const soldCount = await AuctionPlayer.countDocuments({ status: 'Sold', soldTo: team._id });
  const maxPlayers = team.maxPlayers || settings.maxSquadSize;
  const slotsLeft = maxPlayers - soldCount;
  if (slotsLeft <= 0) {
    throw Object.assign(new Error(`${team.team?.name || 'Team'} squad is already full (${maxPlayers} players)`), {
      status: 400,
    });
  }

  const remainingPurse = (team.totalPurse || 0) - (team.spent || 0);
  const minReserve = Math.max(0, slotsLeft - 1) * (settings.defaultBasePrice || 0);
  const maxBidAllowed = remainingPurse - minReserve;
  if (bidAmount > maxBidAllowed) {
    throw Object.assign(
      new Error(
        `Insufficient purse! Max allowed bid for ${team.team?.shortName || 'team'} is ${settings.currencySymbol}${Math.max(0, maxBidAllowed).toLocaleString()} (reserving base price for remaining slots).`
      ),
      { status: 400 }
    );
  }

  await AuctionBid.create({
    auctionPlayer: player._id,
    auctionTeam: team._id,
    amount: bidAmount,
    placedBy,
  });

  settings.currentBid = bidAmount;
  settings.highestBidder = team._id;
  if (settings.timerSeconds > 0) {
    settings.bidEndsAt = new Date(Date.now() + settings.timerSeconds * 1000);
  }
  await settings.save();

  return { team, bidAmount };
};

// Manager: Place Live Bid (only if allowManagerBidding is enabled by Admin)
router.post('/manager/bid', protectManager, async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    if (!settings.managerDashboardConfig?.allowManagerBidding) {
      return res.status(403).json({
        message: 'Bidding from manager portal is disabled. Only the Auctioneer/Admin can place bids.',
      });
    }
    const { amount } = req.body;
    const { team, bidAmount } = await placeBidForTeam({
      auctionTeamId: req.managerTeamId,
      amount,
      placedBy: 'manager',
    });
    const state = await broadcastState(req, 'auction_bid', {
      lastBid: { teamName: team.team?.name, shortName: team.team?.shortName, amount: bidAmount },
    });
    res.json(state);
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message });
    next(err);
  }
});

// ================= ADMIN / AUCTIONEER ROUTES =================
router.use(protect, authorize('super_admin', 'admin', 'match_official'));

// Admin: Get teams with PINs included
router.get('/admin/teams', async (_req, res, next) => {
  try {
    const teams = await AuctionTeam.find()
      .select('+managerPin')
      .populate('team', 'name shortName logo primaryColor coach')
      .lean();
    res.json(teams);
  } catch (err) {
    next(err);
  }
});

// Admin: Update Auction Settings (including Categories & Base Prices)
router.put('/settings', async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const {
      title,
      currencySymbol,
      defaultPurse,
      maxSquadSize,
      defaultBasePrice,
      bidIncrements,
      bidTiers,
      timerSeconds,
      categories,
      syncCategoryPrices,
      managerDashboardConfig,
    } = req.body;

    if (title !== undefined) settings.title = title;
    if (currencySymbol !== undefined) settings.currencySymbol = currencySymbol;
    if (defaultPurse !== undefined) settings.defaultPurse = Number(defaultPurse);
    if (maxSquadSize !== undefined) settings.maxSquadSize = Number(maxSquadSize);
    if (defaultBasePrice !== undefined) settings.defaultBasePrice = Number(defaultBasePrice);
    if (Array.isArray(bidIncrements)) settings.bidIncrements = bidIncrements.map(Number).filter((n) => n > 0);
    if (Array.isArray(bidTiers)) {
      settings.bidTiers = bidTiers
        .filter((t) => t && Number(t.increment) > 0)
        .map((t) => ({
          upTo: Math.max(0, Number(t.upTo) || 0),
          increment: Math.max(1, Number(t.increment)),
        }));
    }
    if (timerSeconds !== undefined) settings.timerSeconds = Number(timerSeconds);
    if (managerDashboardConfig && typeof managerDashboardConfig === 'object') {
      settings.managerDashboardConfig = {
        ...(settings.managerDashboardConfig?.toObject?.() || settings.managerDashboardConfig || {}),
        ...managerDashboardConfig,
      };
    }
    if (Array.isArray(categories)) {
      settings.categories = categories
        .filter((c) => c && String(c.name || '').trim())
        .map((c, idx) => ({
          name: String(c.name).trim(),
          basePrice: Math.max(0, Number(c.basePrice) || 0),
          maxBid: Math.max(0, Number(c.maxBid) || 0),
          maxPlayersPerTeam: Math.max(0, Number(c.maxPlayersPerTeam) || 0),
          sortOrder: c.sortOrder !== undefined ? Number(c.sortOrder) : idx + 1,
        }))
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }

    await settings.save();

    if (syncCategoryPrices && Array.isArray(settings.categories)) {
      for (const cat of settings.categories) {
        await AuctionPlayer.updateMany(
          { status: { $in: ['Upcoming', 'Unsold'] }, category: cat.name },
          { $set: { basePrice: cat.basePrice } }
        );
      }
    }

    const state = await broadcastState(req);
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Admin: Import KPL Teams & Players into Auction Pool
router.post('/import-kpl', async (_req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const [kplTeams, kplPlayers] = await Promise.all([
      Team.find({ isActive: true }).sort({ name: 1 }).lean(),
      Player.find({ isActive: true }).sort({ fullName: 1 }).lean(),
    ]);

    let teamsCreated = 0;
    for (let i = 0; i < kplTeams.length; i++) {
      const kt = kplTeams[i];
      const exists = await AuctionTeam.findOne({ team: kt._id });
      if (!exists) {
        await AuctionTeam.create({
          team: kt._id,
          totalPurse: settings.defaultPurse,
          maxPlayers: settings.maxSquadSize,
          managerName: kt.coach || `${kt.shortName} Manager`,
          managerPin: String(1001 + i),
        });
        teamsCreated++;
      }
    }

    let playersCreated = 0;
    const existingCount = await AuctionPlayer.countDocuments();
    const categoryPriceMap = new Map(
      (settings.categories || []).map((c) => [String(c.name).toLowerCase(), Number(c.basePrice)])
    );
    for (let i = 0; i < kplPlayers.length; i++) {
      const kp = kplPlayers[i];
      const exists = await AuctionPlayer.findOne({ player: kp._id });
      if (!exists) {
        const catName = kp.isCaptain ? 'Icon' : 'Category A';
        const catPrice = categoryPriceMap.get(catName.toLowerCase()) ?? settings.defaultBasePrice;
        await AuctionPlayer.create({
          player: kp._id,
          fullName: kp.fullName,
          photo: kp.photo || '',
          position: kp.position || 'MID',
          age: kp.age,
          category: catName,
          basePrice: catPrice,
          ...(kp.ratings ? { ratings: kp.ratings } : {}),
          status: 'Upcoming',
          order: existingCount + playersCreated + 1,
        });
        playersCreated++;
      }
    }

    const state = await broadcastState(_req);
    res.json({ message: `Imported ${teamsCreated} teams and ${playersCreated} players from KPL.`, ...state });
  } catch (err) {
    next(err);
  }
});

// Admin: Update Auction Team (purse, maxPlayers, managerName, managerPin)
router.put('/teams/:id', async (req, res, next) => {
  try {
    const team = await AuctionTeam.findById(req.params.id).select('+managerPin');
    if (!team) return res.status(404).json({ message: 'Auction team not found' });

    const { totalPurse, maxPlayers, managerName, managerPin } = req.body;
    if (totalPurse !== undefined) team.totalPurse = Number(totalPurse);
    if (maxPlayers !== undefined) team.maxPlayers = Number(maxPlayers);
    if (managerName !== undefined) team.managerName = managerName;
    if (managerPin !== undefined && String(managerPin).trim()) team.managerPin = String(managerPin).trim();

    await team.save();
    const state = await broadcastState(req);
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Admin: Create Auction Player
router.post('/players', upload.single('photo'), async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const { fullName, position, category, basePrice, age, ratings } = req.body;
    if (!fullName) return res.status(400).json({ message: 'Player name is required' });

    const photo = req.file ? await saveUploadedImage(req.file, 'kpl-auction') : '';
    const count = await AuctionPlayer.countDocuments();
    const parsedRatings = typeof ratings === 'string' ? JSON.parse(ratings) : ratings;

    await AuctionPlayer.create({
      fullName: String(fullName).trim(),
      photo,
      position: position || 'MID',
      category: category || 'Category A',
      basePrice: basePrice !== undefined ? Number(basePrice) : settings.defaultBasePrice,
      age: age ? Number(age) : undefined,
      ...(parsedRatings ? { ratings: parsedRatings } : {}),
      order: count + 1,
    });

    const state = await broadcastState(req);
    res.status(201).json(state);
  } catch (err) {
    next(err);
  }
});

// Admin: Update Auction Player
router.put('/players/:id', upload.single('photo'), async (req, res, next) => {
  try {
    const player = await AuctionPlayer.findById(req.params.id);
    if (!player) return res.status(404).json({ message: 'Auction player not found' });

    const { fullName, position, category, basePrice, age, status, ratings } = req.body;
    if (fullName !== undefined) player.fullName = String(fullName).trim();
    if (position !== undefined) player.position = position;
    if (category !== undefined) player.category = category;
    if (basePrice !== undefined) player.basePrice = Number(basePrice);
    if (age !== undefined) player.age = age ? Number(age) : undefined;
    if (status !== undefined && ['Upcoming', 'Unsold'].includes(status)) player.status = status;
    if (ratings !== undefined) {
      const parsedRatings = typeof ratings === 'string' ? JSON.parse(ratings) : ratings;
      player.ratings = { ...(player.ratings?.toObject?.() || player.ratings || {}), ...parsedRatings };
    }
    if (req.file) {
      player.photo = await saveUploadedImage(req.file, 'kpl-auction');
    }

    await player.save();
    const state = await broadcastState(req);
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Admin: Delete Auction Player
router.delete('/players/:id', async (req, res, next) => {
  try {
    const player = await AuctionPlayer.findById(req.params.id);
    if (!player) return res.status(404).json({ message: 'Auction player not found' });
    if (player.status === 'Live') {
      return res.status(400).json({ message: 'Cannot delete a player who is currently live on the block' });
    }
    if (player.status === 'Sold' && player.soldTo) {
      await AuctionTeam.updateOne(
        { _id: player.soldTo },
        { $inc: { spent: -(player.soldPrice || 0) } }
      );
    }
    await AuctionBid.deleteMany({ auctionPlayer: player._id });
    await player.deleteOne();

    const state = await broadcastState(req);
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Admin: Put a Player on the Live Block (specific playerId or next Upcoming)
router.post('/control/start-player', async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const { playerId } = req.body;

    // Reset any lingering Live player back to Upcoming
    await AuctionPlayer.updateMany({ status: 'Live' }, { $set: { status: 'Upcoming' } });

    let target = null;
    if (playerId) {
      target = await AuctionPlayer.findById(playerId);
    } else {
      const upcoming = await AuctionPlayer.find({ status: 'Upcoming' }).sort({ order: 1, createdAt: 1 });
      const ordered = sortPlayersByCategory(upcoming, settings.categories || []);
      target = ordered[0] || null;
    }

    if (!target) {
      return res.status(404).json({ message: 'No upcoming players left in the pool' });
    }

    if (target.status === 'Sold' && target.soldTo) {
      await AuctionTeam.updateOne({ _id: target.soldTo }, { $inc: { spent: -(target.soldPrice || 0) } });
      target.soldTo = null;
      target.soldPrice = 0;
    }

    await AuctionBid.deleteMany({ auctionPlayer: target._id });

    target.status = 'Live';
    await target.save();

    settings.status = 'Live';
    settings.currentPlayer = target._id;
    settings.currentBid = target.basePrice;
    settings.highestBidder = null;
    settings.bidEndsAt = settings.timerSeconds > 0 ? new Date(Date.now() + settings.timerSeconds * 1000) : null;
    await settings.save();

    const state = await broadcastState(req, 'auction_player_live');
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Admin: Place Bid on Behalf of Any Team
router.post('/control/bid', async (req, res, next) => {
  try {
    const { auctionTeamId, amount } = req.body;
    const { team, bidAmount } = await placeBidForTeam({
      auctionTeamId,
      amount,
      placedBy: 'auctioneer',
    });
    const state = await broadcastState(req, 'auction_bid', {
      lastBid: { teamName: team.team?.name, shortName: team.team?.shortName, amount: bidAmount },
    });
    res.json(state);
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message });
    next(err);
  }
});

// Admin: Undo Last Bid
router.post('/control/undo-bid', async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    if (!settings.currentPlayer) {
      return res.status(400).json({ message: 'No active player on the block' });
    }
    const player = await AuctionPlayer.findById(settings.currentPlayer);
    if (!player) return res.status(404).json({ message: 'Active player not found' });

    const lastBid = await AuctionBid.findOne({ auctionPlayer: player._id }).sort({ createdAt: -1 });
    if (!lastBid) {
      return res.status(400).json({ message: 'No bids to undo' });
    }

    await lastBid.deleteOne();
    const prevBid = await AuctionBid.findOne({ auctionPlayer: player._id }).sort({ createdAt: -1 });

    if (prevBid) {
      settings.currentBid = prevBid.amount;
      settings.highestBidder = prevBid.auctionTeam;
    } else {
      settings.currentBid = player.basePrice;
      settings.highestBidder = null;
    }
    if (settings.timerSeconds > 0) {
      settings.bidEndsAt = new Date(Date.now() + settings.timerSeconds * 1000);
    }
    await settings.save();

    const state = await broadcastState(req);
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Admin: Mark Current Player SOLD
router.post('/control/sold', async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    if (!settings.currentPlayer || !settings.highestBidder) {
      return res.status(400).json({ message: 'Cannot mark Sold without a winning bid' });
    }

    const [player, team] = await Promise.all([
      AuctionPlayer.findById(settings.currentPlayer),
      AuctionTeam.findById(settings.highestBidder).populate('team', 'name shortName logo primaryColor'),
    ]);

    if (!player || !team) {
      return res.status(404).json({ message: 'Active player or winning team not found' });
    }

    player.status = 'Sold';
    player.soldPrice = settings.currentBid;
    player.soldTo = team._id;
    await player.save();

    team.spent = (team.spent || 0) + settings.currentBid;
    await team.save();

    const soldPayload = {
      player: player.toObject(),
      team: team.toObject(),
      amount: settings.currentBid,
    };

    settings.status = 'Idle';
    settings.currentPlayer = null;
    settings.currentBid = 0;
    settings.highestBidder = null;
    settings.bidEndsAt = null;
    await settings.save();

    const state = await broadcastState(req, 'auction_sold', { soldEvent: soldPayload });
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Admin: Mark Current Player UNSOLD
router.post('/control/unsold', async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    if (!settings.currentPlayer) {
      return res.status(400).json({ message: 'No active player on the block' });
    }

    const player = await AuctionPlayer.findById(settings.currentPlayer);
    if (!player) return res.status(404).json({ message: 'Active player not found' });

    player.status = 'Unsold';
    player.soldPrice = 0;
    player.soldTo = null;
    await player.save();

    const unsoldPlayer = player.toObject();

    settings.status = 'Idle';
    settings.currentPlayer = null;
    settings.currentBid = 0;
    settings.highestBidder = null;
    settings.bidEndsAt = null;
    await settings.save();

    const state = await broadcastState(req, 'auction_unsold', { unsoldEvent: { player: unsoldPlayer } });
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Admin: Pause / Resume Live Auction
router.post('/control/pause', async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    settings.status = 'Paused';
    settings.bidEndsAt = null;
    await settings.save();
    const state = await broadcastState(req);
    res.json(state);
  } catch (err) {
    next(err);
  }
});

router.post('/control/resume', async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    if (!settings.currentPlayer) {
      return res.status(400).json({ message: 'No active player to resume' });
    }
    settings.status = 'Live';
    if (settings.timerSeconds > 0) {
      settings.bidEndsAt = new Date(Date.now() + settings.timerSeconds * 1000);
    }
    await settings.save();
    const state = await broadcastState(req);
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Admin: Re-queue all Unsold players back to Upcoming
router.post('/control/requeue-unsold', async (req, res, next) => {
  try {
    const result = await AuctionPlayer.updateMany({ status: 'Unsold' }, { $set: { status: 'Upcoming' } });
    const state = await broadcastState(req);
    res.json({ message: `Moved ${result.modifiedCount} unsold players back to Upcoming.`, ...state });
  } catch (err) {
    next(err);
  }
});

// Admin: Sync Sold Auction Players back to Main KPL Teams
router.post('/control/sync-to-kpl', async (_req, res, next) => {
  try {
    const soldPlayers = await AuctionPlayer.find({ status: 'Sold', player: { $ne: null }, soldTo: { $ne: null } })
      .populate('soldTo')
      .lean();

    let synced = 0;
    for (const ap of soldPlayers) {
      if (ap.soldTo?.team) {
        await Player.updateOne({ _id: ap.player }, { $set: { team: ap.soldTo.team } });
        synced++;
      }
    }
    clearPublicCache();
    res.json({ message: `Synced ${synced} sold players to their KPL teams.` });
  } catch (err) {
    next(err);
  }
});

// Admin: Reset Auction
router.post('/control/reset', async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    await Promise.all([
      AuctionBid.deleteMany({}),
      AuctionPlayer.updateMany({}, { $set: { status: 'Upcoming', soldPrice: 0, soldTo: null } }),
      AuctionTeam.updateMany({}, { $set: { spent: 0 } }),
    ]);

    settings.status = 'Idle';
    settings.currentPlayer = null;
    settings.currentBid = 0;
    settings.highestBidder = null;
    settings.bidEndsAt = null;
    await settings.save();

    const state = await broadcastState(req);
    res.json({ message: 'Auction reset to fresh state.', ...state });
  } catch (err) {
    next(err);
  }
});

export default router;
