import express from 'express';
import Sponsor from '../models/Sponsor.js';
import { protect, authorize } from '../middleware/auth.js';
import { upload, saveUploadedImage } from '../middleware/upload.js';
import { logAudit } from '../services/auditService.js';

const router = express.Router();

router.use(protect);

router.get('/', async (_req, res, next) => {
  try {
    const sponsors = await Sponsor.find().sort({ displayOrder: 1 }).lean();
    res.json(sponsors);
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize('super_admin', 'admin'), upload.single('logo'), async (req, res, next) => {
  try {
    const logoUrl = req.file ? await saveUploadedImage(req.file, 'kpl-sponsors') : req.body.logo || '';
    const sponsor = await Sponsor.create({
      ...req.body,
      logo: logoUrl,
      displayOrder: req.body.displayOrder ? Number(req.body.displayOrder) : 1,
      isActive: req.body.isActive !== undefined ? req.body.isActive === 'true' || req.body.isActive === true : true,
    });
    await logAudit(req, {
      action: 'CREATE_SPONSOR',
      entity: 'Sponsor',
      entityId: sponsor._id,
      details: `Added sponsor ${sponsor.name}`,
    });
    res.status(201).json(sponsor);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authorize('super_admin', 'admin'), upload.single('logo'), async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (req.file) {
      updates.logo = await saveUploadedImage(req.file, 'kpl-sponsors');
    }
    if (updates.displayOrder) updates.displayOrder = Number(updates.displayOrder);
    if (updates.isActive !== undefined) {
      updates.isActive = updates.isActive === 'true' || updates.isActive === true;
    }

    const sponsor = await Sponsor.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!sponsor) return res.status(404).json({ message: 'Sponsor not found' });

    await logAudit(req, {
      action: 'UPDATE_SPONSOR',
      entity: 'Sponsor',
      entityId: sponsor._id,
      details: `Updated sponsor ${sponsor.name}`,
    });
    res.json(sponsor);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize('super_admin', 'admin'), async (req, res, next) => {
  try {
    const sponsor = await Sponsor.findByIdAndDelete(req.params.id);
    if (!sponsor) return res.status(404).json({ message: 'Sponsor not found' });
    await logAudit(req, {
      action: 'DELETE_SPONSOR',
      entity: 'Sponsor',
      entityId: sponsor._id,
      details: `Deleted sponsor ${sponsor.name}`,
    });
    res.json({ message: 'Sponsor deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
