import express from 'express';
import Match from '../models/Match.js';
import MatchEvent from '../models/MatchEvent.js';
import { protect, authorize } from '../middleware/auth.js';
import { recalculateStandings } from '../services/standingsService.js';
import { recalculatePlayerStats } from '../services/statsService.js';
import { syncKnockoutBracket } from '../services/tournamentService.js';
import { logAudit } from '../services/auditService.js';
import { emitMatchUpdate } from '../socket/matchSocket.js';
import { clearPublicCache } from '../services/cacheService.js';

const router = express.Router();

const normalizeStatus = (status) => {
  if (status === 'Scheduled') return 'Upcoming';
  if (status === 'Completed') return 'Full Time';
  return status;
};

const emitFullMatchPayload = async (req, matchId) => {
  const io = req.app.get('io');
  const [match, events] = await Promise.all([
    Match.findById(matchId)
      .populate('homeTeam awayTeam', 'name shortName slug logo primaryColor')
      .populate('manOfTheMatch', 'fullName slug photo jerseyNumber')
      .lean(),
    MatchEvent.find({ match: matchId })
      .populate('team', 'name shortName primaryColor logo')
      .populate('player assistPlayer playerOut', 'fullName slug jerseyNumber position photo')
      .sort({ minute: 1, addedTime: 1, createdAt: 1 })
      .lean(),
  ]);
  if (match) {
    emitMatchUpdate(io, matchId, { match, events });
  }
  clearPublicCache();
  return { match, events };
};

router.use(protect);

router.get('/', async (_req, res, next) => {
  try {
    const matches = await Match.find()
      .populate('homeTeam awayTeam byeTeam winner', 'name shortName slug logo primaryColor')
      .sort({ matchNumber: 1 })
      .lean();
    res.json(matches);
  } catch (err) {
    next(err);
  }
});

router.post('/', authorize('super_admin', 'admin', 'match_official'), async (req, res, next) => {
  try {
    const { homeTeam, awayTeam, stage = 'League', round } = req.body;
    if (homeTeam && awayTeam && homeTeam === awayTeam) {
      return res.status(400).json({ message: 'Home team and away team must be different' });
    }

    // Prevent duplicate league fixtures between the same two teams
    if (stage === 'League' && homeTeam && awayTeam) {
      const duplicate = await Match.findOne({
        stage: 'League',
        $or: [
          { homeTeam, awayTeam },
          { homeTeam: awayTeam, awayTeam: homeTeam },
        ],
      });
      if (duplicate) {
        return res.status(409).json({
          message: `Duplicate fixture: these two teams already have a League match (#${duplicate.matchNumber})`,
        });
      }
    }

    const lastMatch = await Match.findOne().sort({ matchNumber: -1 }).lean();
    const matchNumber = req.body.matchNumber || (lastMatch ? lastMatch.matchNumber + 1 : 1);

    const payload = {
      ...req.body,
      status: normalizeStatus(req.body.status || 'Upcoming'),
      matchNumber,
      homeTeam: homeTeam || null,
      awayTeam: awayTeam || null,
      round: round || 'Round 1',
    };

    const match = await Match.create(payload);
    await logAudit(req, {
      action: 'CREATE_MATCH',
      entity: 'Match',
      entityId: match._id,
      details: `Scheduled Match #${match.matchNumber} (${match.round})`,
    });
    const populated = await Match.findById(match._id).populate('homeTeam awayTeam byeTeam winner', 'name shortName logo');
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authorize('super_admin', 'admin', 'match_official'), async (req, res, next) => {
  try {
    const existing = await Match.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Match not found' });

    const updates = { ...req.body };
    if (updates.status) {
      updates.status = normalizeStatus(updates.status);
    }

    // If marking a match Full Time with scores from admin match management, auto-publish result unless explicitly false
    if (updates.status === 'Full Time' && updates.isResultPublished === undefined) {
      updates.isResultPublished = true;
    }

    // Enforce single live match at a time
    if (updates.status && ['Live', 'Half Time'].includes(updates.status)) {
      const otherLive = await Match.findOne({
        _id: { $ne: existing._id },
        status: { $in: ['Live', 'Half Time'] },
      })
        .populate('homeTeam awayTeam', 'shortName name')
        .lean();
      if (otherLive) {
        return res.status(400).json({
          message: `Match #${otherLive.matchNumber} (${otherLive.homeTeam?.shortName || 'HOM'} vs ${otherLive.awayTeam?.shortName || 'AWY'}) is currently live. Only one match can be live at a time.`,
        });
      }
    }

    // Validate knockout match readiness before allowing completion
    if (
      (existing.stage === 'Semi-Final' || existing.stage === 'Final') &&
      updates.status &&
      ['Live', 'Half Time', 'Full Time'].includes(updates.status) &&
      (!existing.homeTeam || !existing.awayTeam) &&
      (!updates.homeTeam || !updates.awayTeam)
    ) {
      return res.status(400).json({
        message: 'Cannot start or complete this knockout match before teams are qualified.',
      });
    }

    // Handle tied knockout matches: require penalty shootout winner if Full Time & tied
    if (
      (existing.stage === 'Semi-Final' || existing.stage === 'Final') &&
      updates.status === 'Full Time'
    ) {
      const hs = updates.homeScore !== undefined ? Number(updates.homeScore) : existing.homeScore;
      const as = updates.awayScore !== undefined ? Number(updates.awayScore) : existing.awayScore;
      const byPens = updates.decidedByPenalties ?? existing.decidedByPenalties;
      const hp = updates.homePenalties !== undefined ? Number(updates.homePenalties) : existing.homePenalties;
      const ap = updates.awayPenalties !== undefined ? Number(updates.awayPenalties) : existing.awayPenalties;
      if (hs === as && (!byPens || hp === ap)) {
        return res.status(400).json({
          message: 'Knockout matches cannot end in a draw. Please record the penalty shootout score.',
        });
      }
    }

    const match = await Match.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('homeTeam awayTeam byeTeam winner', 'name shortName logo primaryColor');

    await recalculateStandings();
    await recalculatePlayerStats();
    await syncKnockoutBracket();
    await emitFullMatchPayload(req, match._id);

    const updatedMatch = await Match.findById(match._id).populate(
      'homeTeam awayTeam byeTeam winner',
      'name shortName logo primaryColor'
    );

    await logAudit(req, {
      action: 'UPDATE_MATCH',
      entity: 'Match',
      entityId: match._id,
      details: `Updated Match #${match.matchNumber} (${match.homeScore}-${match.awayScore}, status: ${match.status})`,
    });

    res.json(updatedMatch);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize('super_admin', 'admin'), async (req, res, next) => {
  try {
    const match = await Match.findByIdAndDelete(req.params.id);
    if (!match) return res.status(404).json({ message: 'Match not found' });
    await MatchEvent.deleteMany({ match: match._id });
    await recalculateStandings();
    await recalculatePlayerStats();
    await syncKnockoutBracket();
    await logAudit(req, {
      action: 'DELETE_MATCH',
      entity: 'Match',
      entityId: match._id,
      details: `Deleted Match #${match.matchNumber}`,
    });
    res.json({ message: 'Match deleted' });
  } catch (err) {
    next(err);
  }
});

// Live Control: Add Match Event (goal, card, substitution)
router.post('/:id/events', authorize('super_admin', 'admin', 'match_official'), async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ message: 'Match not found' });

    const { team, type, minute, addedTime, player, assistPlayer, playerOut, notes } = req.body;
    const event = await MatchEvent.create({
      match: match._id,
      team,
      type,
      minute: Number(minute),
      addedTime: addedTime ? Number(addedTime) : 0,
      player,
      assistPlayer: assistPlayer || null,
      playerOut: playerOut || null,
      notes,
    });

    // Automatically update score on goal / penalty_goal / own_goal
    if (type === 'goal' || type === 'penalty_goal') {
      if (String(team) === String(match.homeTeam)) {
        match.homeScore += 1;
      } else if (String(team) === String(match.awayTeam)) {
        match.awayScore += 1;
      }
      await match.save();
    } else if (type === 'own_goal') {
      if (String(team) === String(match.homeTeam)) {
        match.awayScore += 1;
      } else if (String(team) === String(match.awayTeam)) {
        match.homeScore += 1;
      }
      await match.save();
    }

    await recalculatePlayerStats();
    if (match.status === 'Full Time' && match.isResultPublished) {
      await recalculateStandings();
    }

    const payload = await emitFullMatchPayload(req, match._id);
    if (type === 'goal' || type === 'penalty_goal') {
      const io = req.app.get('io');
      const scoredEvent = payload.events.find((e) => String(e._id) === String(event._id));
      if (io && scoredEvent) {
        io.emit('goal_scored', { match: payload.match, event: scoredEvent });
      }
    }
    await logAudit(req, {
      action: 'ADD_MATCH_EVENT',
      entity: 'MatchEvent',
      entityId: event._id,
      details: `Added ${type} at ${minute}' in Match #${match.matchNumber}`,
    });

    res.status(201).json(payload);
  } catch (err) {
    next(err);
  }
});

// Delete Match Event (and revert score if it was a goal)
router.delete('/:id/events/:eventId', authorize('super_admin', 'admin', 'match_official'), async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ message: 'Match not found' });

    const event = await MatchEvent.findOneAndDelete({ _id: req.params.eventId, match: match._id });
    if (!event) return res.status(404).json({ message: 'Event not found' });

    if (event.type === 'goal' || event.type === 'penalty_goal') {
      if (String(event.team) === String(match.homeTeam) && match.homeScore > 0) {
        match.homeScore -= 1;
      } else if (String(event.team) === String(match.awayTeam) && match.awayScore > 0) {
        match.awayScore -= 1;
      }
      await match.save();
    } else if (event.type === 'own_goal') {
      if (String(event.team) === String(match.homeTeam) && match.awayScore > 0) {
        match.awayScore -= 1;
      } else if (String(event.team) === String(match.awayTeam) && match.homeScore > 0) {
        match.homeScore -= 1;
      }
      await match.save();
    }

    await recalculatePlayerStats();
    if (match.status === 'Full Time' && match.isResultPublished) {
      await recalculateStandings();
    }

    const payload = await emitFullMatchPayload(req, match._id);
    if (type === 'goal' || type === 'penalty_goal') {
      const io = req.app.get('io');
      const scoredEvent = payload.events.find((e) => String(e._id) === String(event._id));
      if (io && scoredEvent) {
        io.emit('goal_scored', { match: payload.match, event: scoredEvent });
      }
    }
    await logAudit(req, {
      action: 'DELETE_MATCH_EVENT',
      entity: 'MatchEvent',
      entityId: event._id,
      details: `Removed ${event.type} event from Match #${match.matchNumber}`,
    });

    res.json(payload);
  } catch (err) {
    next(err);
  }
});

// Live Control Actions (start, pause, resume, start_second_half, half_time, full_time, publish_result, update_timer, set_duration, reset_match)
router.post('/:id/live-action', authorize('super_admin', 'admin', 'match_official'), async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ message: 'Match not found' });

    const { action, minute, homeScore, awayScore, matchDuration, streamUrl, showStream } = req.body;
    const duration = match.matchDuration || 18;
    const halfDuration = Math.floor(duration / 2);

    // Enforce single live match at a time when starting a non-live match
    if (
      ['start', 'resume', 'start_second_half', 'half_time'].includes(action) &&
      !['Live', 'Half Time'].includes(match.status)
    ) {
      const otherLive = await Match.findOne({
        _id: { $ne: match._id },
        status: { $in: ['Live', 'Half Time'] },
      })
        .populate('homeTeam awayTeam', 'shortName name')
        .lean();
      if (otherLive) {
        return res.status(400).json({
          message: `Match #${otherLive.matchNumber} (${otherLive.homeTeam?.shortName || 'HOM'} vs ${otherLive.awayTeam?.shortName || 'AWY'}) is currently live. End it before starting another match.`,
        });
      }
    }

    const computeCurrentElapsed = () => {
      let total = match.elapsedSeconds || 0;
      if (match.timerRunning && match.timerStartedAt) {
        total += Math.max(0, Math.floor((Date.now() - new Date(match.timerStartedAt).getTime()) / 1000));
      }
      return total;
    };

    switch (action) {
      case 'start':
        match.status = 'Live';
        if (match.half === 'Not Started' || match.half === 'Full Time') {
          match.half = '1st Half';
          match.elapsedSeconds = 0;
          match.currentMinute = 0;
        }
        if (minute !== undefined) {
          match.currentMinute = Number(minute);
          match.elapsedSeconds = Number(minute) * 60;
        }
        match.timerRunning = true;
        match.timerStartedAt = new Date();
        break;
      case 'pause': {
        const total = computeCurrentElapsed();
        match.elapsedSeconds = total;
        match.currentMinute = Math.floor(total / 60);
        match.timerRunning = false;
        match.timerStartedAt = null;
        break;
      }
      case 'resume':
        match.status = 'Live';
        if (match.half === 'Half Time' || match.half === 'Not Started') {
          match.half = match.half === 'Half Time' ? '2nd Half' : '1st Half';
        }
        match.timerRunning = true;
        match.timerStartedAt = new Date();
        break;
      case 'start_second_half':
        match.status = 'Live';
        match.half = '2nd Half';
        match.elapsedSeconds = halfDuration * 60;
        match.currentMinute = halfDuration;
        match.timerRunning = true;
        match.timerStartedAt = new Date();
        break;
      case 'update_timer':
        if (minute !== undefined) {
          match.currentMinute = Number(minute);
          match.elapsedSeconds = Number(minute) * 60;
          if (match.timerRunning) {
            match.timerStartedAt = new Date();
          }
        }
        break;
      case 'set_duration':
        if (matchDuration !== undefined && Number(matchDuration) >= 2) {
          match.matchDuration = Number(matchDuration);
        }
        break;
      case 'set_stream':
        if (streamUrl !== undefined) match.streamUrl = String(streamUrl).trim();
        if (showStream !== undefined) match.showStream = Boolean(showStream);
        break;
      case 'update_score':
        if (homeScore !== undefined) match.homeScore = Math.max(0, Number(homeScore));
        if (awayScore !== undefined) match.awayScore = Math.max(0, Number(awayScore));
        break;
      case 'half_time':
        match.status = 'Half Time';
        match.half = 'Half Time';
        match.timerRunning = false;
        match.timerStartedAt = null;
        match.elapsedSeconds = halfDuration * 60;
        match.currentMinute = halfDuration;
        break;
      case 'full_time':
        match.status = 'Full Time';
        match.half = 'Full Time';
        match.timerRunning = false;
        match.timerStartedAt = null;
        match.elapsedSeconds = duration * 60;
        match.currentMinute = duration;
        break;
      case 'publish_result':
        match.status = 'Full Time';
        match.half = 'Full Time';
        match.timerRunning = false;
        match.timerStartedAt = null;
        match.isResultPublished = true;
        break;
      case 'unpublish_result':
        match.isResultPublished = false;
        break;
      case 'reset_match':
        match.status = 'Upcoming';
        match.half = 'Not Started';
        match.timerRunning = false;
        match.timerStartedAt = null;
        match.elapsedSeconds = 0;
        match.currentMinute = 0;
        match.homeScore = 0;
        match.awayScore = 0;
        match.isResultPublished = false;
        await MatchEvent.deleteMany({ match: match._id });
        break;
      default:
        return res.status(400).json({ message: 'Invalid live action' });
    }

    await match.save();

    if (['full_time', 'publish_result', 'unpublish_result', 'reset_match', 'update_score'].includes(action)) {
      await Promise.all([recalculatePlayerStats(), recalculateStandings()]);
      await syncKnockoutBracket();
    }

    const payload = await emitFullMatchPayload(req, match._id);
    res.json(payload);

    logAudit(req, {
      action: `LIVE_${action.toUpperCase()}`,
      entity: 'Match',
      entityId: match._id,
      details: `Match #${match.matchNumber} action: ${action}`,
    }).catch(() => {});
  } catch (err) {
    next(err);
  }
});

export default router;
