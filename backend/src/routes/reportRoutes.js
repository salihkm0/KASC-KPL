import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { getReportDataset, generateExcelBuffer, generatePdfBuffer } from '../services/reportService.js';

const router = express.Router();

router.use(protect);

router.get('/:type/excel', authorize('super_admin', 'admin'), async (req, res, next) => {
  try {
    const dataset = await getReportDataset(req.params.type);
    const buffer = await generateExcelBuffer(dataset);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="kpl-${req.params.type}.xlsx"`);
    res.send(Buffer.from(buffer));
  } catch (err) {
    next(err);
  }
});

router.get('/:type/pdf', authorize('super_admin', 'admin'), async (req, res, next) => {
  try {
    const dataset = await getReportDataset(req.params.type);
    const buffer = await generatePdfBuffer(dataset);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="kpl-${req.params.type}.pdf"`);
    res.send(buffer);
  } catch (err) {
    next(err);
  }
});

export default router;
