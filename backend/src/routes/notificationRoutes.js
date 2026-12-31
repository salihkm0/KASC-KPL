import express from 'express';
import Notification from '../models/Notification.js';
import { protect, authorize } from '../middleware/auth.js';
import { logAudit } from '../services/auditService.js';

const router = express.Router();

router.use(protect);

router.get('/', async (_req, res, next) => {
  try {
    const items = await Notification.find().sort({ createdAt: -1 }).lean();
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize('super_admin', 'admin'), async (req, res, next) => {
  try {
    const item = await Notification.create(req.body);
    await logAudit(req, {
      action: 'CREATE_NOTIFICATION',
      entity: 'Notification',
      entityId: item._id,
      details: `Created announcement: ${item.title}`,
    });
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize('super_admin', 'admin'), async (req, res, next) => {
  try {
    await Notification.findByIdAndDelete(req.params.id);
    res.json({ message: 'Notification deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
