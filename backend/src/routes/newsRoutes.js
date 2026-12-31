import express from 'express';
import News from '../models/News.js';
import { protect, authorize } from '../middleware/auth.js';
import { upload, saveUploadedImage } from '../middleware/upload.js';
import { logAudit } from '../services/auditService.js';

const router = express.Router();

const slugify = (text) =>
  `${text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;

router.use(protect);

router.get('/', async (_req, res, next) => {
  try {
    const articles = await News.find().populate('author', 'name').sort({ createdAt: -1 }).lean();
    res.json(articles);
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize('super_admin', 'admin', 'editor'), upload.single('image'), async (req, res, next) => {
  try {
    const imageUrl = req.file ? await saveUploadedImage(req.file, 'kpl-news') : req.body.image || '';
    const article = await News.create({
      ...req.body,
      slug: slugify(req.body.title),
      image: imageUrl,
      author: req.user._id,
      publishedAt: req.body.status === 'published' ? new Date() : undefined,
    });
    await logAudit(req, {
      action: 'CREATE_NEWS',
      entity: 'News',
      entityId: article._id,
      details: `Created news "${article.title}" (${article.status})`,
    });
    res.status(201).json(article);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authorize('super_admin', 'admin', 'editor'), upload.single('image'), async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (req.file) {
      updates.image = await saveUploadedImage(req.file, 'kpl-news');
    }
    if (updates.status === 'published' && !updates.publishedAt) {
      updates.publishedAt = new Date();
    }
    const article = await News.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!article) return res.status(404).json({ message: 'Article not found' });

    await logAudit(req, {
      action: 'UPDATE_NEWS',
      entity: 'News',
      entityId: article._id,
      details: `Updated news "${article.title}"`,
    });
    res.json(article);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize('super_admin', 'admin', 'editor'), async (req, res, next) => {
  try {
    const article = await News.findByIdAndDelete(req.params.id);
    if (!article) return res.status(404).json({ message: 'Article not found' });
    await logAudit(req, {
      action: 'DELETE_NEWS',
      entity: 'News',
      entityId: article._id,
      details: `Deleted news "${article.title}"`,
    });
    res.json({ message: 'Article deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
