import express from 'express';
import Player from '../models/Player.js';
import AuctionPlayer from '../models/AuctionPlayer.js';
import Team from '../models/Team.js';
import PlayerStatistics from '../models/PlayerStatistics.js';
import { protect, authorize } from '../middleware/auth.js';
import { upload, saveUploadedImage } from '../middleware/upload.js';
import { logAudit } from '../services/auditService.js';
import { recalculatePlayerStats } from '../services/statsService.js';
import { clearPublicCache } from '../services/cacheService.js';

const router = express.Router();

const slugify = (text) =>
  `${text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

const computeAge = (dob) => {
  if (!dob) return undefined;
  const diff = Date.now() - new Date(dob).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
};

router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const { team, search } = req.query;
    const filter = {};
    if (team) filter.team = team;
    if (search) filter.fullName = { $regex: search, $options: 'i' };

    const [players, stats] = await Promise.all([
      Player.find(filter)
        .select('+phone +address')
        .populate('team', 'name shortName')
        .sort({ fullName: 1 })
        .lean(),
      PlayerStatistics.find().lean(),
    ]);

    const statMap = new Map(stats.map((s) => [String(s.player), s]));
    res.json(
      players.map((p) => ({
        ...p,
        stats: statMap.get(String(p._id)) || {
          appearances: 0,
          goals: 0,
          assists: 0,
          yellowCards: 0,
          redCards: 0,
          cleanSheets: 0,
        },
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize('super_admin', 'admin'), upload.single('photo'), async (req, res, next) => {
  try {
    const { fullName, dateOfBirth, phone, team, jerseyNumber, position, address, isCaptain, isViceCaptain } = req.body;

    // Prevent duplicate player registration (same phone or same name in team)
    if (phone) {
      const existingPhone = await Player.findOne({ phone: phone.trim() }).select('+phone');
      if (existingPhone) {
        return res.status(409).json({ message: 'A player with this phone number is already registered' });
      }
    }
    const existingNameInTeam = await Player.findOne({
      team,
      fullName: { $regex: `^${fullName.trim()}$`, $options: 'i' },
    });
    if (existingNameInTeam) {
      return res.status(409).json({ message: 'A player with this name is already registered in this team' });
    }

    const photoUrl = req.file ? await saveUploadedImage(req.file, 'kpl-players') : req.body.photo || '';
    const captainBool = isCaptain === 'true' || isCaptain === true;
    const viceBool = isViceCaptain === 'true' || isViceCaptain === true;
    const parsedRatings =
      typeof req.body.ratings === 'string' ? JSON.parse(req.body.ratings) : req.body.ratings;

    const player = await Player.create({
      fullName,
      slug: slugify(fullName),
      dateOfBirth: dateOfBirth || undefined,
      age: dateOfBirth ? computeAge(dateOfBirth) : req.body.age ? Number(req.body.age) : undefined,
      phone,
      address,
      photo: photoUrl,
      team,
      jerseyNumber: Number(jerseyNumber),
      ...(parsedRatings ? { ratings: parsedRatings } : {}),
      position,
      isCaptain: captainBool,
      isViceCaptain: viceBool,
    });

    if (captainBool) {
      await Player.updateMany({ team, _id: { $ne: player._id } }, { isCaptain: false });
      await Team.findByIdAndUpdate(team, { captain: player._id });
    }

    await recalculatePlayerStats();
    clearPublicCache();
    await logAudit(req, {
      action: 'CREATE_PLAYER',
      entity: 'Player',
      entityId: player._id,
      details: `Registered player ${player.fullName} (#${player.jerseyNumber})`,
    });

    res.status(201).json(player);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authorize('super_admin', 'admin'), upload.single('photo'), async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (req.file) {
      updates.photo = await saveUploadedImage(req.file, 'kpl-players');
    }
    if (updates.dateOfBirth) {
      updates.age = computeAge(updates.dateOfBirth);
    } else if (updates.age) {
      updates.age = Number(updates.age);
    }
    if (updates.jerseyNumber) updates.jerseyNumber = Number(updates.jerseyNumber);
    if (updates.isCaptain !== undefined) {
      updates.isCaptain = updates.isCaptain === 'true' || updates.isCaptain === true;
    }
    if (updates.isViceCaptain !== undefined) {
      updates.isViceCaptain = updates.isViceCaptain === 'true' || updates.isViceCaptain === true;
    }
    if (typeof updates.ratings === 'string') {
      updates.ratings = JSON.parse(updates.ratings);
    }

    const player = await Player.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!player) return res.status(404).json({ message: 'Player not found' });

    // Sync updated player details & ratings to linked AuctionPlayer (if imported)
    await AuctionPlayer.updateMany(
      { player: player._id },
      {
        $set: {
          fullName: player.fullName,
          photo: player.photo,
          position: player.position,
          ...(player.age !== undefined ? { age: player.age } : {}),
          ...(player.ratings ? { ratings: player.ratings } : {}),
        },
      }
    );

    if (player.isCaptain) {
      await Player.updateMany({ team: player.team, _id: { $ne: player._id } }, { isCaptain: false });
      await Team.findByIdAndUpdate(player.team, { captain: player._id });
    }

    await recalculatePlayerStats();
    clearPublicCache();
    await logAudit(req, {
      action: 'UPDATE_PLAYER',
      entity: 'Player',
      entityId: player._id,
      details: `Updated player ${player.fullName}`,
    });

    res.json(player);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize('super_admin', 'admin'), async (req, res, next) => {
  try {
    const player = await Player.findByIdAndDelete(req.params.id);
    if (!player) return res.status(404).json({ message: 'Player not found' });
    await PlayerStatistics.deleteOne({ player: player._id });
    await logAudit(req, {
      action: 'DELETE_PLAYER',
      entity: 'Player',
      entityId: player._id,
      details: `Deleted player ${player.fullName}`,
    });
    res.json({ message: 'Player deleted' });
  } catch (err) {
    next(err);
  }
});

// Transfer a player to another team
router.post('/:id/transfer', authorize('super_admin', 'admin'), async (req, res, next) => {
  try {
    const { targetTeamId, newJerseyNumber } = req.body;
    if (!targetTeamId) {
      return res.status(400).json({ message: 'Target team is required' });
    }

    const [player, targetTeam] = await Promise.all([
      Player.findById(req.params.id).populate('team', 'name shortName'),
      Team.findById(targetTeamId),
    ]);

    if (!player) return res.status(404).json({ message: 'Player not found' });
    if (!targetTeam) return res.status(404).json({ message: 'Target team not found' });

    const oldTeamId = String(player.team?._id || player.team);
    if (oldTeamId === String(targetTeam._id)) {
      return res.status(400).json({ message: 'Player is already in this team' });
    }

    // Determine jersey number in target team
    let finalJersey = newJerseyNumber ? Number(newJerseyNumber) : player.jerseyNumber;
    const existingWithJersey = await Player.findOne({
      team: targetTeam._id,
      jerseyNumber: finalJersey,
    });

    if (existingWithJersey) {
      if (newJerseyNumber) {
        return res.status(409).json({
          message: `Jersey #${finalJersey} is already taken by ${existingWithJersey.fullName} in ${targetTeam.name}`,
        });
      }
      // Auto-find next available jersey number if user didn't specify one
      const used = new Set(
        (await Player.find({ team: targetTeam._id }).select('jerseyNumber').lean()).map(
          (p) => p.jerseyNumber
        )
      );
      let candidate = 1;
      while (used.has(candidate) && candidate <= 99) candidate++;
      finalJersey = candidate;
    }

    const oldTeamName = player.team?.name || 'Previous Team';

    if (player.isCaptain) {
      await Team.findByIdAndUpdate(oldTeamId, { captain: null });
    }

    player.team = targetTeam._id;
    player.jerseyNumber = finalJersey;
    player.isCaptain = false;
    player.isViceCaptain = false;
    await player.save();

    await PlayerStatistics.updateOne({ player: player._id }, { $set: { team: targetTeam._id } });

    await logAudit(req, {
      action: 'TRANSFER_PLAYER',
      entity: 'Player',
      entityId: player._id,
      details: `Transferred ${player.fullName} from ${oldTeamName} to ${targetTeam.name} (#${finalJersey})`,
    });

    const updated = await Player.findById(player._id).populate('team', 'name shortName');
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

export default router;
