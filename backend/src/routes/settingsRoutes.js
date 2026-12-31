import express from 'express';
import TournamentSettings from '../models/TournamentSettings.js';
import Match from '../models/Match.js';
import MatchEvent from '../models/MatchEvent.js';
import { protect, authorize } from '../middleware/auth.js';
import { upload, saveUploadedImage } from '../middleware/upload.js';
import { logAudit } from '../services/auditService.js';
import { recalculateStandings } from '../services/standingsService.js';
import { recalculatePlayerStats } from '../services/statsService.js';
import { syncKnockoutBracket } from '../services/tournamentService.js';
import { clearPublicCache } from '../services/cacheService.js';

const router = express.Router();

router.use(protect);

router.get('/', async (_req, res, next) => {
  try {
    let settings = await TournamentSettings.findOne().lean();
    if (!settings) {
      settings = await TournamentSettings.create({});
    }
    res.json(settings);
  } catch (err) {
    next(err);
  }
});

router.put(
  '/',
  authorize('super_admin', 'admin'),
  upload.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'bannerImage', maxCount: 1 },
  ]),
  async (req, res, next) => {
    try {
      const updates = { ...req.body };
      if (req.files?.logo?.[0]) {
        updates.logo = await saveUploadedImage(req.files.logo[0], 'kpl-settings');
      }
      if (req.files?.bannerImage?.[0]) {
        updates.bannerImage = await saveUploadedImage(req.files.bannerImage[0], 'kpl-settings');
      }
      if (typeof updates.socialLinks === 'string') {
        updates.socialLinks = JSON.parse(updates.socialLinks);
      }
      if (updates.registrationEnabled !== undefined) {
        updates.registrationEnabled =
          updates.registrationEnabled === 'true' || updates.registrationEnabled === true;
      }

      let settings = await TournamentSettings.findOne();
      if (!settings) {
        settings = await TournamentSettings.create(updates);
      } else {
        Object.assign(settings, updates);
        await settings.save();
      }

      // Sync updated matchDuration to all Upcoming matches
      if (updates.matchDuration !== undefined && Number(updates.matchDuration) >= 2) {
        await Match.updateMany(
          { status: 'Upcoming' },
          { $set: { matchDuration: Number(updates.matchDuration) } }
        );
      }
      clearPublicCache();

      await recalculateStandings();
      await logAudit(req, {
        action: 'UPDATE_SETTINGS',
        entity: 'TournamentSettings',
        entityId: settings._id,
        details: `Updated tournament settings (${settings.tournamentName} - ${settings.season})`,
      });

      res.json(settings);
    } catch (err) {
      next(err);
    }
  }
);

// Reset all match results, events, standings & player stats (preserves teams, players, fixtures, users)
router.post('/reset-tournament', authorize('super_admin', 'admin'), async (req, res, next) => {
  try {
    const { confirmation } = req.body;
    if (confirmation !== 'RESET') {
      return res.status(400).json({ message: 'Please type RESET to confirm' });
    }

    await MatchEvent.deleteMany({});
    await Match.updateMany(
      {},
      {
        $set: {
          status: 'Upcoming',
          half: 'Not Started',
          homeScore: 0,
          awayScore: 0,
          decidedByPenalties: false,
          homePenalties: 0,
          awayPenalties: 0,
          winner: null,
          currentMinute: 0,
          elapsedSeconds: 0,
          timerRunning: false,
          timerStartedAt: null,
          isResultPublished: false,
          matchReport: '',
          manOfTheMatch: null,
        },
      }
    );

    await recalculateStandings();
    await recalculatePlayerStats();
    await syncKnockoutBracket();
    clearPublicCache();

    const io = req.app.get('io');
    if (io) {
      io.emit('live_scoreboard_update', { reset: true });
    }

    await logAudit(req, {
      action: 'RESET_TOURNAMENT',
      entity: 'Match',
      details: 'Reset all match results, events, standings, and player statistics to fresh state',
    });

    res.json({ message: 'All match results, goals, and statistics have been reset to fresh state.' });
  } catch (err) {
    next(err);
  }
});

export default router;
