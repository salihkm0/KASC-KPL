import express from 'express';
import Team from '../models/Team.js';
import Player from '../models/Player.js';
import { protect, authorize } from '../middleware/auth.js';
import { upload, saveUploadedImage } from '../middleware/upload.js';
import { logAudit } from '../services/auditService.js';
import { recalculateStandings } from '../services/standingsService.js';
import { clearPublicCache } from '../services/cacheService.js';

const router = express.Router();

const slugify = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

router.use(protect);

router.get('/', async (_req, res, next) => {
  try {
    const [teams, players] = await Promise.all([
      Team.find().populate('captain', 'fullName jerseyNumber').sort({ name: 1 }).lean(),
      Player.find().select('team').lean(),
    ]);
    const countMap = new Map();
    for (const p of players) {
      const tid = String(p.team);
      countMap.set(tid, (countMap.get(tid) || 0) + 1);
    }
    res.json(teams.map((t) => ({ ...t, playerCount: countMap.get(String(t._id)) || 0 })));
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize('super_admin', 'admin'), upload.single('logo'), async (req, res, next) => {
  try {
    const { name, shortName, primaryColor, description, coach, homeGround, foundedYear, isActive } = req.body;
    const logoUrl = req.file ? await saveUploadedImage(req.file, 'kpl-teams') : req.body.logo || '';
    const team = await Team.create({
      name,
      shortName: shortName.toUpperCase(),
      slug: slugify(name),
      logo: logoUrl,
      primaryColor: primaryColor || '#A3E635',
      description,
      coach,
      homeGround,
      foundedYear: foundedYear ? Number(foundedYear) : undefined,
      isActive: isActive !== undefined ? isActive === 'true' || isActive === true : true,
    });
    await recalculateStandings();
    clearPublicCache();
    await logAudit(req, {
      action: 'CREATE_TEAM',
      entity: 'Team',
      entityId: team._id,
      details: `Created team ${team.name} (${team.shortName})`,
    });
    res.status(201).json(team);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authorize('super_admin', 'admin'), upload.single('logo'), async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (updates.name) updates.slug = slugify(updates.name);
    if (updates.shortName) updates.shortName = updates.shortName.toUpperCase();
    if (req.file) {
      updates.logo = await saveUploadedImage(req.file, 'kpl-teams');
    }
    if (updates.isActive !== undefined) {
      updates.isActive = updates.isActive === 'true' || updates.isActive === true;
    }

    const team = await Team.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!team) return res.status(404).json({ message: 'Team not found' });

    await recalculateStandings();
    clearPublicCache();
    await logAudit(req, {
      action: 'UPDATE_TEAM',
      entity: 'Team',
      entityId: team._id,
      details: `Updated team ${team.name}`,
    });
    res.json(team);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize('super_admin', 'admin'), async (req, res, next) => {
  try {
    const team = await Team.findByIdAndDelete(req.params.id);
    if (!team) return res.status(404).json({ message: 'Team not found' });
    await recalculateStandings();
    clearPublicCache();
    await logAudit(req, {
      action: 'DELETE_TEAM',
      entity: 'Team',
      entityId: team._id,
      details: `Deleted team ${team.name}`,
    });
    res.json({ message: 'Team deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
