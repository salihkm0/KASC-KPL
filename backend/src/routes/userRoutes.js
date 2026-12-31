import express from 'express';
import User from '../models/User.js';
import Team from '../models/Team.js';
import Player from '../models/Player.js';
import Match from '../models/Match.js';
import AuditLog from '../models/AuditLog.js';
import Registration from '../models/Registration.js';
import { protect, authorize } from '../middleware/auth.js';
import { logAudit } from '../services/auditService.js';

const router = express.Router();

router.use(protect);

// Admin Dashboard Overview Stats
router.get('/dashboard-overview', async (_req, res, next) => {
  try {
    const [
      totalTeams,
      totalPlayers,
      totalMatches,
      completedMatches,
      upcomingMatches,
      liveMatches,
      pendingRegistrations,
      goalsAgg,
      recentActivities,
    ] = await Promise.all([
      Team.countDocuments({ isActive: true }),
      Player.countDocuments({ isActive: true }),
      Match.countDocuments(),
      Match.countDocuments({ status: 'Full Time', isResultPublished: true }),
      Match.countDocuments({ status: 'Upcoming' }),
      Match.countDocuments({ status: { $in: ['Live', 'Half Time'] } }),
      Registration.countDocuments({ status: 'pending' }),
      Match.aggregate([
        { $match: { status: { $in: ['Full Time', 'Live', 'Half Time'] } } },
        { $group: { _id: null, totalGoals: { $sum: { $add: ['$homeScore', '$awayScore'] } } } },
      ]),
      AuditLog.find().sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    res.json({
      totalTeams,
      totalPlayers,
      totalMatches,
      completedMatches,
      upcomingMatches,
      liveMatches,
      pendingRegistrations,
      totalGoals: goalsAgg[0]?.totalGoals || 0,
      recentActivities,
    });
  } catch (err) {
    next(err);
  }
});

// User Management
router.get('/', authorize('super_admin', 'admin'), async (_req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 }).lean();
    res.json(users);
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize('super_admin'), async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const user = await User.create({ name, email, password, role });
    await logAudit(req, {
      action: 'CREATE_USER',
      entity: 'User',
      entityId: user._id,
      details: `Created admin user ${user.email} (${user.role})`,
    });
    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authorize('super_admin'), async (req, res, next) => {
  try {
    const { name, role, isActive } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, role, isActive },
      { new: true, runValidators: true }
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    await logAudit(req, {
      action: 'UPDATE_USER',
      entity: 'User',
      entityId: user._id,
      details: `Updated user ${user.email} (role: ${user.role}, active: ${user.isActive})`,
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize('super_admin'), async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    await logAudit(req, {
      action: 'DELETE_USER',
      entity: 'User',
      entityId: user._id,
      details: `Deleted user ${user.email}`,
    });
    res.json({ message: 'User deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
