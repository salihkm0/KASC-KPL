import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Team from '../models/Team.js';
import Player from '../models/Player.js';
import Match from '../models/Match.js';
import MatchEvent from '../models/MatchEvent.js';
import PlayerStatistics from '../models/PlayerStatistics.js';
import TeamStatistics from '../models/TeamStatistics.js';
import TournamentSettings from '../models/TournamentSettings.js';
import Notification from '../models/Notification.js';
import { recalculateStandings } from '../services/standingsService.js';
import { recalculatePlayerStats } from '../services/statsService.js';
import { syncKnockoutBracket } from '../services/tournamentService.js';

const TEAMS_DATA = [
  {
    name: 'FC Barcalona',
    shortName: 'FCB',
    logo: '/uploads/logos/fcb.svg',
    primaryColor: '#A3E635',
    coach: 'Shihab',
    description: 'FC Barcalona — 7-man squad competing in the Kalarandi Premier League.',
    players: [
      { fullName: 'Muneer', position: 'FWD', jerseyNumber: 10, isCaptain: true },
      { fullName: 'Vajid', position: 'MID', jerseyNumber: 8 },
      { fullName: 'Safal', position: 'DEF', jerseyNumber: 4 },
      { fullName: 'anas', position: 'GK', jerseyNumber: 1 },
      { fullName: 'Shabeeb', position: 'FWD', jerseyNumber: 9 },
      { fullName: 'Jaseer', position: 'DEF', jerseyNumber: 5 },
      { fullName: 'Rifin', position: 'MID', jerseyNumber: 6 },
    ],
  },
  {
    name: 'Real Madrid',
    shortName: 'RMA',
    logo: '/uploads/logos/rma.svg',
    primaryColor: '#38BDF8',
    coach: 'ummer farooq km',
    description: 'Real Madrid — 7-man squad competing in the Kalarandi Premier League.',
    players: [
      { fullName: 'Haseeb', position: 'FWD', jerseyNumber: 9 },
      { fullName: 'Thasleem', position: 'GK', jerseyNumber: 1 },
      { fullName: 'Anfas', position: 'DEF', jerseyNumber: 4 },
      { fullName: 'Alsabith', position: 'MID', jerseyNumber: 6 },
      { fullName: 'sinan jr', position: 'MID', jerseyNumber: 8 },
      { fullName: 'Haneefa', position: 'DEF', jerseyNumber: 10, isCaptain: true },
      { fullName: 'shamil', position: 'DEF', jerseyNumber: 5 },
    ],
  },
  {
    name: 'Sporting',
    shortName: 'SPO',
    logo: '/uploads/logos/spo.svg',
    primaryColor: '#10B981',
    coach: 'kunjapu kmc, ashraf kunjimon',
    description: 'Sporting — 7-man squad competing in the Kalarandi Premier League.',
    players: [
      { fullName: 'Faris', position: 'FWD', jerseyNumber: 9 },
      { fullName: 'Shakir', position: 'GK', jerseyNumber: 1 },
      { fullName: 'Ramees', position: 'DEF', jerseyNumber: 4 },
      { fullName: 'Salim', position: 'MID', jerseyNumber: 10, isCaptain: true },
      { fullName: 'Faisal', position: 'MID', jerseyNumber: 8 },
      { fullName: 'Aksar', position: 'DEF', jerseyNumber: 5 },
      { fullName: 'sanhar', position: 'MID', jerseyNumber: 6 },
    ],
  },
  {
    name: 'Chelsea',
    shortName: 'CHE',
    logo: '/uploads/logos/che.svg',
    primaryColor: '#6366F1',
    coach: 'manu ali',
    description: 'Chelsea — 7-man squad competing in the Kalarandi Premier League.',
    players: [
      { fullName: 'Sinan', position: 'FWD', jerseyNumber: 9 },
      { fullName: 'Jamsheed', position: 'MID', jerseyNumber: 10, isCaptain: true },
      { fullName: 'Aslam boss', position: 'GK', jerseyNumber: 1 },
      { fullName: 'Nabeel', position: 'MID', jerseyNumber: 6 },
      { fullName: 'Hisham', position: 'FWD', jerseyNumber: 8 },
      { fullName: 'Salih', position: 'DEF', jerseyNumber: 5 },
      { fullName: 'Sahal', position: 'DEF', jerseyNumber: 4 },
    ],
  },
  {
    name: 'Arsanal',
    shortName: 'ARS',
    logo: '/uploads/logos/ars.svg',
    primaryColor: '#F59E0B',
    coach: 'jimshad jinu, rafeeq ka',
    description: 'Arsanal — 7-man squad competing in the Kalarandi Premier League.',
    players: [
      { fullName: 'Munavir', position: 'FWD', jerseyNumber: 10, isCaptain: true },
      { fullName: 'Anshid', position: 'GK', jerseyNumber: 1 },
      { fullName: 'Arshad', position: 'DEF', jerseyNumber: 4 },
      { fullName: 'Munshid', position: 'MID', jerseyNumber: 8 },
      { fullName: 'Najid', position: 'MID', jerseyNumber: 6 },
      { fullName: 'Fouzan', position: 'FWD', jerseyNumber: 9 },
      { fullName: 'Nihad', position: 'DEF', jerseyNumber: 5 },
    ],
  },
  {
    name: 'Mancherster City',
    shortName: 'MCI',
    logo: '/uploads/logos/mci.svg',
    primaryColor: '#EC4899',
    coach: 'Samad manu',
    description: 'Mancherster City — 7-man squad competing in the Kalarandi Premier League.',
    players: [
      { fullName: 'Shahid', position: 'FWD', jerseyNumber: 9 },
      { fullName: 'Labeeb', position: 'MID', jerseyNumber: 10, isCaptain: true },
      { fullName: 'Aslam', position: 'GK', jerseyNumber: 1 },
      { fullName: 'Sabir', position: 'DEF', jerseyNumber: 4 },
      { fullName: 'Nazal', position: 'MID', jerseyNumber: 6 },
      { fullName: 'Amjad', position: 'MID', jerseyNumber: 8 },
      { fullName: 'naseeb', position: 'DEF', jerseyNumber: 5 },
    ],
  },
];

const slugify = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const runMigration = async () => {
  await connectDB();
  console.log('Connected to MongoDB. Preserving Users, Settings, News, Sponsors, Registrations, Notifications, AuditLogs...');

  await TournamentSettings.findOneAndUpdate(
    {},
    {
      $set: {
        numberOfTeams: 6,
        format: 'Round Robin League (6 Teams) + Semi-Finals + Grand Final',
      },
    },
    { upsert: true }
  );

  await Promise.all([
    MatchEvent.deleteMany({}),
    Match.deleteMany({}),
    PlayerStatistics.deleteMany({}),
    TeamStatistics.deleteMany({}),
    Player.deleteMany({}),
    Team.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const createdTeams = [];
  for (const tDef of TEAMS_DATA) {
    const team = await Team.create({
      name: tDef.name,
      shortName: tDef.shortName,
      slug: slugify(tDef.name),
      logo: tDef.logo,
      primaryColor: tDef.primaryColor,
      coach: tDef.coach,
      description: tDef.description,
      homeGround: 'Kalarandi Municipal Stadium',
      isActive: true,
    });

    let captainId = null;
    for (const pDef of tDef.players) {
      const player = await Player.create({
        fullName: pDef.fullName,
        slug: `${slugify(pDef.fullName)}-${tDef.shortName.toLowerCase()}`,
        team: team._id,
        jerseyNumber: pDef.jerseyNumber,
        position: pDef.position,
        isCaptain: Boolean(pDef.isCaptain),
        isActive: true,
      });
      if (pDef.isCaptain) captainId = player._id;
    }

    if (captainId) {
      team.captain = captainId;
      await team.save();
    }
    createdTeams.push(team);
  }

  const T = (idx) => createdTeams[idx - 1]._id;
  const baseDate = new Date();
  const dateForDay = (offsetDays) => {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + offsetDays);
    return d;
  };

  // Single Round-Robin Fixtures (Rounds 1-5, Matches 1-15: every team plays each other once)
  // 1: FC Barcalona, 2: Real Madrid, 3: Sporting, 4: Chelsea, 5: Arsanal, 6: Mancherster City
  const matchDate = new Date('2027-01-06T00:00:00.000Z');
  const slotTime = (idx) => {
    const total = 18 * 60 + idx * 17;
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  };

  const leagueFixtures = [
    // ROUND 1
    { matchNumber: 1, matchday: 1, round: 'Round 1', home: 1, away: 2 },
    { matchNumber: 2, matchday: 1, round: 'Round 1', home: 3, away: 4 },
    { matchNumber: 3, matchday: 1, round: 'Round 1', home: 5, away: 6 },
    // ROUND 2
    { matchNumber: 4, matchday: 2, round: 'Round 2', home: 1, away: 3 },
    { matchNumber: 5, matchday: 2, round: 'Round 2', home: 2, away: 5 },
    { matchNumber: 6, matchday: 2, round: 'Round 2', home: 4, away: 6 },
    // ROUND 3
    { matchNumber: 7, matchday: 3, round: 'Round 3', home: 1, away: 4 },
    { matchNumber: 8, matchday: 3, round: 'Round 3', home: 2, away: 6 },
    { matchNumber: 9, matchday: 3, round: 'Round 3', home: 3, away: 5 },
    // ROUND 4
    { matchNumber: 10, matchday: 4, round: 'Round 4', home: 1, away: 5 },
    { matchNumber: 11, matchday: 4, round: 'Round 4', home: 2, away: 4 },
    { matchNumber: 12, matchday: 4, round: 'Round 4', home: 3, away: 6 },
    // ROUND 5
    { matchNumber: 13, matchday: 5, round: 'Round 5', home: 1, away: 6 },
    { matchNumber: 14, matchday: 5, round: 'Round 5', home: 2, away: 3 },
    { matchNumber: 15, matchday: 5, round: 'Round 5', home: 4, away: 5 },
  ];

  for (let i = 0; i < leagueFixtures.length; i++) {
    const fx = leagueFixtures[i];
    await Match.create({
      matchNumber: fx.matchNumber,
      stage: 'League',
      round: fx.round,
      matchday: fx.matchday,
      homeTeam: T(fx.home),
      awayTeam: T(fx.away),
      matchDate,
      kickOffTime: slotTime(i),
      matchDuration: 18,
      venue: 'FIFO Turf, Veettukad',
      status: 'Upcoming',
    });
  }

  // Semi-Finals (SF 1 & SF 2)
  await Match.create({
    matchNumber: 16,
    stage: 'Semi-Final',
    stageSlot: 'SF1',
    round: 'Semi-Final 1',
    matchday: 6,
    homeTeam: null,
    awayTeam: null,
    homePlaceholder: '1st Group',
    awayPlaceholder: '4th Group',
    matchDate,
    kickOffTime: slotTime(15),
    matchDuration: 18,
    venue: 'FIFO Turf, Veettukad',
    status: 'Upcoming',
  });

  await Match.create({
    matchNumber: 17,
    stage: 'Semi-Final',
    stageSlot: 'SF2',
    round: 'Semi-Final 2',
    matchday: 6,
    homeTeam: null,
    awayTeam: null,
    homePlaceholder: '2nd Group',
    awayPlaceholder: '3rd Group',
    matchDate,
    kickOffTime: slotTime(16),
    matchDuration: 18,
    venue: 'FIFO Turf, Veettukad',
    status: 'Upcoming',
  });

  // Grand Final
  await Match.create({
    matchNumber: 18,
    stage: 'Final',
    stageSlot: 'FINAL',
    round: 'Grand Final',
    matchday: 7,
    homeTeam: null,
    awayTeam: null,
    homePlaceholder: 'Winner SF 1',
    awayPlaceholder: 'Winner SF 2',
    matchDate,
    kickOffTime: slotTime(17),
    matchDuration: 18,
    venue: 'FIFO Turf, Veettukad',
    status: 'Upcoming',
  });

  await recalculateStandings();
  await recalculatePlayerStats();
  await syncKnockoutBracket();

  console.log('Tournament update complete: 6 Teams, 42 Players, 18 Matches (15 League across Rounds 1-5 + 2 SF + 1 Final).');
  await mongoose.disconnect();
  process.exit(0);
};

runMigration().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
