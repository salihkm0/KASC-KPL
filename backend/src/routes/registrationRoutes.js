import express from 'express';
import Registration from '../models/Registration.js';
import TournamentSettings from '../models/TournamentSettings.js';
import { protect, authorize } from '../middleware/auth.js';
import { upload, saveUploadedImage } from '../middleware/upload.js';
import { logAudit } from '../services/auditService.js';

const router = express.Router();

// Public registration endpoint (only if registrationEnabled is true)
router.post('/public', upload.single('photo'), async (req, res, next) => {
  try {
    const settings = await TournamentSettings.findOne().lean();
    if (settings && !settings.registrationEnabled) {
      return res.status(403).json({ message: 'Public registrations are currently closed' });
    }

    const photoUrl = req.file ? await saveUploadedImage(req.file, 'kpl-registrations') : '';
    const registration = await Registration.create({
      ...req.body,
      photo: photoUrl,
      jerseyNumber: req.body.jerseyNumber ? Number(req.body.jerseyNumber) : undefined,
    });

    res.status(201).json({
      message: 'Registration submitted successfully! Organizers will review your application.',
      id: registration._id,
    });
  } catch (err) {
    next(err);
  }
});

// Admin endpoints
router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const { type, status } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (status) filter.status = status;

    const registrations = await Registration.find(filter)
      .populate('preferredTeam', 'name shortName')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 })
      .lean();
    res.json(registrations);
  } catch (err) {
    next(err);
  }
});

router.put('/:id/status', authorize('super_admin', 'admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const reg = await Registration.findByIdAndUpdate(
      req.params.id,
      { status, reviewedBy: req.user._id, reviewedAt: new Date() },
      { new: true }
    );
    if (!reg) return res.status(404).json({ message: 'Registration not found' });

    await logAudit(req, {
      action: `REGISTRATION_${status.toUpperCase()}`,
      entity: 'Registration',
      entityId: reg._id,
      details: `${status} ${reg.type} registration for ${reg.applicantName}`,
    });

    res.json(reg);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize('super_admin', 'admin'), async (req, res, next) => {
  try {
    const reg = await Registration.findByIdAndDelete(req.params.id);
    if (!reg) return res.status(404).json({ message: 'Registration not found' });
    await logAudit(req, {
      action: 'DELETE_REGISTRATION',
      entity: 'Registration',
      entityId: reg._id,
      details: `Deleted registration for ${reg.applicantName}`,
    });
    res.json({ message: 'Registration deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
