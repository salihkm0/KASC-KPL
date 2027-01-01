import express from 'express';
import Team from '../models/Team.js';
import Player from '../models/Player.js';
import Match from '../models/Match.js';
import MatchEvent from '../models/MatchEvent.js';
import PlayerStatistics from '../models/PlayerStatistics.js';
import TeamStatistics from '../models/TeamStatistics.js';
import TournamentSettings from '../models/TournamentSettings.js';
import News from '../models/News.js';
import Sponsor from '../models/Sponsor.js';
import Notification from '../models/Notification.js';
import { getStandingsTable } from '../services/standingsService.js';
import { getTournamentOverview } from '../services/tournamentService.js';
import { getCached } from '../services/cacheService.js';

const router = express.Router();
const CACHE_TTL = 60_000; // 60s in-memory cache, invalidated immediately on admin writes

// Public safe player projection (never expose phone or address)
const PUBLIC_PLAYER_SELECT = '-phone -address';

// Home Page Aggregated Endpoint
router.get('/home', async (_req, res, next) => {
  try {
    const payload = await getCached('public:home', CACHE_TTL, async () => {
      const [
        settings,
        liveMatches,
        upcomingMatches,
        latestResults,
        standings,
        teams,
        tournament,
        allPlayers,
      ] = await Promise.all([
        TournamentSettings.findOne().lean(),
        Match.find({ status: { $in: ['Live', 'Half Time'] } })
          .populate('homeTeam awayTeam winner', 'name shortName slug logo primaryColor')
          .sort({ matchDate: 1 })
          .lean(),
        Match.find({ status: 'Upcoming' })
          .populate('homeTeam awayTeam byeTeam', 'name shortName slug logo primaryColor')
          .sort({ matchDate: 1, kickOffTime: 1, matchNumber: 1 })
          .limit(4)
          .lean(),
        Match.find({ status: 'Full Time', isResultPublished: true })
          .populate('homeTeam awayTeam winner', 'name shortName slug logo primaryColor')
          .sort({ matchDate: -1, matchNumber: -1 })
          .limit(4)
          .lean(),
        getStandingsTable(),
        Team.find({ isActive: true })
          .populate('captain', 'fullName jerseyNumber')
          .sort({ name: 1 })
          .lean(),
        getTournamentOverview(),
        Player.find({ isActive: true })
          .select(PUBLIC_PLAYER_SELECT)
          .sort({ jerseyNumber: 1 })
          .lean(),
      ]);

      const playersByTeam = new Map();
      for (const p of allPlayers) {
        const tid = String(p.team);
        if (!playersByTeam.has(tid)) playersByTeam.set(tid, []);
        playersByTeam.get(tid).push(p);
      }

      const enrichedTeams = teams.map((t) => ({
        ...t,
        players: playersByTeam.get(String(t._id)) || [],
      }));

      return {
        settings,
        liveMatches,
        upcomingMatches,
        latestResults,
        standings,
        teams: enrichedTeams,
        tournament,
      };
    });

    res.json(payload);
  } catch (err) {
    next(err);
  }
});

// Settings & Metadata
router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await getCached('public:settings', CACHE_TTL, async () => {
      return (await TournamentSettings.findOne().lean()) || {};
    });
    res.json(settings);
  } catch (err) {
    next(err);
  }
});

// Teams (Public)
router.get('/teams', async (_req, res, next) => {
  try {
    const enriched = await getCached('public:teams', CACHE_TTL, async () => {
      const [teams, players, teamStats] = await Promise.all([
        Team.find({ isActive: true })
          .populate('captain', 'fullName jerseyNumber slug')
          .sort({ name: 1 })
          .lean(),
        Player.find({ isActive: true }).select('team').lean(),
        TeamStatistics.find().lean(),
      ]);

      const playerCountMap = new Map();
      for (const p of players) {
        const tid = String(p.team);
        playerCountMap.set(tid, (playerCountMap.get(tid) || 0) + 1);
      }

      const statsMap = new Map(teamStats.map((s) => [String(s.team), s]));

      return teams.map((t) => {
        const st = statsMap.get(String(t._id)) || {};
        return {
          ...t,
          playerCount: playerCountMap.get(String(t._id)) || 0,
          stats: {
            played: st.played || 0,
            won: st.won || 0,
            drawn: st.drawn || 0,
            lost: st.lost || 0,
            goalsFor: st.goalsFor || 0,
            goalsAgainst: st.goalsAgainst || 0,
            goalDifference: st.goalDifference || 0,
            points: st.points || 0,
          },
        };
      });
    });

    res.json(enriched);
  } catch (err) {
    next(err);
  }
});

// Team Detail
router.get('/teams/:slug', async (req, res, next) => {
  try {
    const team = await Team.findOne({ slug: req.params.slug, isActive: true })
      .populate('captain', 'fullName jerseyNumber slug photo')
      .lean();
    if (!team) return res.status(404).json({ message: 'Team not found' });

    const [squad, playerStats, teamStats, matches] = await Promise.all([
      Player.find({ team: team._id, isActive: true })
        .select(PUBLIC_PLAYER_SELECT)
        .sort({ jerseyNumber: 1 })
        .lean(),
      PlayerStatistics.find({ team: team._id }).lean(),
      TeamStatistics.findOne({ team: team._id }).lean(),
      Match.find({ $or: [{ homeTeam: team._id }, { awayTeam: team._id }] })
        .populate('homeTeam awayTeam', 'name shortName slug logo primaryColor')
        .sort({ matchDate: 1 })
        .lean(),
    ]);

    const pStatMap = new Map(playerStats.map((s) => [String(s.player), s]));
    const enrichedSquad = squad.map((p) => ({
      ...p,
      stats: pStatMap.get(String(p._id)) || {
        appearances: 0,
        goals: 0,
        assists: 0,
        yellowCards: 0,
        redCards: 0,
        cleanSheets: 0,
      },
    }));

    const upcomingFixtures = matches.filter((m) => ['Upcoming', 'Live', 'Half Time'].includes(m.status));
    const matchHistory = matches
      .filter((m) => m.status === 'Full Time' && m.isResultPublished)
      .reverse();

    res.json({
      team,
      stats: teamStats || {
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
        cleanSheets: 0,
        form: [],
      },
      squad: enrichedSquad,
      upcomingFixtures,
      matchHistory,
    });
  } catch (err) {
    next(err);
  }
});

// Players Directory (Public)
router.get('/players', async (req, res, next) => {
  try {
    const { search = '', team = '', position = '', page = 1, limit = 24 } = req.query;
    const filter = { isActive: true };
    if (team) filter.team = team;
    if (position) filter.position = position;
    if (search) {
      filter.fullName = { $regex: search, $options: 'i' };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [players, total, allStats] = await Promise.all([
      Player.find(filter)
        .select(PUBLIC_PLAYER_SELECT)
        .populate('team', 'name shortName slug logo primaryColor')
        .sort({ fullName: 1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Player.countDocuments(filter),
      PlayerStatistics.find().lean(),
    ]);

    const statMap = new Map(allStats.map((s) => [String(s.player), s]));
    const data = players.map((p) => ({
      ...p,
      stats: statMap.get(String(p._id)) || {
        appearances: 0,
        goals: 0,
        assists: 0,
        yellowCards: 0,
        redCards: 0,
        cleanSheets: 0,
      },
    }));

    res.json({
      players: data,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    next(err);
  }
});

// Player Detail
router.get('/players/:slug', async (req, res, next) => {
  try {
    const player = await Player.findOne({ slug: req.params.slug, isActive: true })
      .select(PUBLIC_PLAYER_SELECT)
      .populate('team', 'name shortName slug logo primaryColor')
      .lean();
    if (!player) return res.status(404).json({ message: 'Player not found' });

    const [stats, events, matches] = await Promise.all([
      PlayerStatistics.findOne({ player: player._id }).lean(),
      MatchEvent.find({ $or: [{ player: player._id }, { assistPlayer: player._id }, { playerOut: player._id }] })
        .populate({
          path: 'match',
          select: 'matchNumber round matchDate homeTeam awayTeam homeScore awayTeamScore awayScore status isResultPublished',
          populate: { path: 'homeTeam awayTeam', select: 'name shortName logo' },
        })
        .sort({ createdAt: -1 })
        .lean(),
      Match.find({
        $or: [{ homeLineup: player._id }, { awayLineup: player._id }],
        status: 'Full Time',
        isResultPublished: true,
      })
        .populate('homeTeam awayTeam', 'name shortName logo slug')
        .sort({ matchDate: -1 })
        .lean(),
    ]);

    res.json({
      player,
      stats: stats || {
        appearances: 0,
        goals: 0,
        assists: 0,
        yellowCards: 0,
        redCards: 0,
        cleanSheets: 0,
      },
      events: events.filter((e) => e.match),
      matches,
    });
  } catch (err) {
    next(err);
  }
});

// Fixtures & Matches
router.get('/matches', async (req, res, next) => {
  try {
    const { status, matchday, team, date, stage } = req.query;
    const cacheKey = `public:matches:${status || ''}:${matchday || ''}:${team || ''}:${date || ''}:${stage || ''}`;
    const matches = await getCached(cacheKey, CACHE_TTL, async () => {
      const filter = {};
      if (status) filter.status = status;
      if (stage) filter.stage = stage;
      if (matchday) filter.matchday = Number(matchday);
      if (team) filter.$or = [{ homeTeam: team }, { awayTeam: team }];
      if (date) {
        const start = new Date(date);
        const end = new Date(date);
        end.setDate(end.getDate() + 1);
        filter.matchDate = { $gte: start, $lt: end };
      }

      return Match.find(filter)
        .populate('homeTeam awayTeam byeTeam winner', 'name shortName slug logo primaryColor')
        .sort({ matchday: 1, matchNumber: 1 })
        .lean();
    });

    res.json(matches);
  } catch (err) {
    next(err);
  }
});

// Tournament Bracket & Qualification Overview
router.get('/tournament-overview', async (_req, res, next) => {
  try {
    const overview = await getCached('public:tournament-overview', CACHE_TTL, () =>
      getTournamentOverview()
    );
    res.json(overview);
  } catch (err) {
    next(err);
  }
});

// Results (only published Full Time matches)
router.get('/results', async (_req, res, next) => {
  try {
    const enriched = await getCached('public:results', CACHE_TTL, async () => {
      const matches = await Match.find({ status: 'Full Time', isResultPublished: true })
        .populate('homeTeam awayTeam', 'name shortName slug logo primaryColor')
        .populate('manOfTheMatch', 'fullName slug photo jerseyNumber')
        .sort({ matchDate: -1 })
        .lean();

      const matchIds = matches.map((m) => m._id);
      const goalEvents = await MatchEvent.find({
        match: { $in: matchIds },
        type: { $in: ['goal', 'penalty_goal', 'own_goal'] },
      })
        .populate('player', 'fullName slug jerseyNumber')
        .lean();

      const goalsByMatch = new Map();
      for (const ev of goalEvents) {
        const key = String(ev.match);
        if (!goalsByMatch.has(key)) goalsByMatch.set(key, []);
        goalsByMatch.get(key).push(ev);
      }

      return matches.map((m) => ({
        ...m,
        goalScorers: goalsByMatch.get(String(m._id)) || [],
      }));
    });

    res.json(enriched);
  } catch (err) {
    next(err);
  }
});

// Single Match / Live Match Centre
router.get('/matches/:id', async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id)
      .populate('homeTeam awayTeam', 'name shortName slug logo primaryColor coach')
      .populate('manOfTheMatch', 'fullName slug photo jerseyNumber position')
      .populate('homeLineup awayLineup', 'fullName slug jerseyNumber position photo')
      .lean();

    if (!match) return res.status(404).json({ message: 'Match not found' });

    const [events, homeSquad, awaySquad] = await Promise.all([
      MatchEvent.find({ match: match._id })
        .populate('team', 'name shortName primaryColor')
        .populate('player assistPlayer playerOut', 'fullName slug jerseyNumber position')
        .sort({ minute: 1, addedTime: 1, createdAt: 1 })
        .lean(),
      match.homeTeam
        ? Player.find({ team: match.homeTeam._id, isActive: true })
            .select(PUBLIC_PLAYER_SELECT)
            .sort({ jerseyNumber: 1 })
            .lean()
        : [],
      match.awayTeam
        ? Player.find({ team: match.awayTeam._id, isActive: true })
            .select(PUBLIC_PLAYER_SELECT)
            .sort({ jerseyNumber: 1 })
            .lean()
        : [],
    ]);

    res.json({ match, events, homeSquad, awaySquad });
  } catch (err) {
    next(err);
  }
});

// Points Table / Standings
router.get('/standings', async (_req, res, next) => {
  try {
    const standings = await getCached('public:standings', CACHE_TTL, () => getStandingsTable());
    res.json(standings);
  } catch (err) {
    next(err);
  }
});

// Tournament Statistics
router.get('/statistics', async (_req, res, next) => {
  try {
    const statsPayload = await getCached('public:statistics', CACHE_TTL, async () => {
      const [playerStats, teamStats, publishedMatchesCount, allGoalsAgg] = await Promise.all([
        PlayerStatistics.find()
          .populate('player', 'fullName slug photo position jerseyNumber')
          .populate('team', 'name shortName slug logo primaryColor')
          .lean(),
        TeamStatistics.find()
          .populate({ path: 'team', match: { isActive: true }, select: 'name shortName slug logo primaryColor' })
          .lean(),
        Match.countDocuments({ status: 'Full Time', isResultPublished: true }),
        Match.aggregate([
          { $match: { status: 'Full Time', isResultPublished: true } },
          { $group: { _id: null, totalGoals: { $sum: { $add: ['$homeScore', '$awayScore'] } } } },
        ]),
      ]);

      const validTeams = teamStats.filter((t) => t.team);
      const totalGoals = allGoalsAgg[0]?.totalGoals || 0;

      const topScorers = [...playerStats]
        .filter((s) => s.goals > 0)
        .sort((a, b) => b.goals - a.goals || a.appearances - b.appearances)
        .slice(0, 10);

      const topAssists = [...playerStats]
        .filter((s) => s.assists > 0)
        .sort((a, b) => b.assists - a.assists || a.appearances - b.appearances)
        .slice(0, 10);

      const mostAppearances = [...playerStats]
        .filter((s) => s.appearances > 0)
        .sort((a, b) => b.appearances - a.appearances)
        .slice(0, 10);

      const mostCleanSheets = [...playerStats]
        .filter((s) => s.player?.position === 'GK' && s.cleanSheets > 0)
        .sort((a, b) => b.cleanSheets - a.cleanSheets)
        .slice(0, 10);

      const mostYellowCards = [...playerStats]
        .filter((s) => s.yellowCards > 0)
        .sort((a, b) => b.yellowCards - a.yellowCards)
        .slice(0, 10);

      const mostRedCards = [...playerStats]
        .filter((s) => s.redCards > 0)
        .sort((a, b) => b.redCards - a.redCards)
        .slice(0, 10);

      const bestAttack = [...validTeams].sort((a, b) => b.goalsFor - a.goalsFor);
      const bestDefence = [...validTeams]
        .filter((t) => t.played > 0)
        .sort((a, b) => a.goalsAgainst - b.goalsAgainst || b.cleanSheets - a.cleanSheets);

      return {
        summary: {
          totalMatchesPlayed: publishedMatchesCount,
          totalGoalsScored: totalGoals,
          avgGoalsPerMatch: publishedMatchesCount > 0 ? Number((totalGoals / publishedMatchesCount).toFixed(2)) : 0,
        },
        topScorers,
        topAssists,
        mostAppearances,
        mostCleanSheets,
        mostYellowCards,
        mostRedCards,
        bestAttack,
        bestDefence,
      };
    });

    res.json(statsPayload);
  } catch (err) {
    next(err);
  }
});

// News (Public)
router.get('/news', async (req, res, next) => {
  try {
    const { category, page = 1, limit = 12 } = req.query;
    const filter = { status: 'published' };
    if (category) filter.category = category;
    const skip = (Number(page) - 1) * Number(limit);

    const [articles, total] = await Promise.all([
      News.find(filter).sort({ publishedAt: -1 }).skip(skip).limit(Number(limit)).lean(),
      News.countDocuments(filter),
    ]);

    res.json({
      articles,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/news/:slug', async (req, res, next) => {
  try {
    const article = await News.findOne({ slug: req.params.slug, status: 'published' }).lean();
    if (!article) return res.status(404).json({ message: 'Article not found' });
    res.json(article);
  } catch (err) {
    next(err);
  }
});

// Sponsors (Public)
router.get('/sponsors', async (_req, res, next) => {
  try {
    const sponsors = await Sponsor.find({ isActive: true }).sort({ displayOrder: 1 }).lean();
    res.json(sponsors);
  } catch (err) {
    next(err);
  }
});

export default router;
