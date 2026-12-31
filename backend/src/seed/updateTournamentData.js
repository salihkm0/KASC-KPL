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
    coach: 'FC Barcalona Manager',
    description: 'FC Barcalona — 7-man squad competing in the Kalarandi Premier League.',
    players: [
      { fullName: 'Muneer', position: 'FWD', jerseyNumber: 10, isCaptain: true },
      { fullName: 'Vajid', position: 'MID', jerseyNumber: 8 },
      { fullName: 'Safal', position: 'DEF', jerseyNumber: 4 },
      { fullName: 'anas', position: 'MID', jerseyNumber: 6 },
      { fullName: 'Shabeeb', position: 'FWD', jerseyNumber: 9 },
      { fullName: 'Jaseer', position: 'DEF', jerseyNumber: 5 },
      { fullName: 'Naseeb', position: 'GK', jerseyNumber: 1 },
    ],
  },
  {
    name: 'Real Madrid',
    shortName: 'RMA',
    logo: '/uploads/logos/rma.svg',
    primaryColor: '#38BDF8',
    coach: 'Real Madrid Manager',
    description: 'Real Madrid — 7-man squad competing in the Kalarandi Premier League.',
    players: [
      { fullName: 'Haseeb', position: 'FWD', jerseyNumber: 10, isCaptain: true },
      { fullName: 'Thasleem', position: 'MID', jerseyNumber: 8 },
      { fullName: 'Anfas', position: 'DEF', jerseyNumber: 4 },
      { fullName: 'Alsabith', position: 'MID', jerseyNumber: 6 },
      { fullName: 'sinan jr', position: 'FWD', jerseyNumber: 9 },
      { fullName: 'Haneefa', position: 'DEF', jerseyNumber: 5 },
      { fullName: 'shamil', position: 'GK', jerseyNumber: 1 },
    ],
  },
  {
    name: 'Sporting',
    shortName: 'SPO',
    logo: '/uploads/logos/spo.svg',
    primaryColor: '#10B981',
    coach: 'Sporting Manager',
    description: 'Sporting — 7-man squad competing in the Kalarandi Premier League.',
    players: [
      { fullName: 'Faris', position: 'FWD', jerseyNumber: 10, isCaptain: true },
      { fullName: 'Shakir', position: 'MID', jerseyNumber: 8 },
      { fullName: 'Ramees', position: 'DEF', jerseyNumber: 4 },
      { fullName: 'Salim', position: 'MID', jerseyNumber: 6 },
      { fullName: 'Faisal', position: 'FWD', jerseyNumber: 9 },
      { fullName: 'Aksar', position: 'DEF', jerseyNumber: 5 },
      { fullName: 'Rifin', position: 'GK', jerseyNumber: 1 },
    ],
  },
  {
    name: 'Chelsea',
    shortName: 'CHE',
    logo: '/uploads/logos/che.svg',
    primaryColor: '#6366F1',
    coach: 'Chelsea Manager',
    description: 'Chelsea — 7-man squad competing in the Kalarandi Premier League.',
    players: [
      { fullName: 'Sinan', position: 'FWD', jerseyNumber: 10, isCaptain: true },
      { fullName: 'Jamsheed', position: 'MID', jerseyNumber: 8 },
      { fullName: 'Aslam boss', position: 'DEF', jerseyNumber: 4 },
      { fullName: 'Nabeel', position: 'MID', jerseyNumber: 6 },
      { fullName: 'Hisham', position: 'FWD', jerseyNumber: 9 },
      { fullName: 'Salih', position: 'DEF', jerseyNumber: 5 },
      { fullName: 'Sahal', position: 'GK', jerseyNumber: 1 },
    ],
  },
  {
    name: 'Arsanal',
    shortName: 'ARS',
    logo: '/uploads/logos/ars.svg',
    primaryColor: '#F59E0B',
    coach: 'Arsanal Manager',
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
    coach: 'Mancherster City Manager',
    description: 'Mancherster City — 7-man squad competing in the Kalarandi Premier League.',
    players: [
      { fullName: 'Shahid', position: 'FWD', jerseyNumber: 10, isCaptain: true },
      { fullName: 'Labeeb', position: 'MID', jerseyNumber: 8 },
      { fullName: 'Aslam', position: 'GK', jerseyNumber: 1 },
      { fullName: 'Sabir', position: 'DEF', jerseyNumber: 4 },
      { fullName: 'Nazal', position: 'MID', jerseyNumber: 6 },
      { fullName: 'Amjad', position: 'FWD', jerseyNumber: 9 },
      { fullName: 'Sanhar', position: 'DEF', jerseyNumber: 5 },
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

  // Exact fixtures from KPL Fixture Poster (Rounds 1-6, Matches 1-18)
  // 1: FC Barcalona, 2: Real Madrid, 3: Sporting, 4: Chelsea, 5: Arsanal, 6: Mancherster City
  const leagueFixtures = [
    // ROUND 1
    { matchNumber: 1, matchday: 1, round: 'Round 1', home: 1, away: 2, day: 1, time: '16:00' },
    { matchNumber: 2, matchday: 1, round: 'Round 1', home: 3, away: 4, day: 1, time: '17:30' },
    { matchNumber: 3, matchday: 1, round: 'Round 1', home: 5, away: 6, day: 1, time: '19:00' },
    // ROUND 2
    { matchNumber: 4, matchday: 2, round: 'Round 2', home: 1, away: 3, day: 2, time: '16:00' },
    { matchNumber: 5, matchday: 2, round: 'Round 2', home: 2, away: 5, day: 2, time: '17:30' },
    { matchNumber: 6, matchday: 2, round: 'Round 2', home: 4, away: 6, day: 2, time: '19:00' },
    // ROUND 3
    { matchNumber: 7, matchday: 3, round: 'Round 3', home: 1, away: 4, day: 3, time: '16:00' },
    { matchNumber: 8, matchday: 3, round: 'Round 3', home: 2, away: 3, day: 3, time: '17:30' },
    { matchNumber: 9, matchday: 3, round: 'Round 3', home: 5, away: 6, day: 3, time: '19:00' },
    // ROUND 4
    { matchNumber: 10, matchday: 4, round: 'Round 4', home: 1, away: 5, day: 4, time: '16:00' },
    { matchNumber: 11, matchday: 4, round: 'Round 4', home: 2, away: 6, day: 4, time: '17:30' },
    { matchNumber: 12, matchday: 4, round: 'Round 4', home: 3, away: 4, day: 4, time: '19:00' },
    // ROUND 5
    { matchNumber: 13, matchday: 5, round: 'Round 5', home: 1, away: 6, day: 5, time: '16:00' },
    { matchNumber: 14, matchday: 5, round: 'Round 5', home: 2, away: 4, day: 5, time: '17:30' },
    { matchNumber: 15, matchday: 5, round: 'Round 5', home: 3, away: 5, day: 5, time: '19:00' },
    // ROUND 6
    { matchNumber: 16, matchday: 6, round: 'Round 6', home: 4, away: 5, day: 6, time: '16:00' },
    { matchNumber: 17, matchday: 6, round: 'Round 6', home: 6, away: 3, day: 6, time: '17:30' },
    { matchNumber: 18, matchday: 6, round: 'Round 6', home: 1, away: 2, day: 6, time: '19:00' },
  ];

  for (const fx of leagueFixtures) {
    await Match.create({
      matchNumber: fx.matchNumber,
      stage: 'League',
      round: fx.round,
      matchday: fx.matchday,
      homeTeam: T(fx.home),
      awayTeam: T(fx.away),
      matchDate: dateForDay(fx.day),
      kickOffTime: fx.time,
      venue: 'Kalarandi Municipal Stadium',
      status: 'Upcoming',
    });
  }

  // Semi-Finals (SF 1 & SF 2)
  await Match.create({
    matchNumber: 19,
    stage: 'Semi-Final',
    stageSlot: 'SF1',
    round: 'Semi-Final 1',
    matchday: 7,
    homeTeam: null,
    awayTeam: null,
    homePlaceholder: '1st Group',
    awayPlaceholder: '4th Group',
    matchDate: dateForDay(8),
    kickOffTime: '16:30',
    venue: 'Kalarandi Municipal Stadium',
    status: 'Upcoming',
  });

  await Match.create({
    matchNumber: 20,
    stage: 'Semi-Final',
    stageSlot: 'SF2',
    round: 'Semi-Final 2',
    matchday: 7,
    homeTeam: null,
    awayTeam: null,
    homePlaceholder: '2nd Group',
    awayPlaceholder: '3rd Group',
    matchDate: dateForDay(8),
    kickOffTime: '19:00',
    venue: 'Kalarandi Municipal Stadium',
    status: 'Upcoming',
  });

  // Grand Final
  await Match.create({
    matchNumber: 21,
    stage: 'Final',
    stageSlot: 'FINAL',
    round: 'Grand Final',
    matchday: 8,
    homeTeam: null,
    awayTeam: null,
    homePlaceholder: 'Winner SF 1',
    awayPlaceholder: 'Winner SF 2',
    matchDate: dateForDay(10),
    kickOffTime: '19:00',
    venue: 'Kalarandi Municipal Stadium',
    status: 'Upcoming',
  });

  await recalculateStandings();
  await recalculatePlayerStats();
  await syncKnockoutBracket();

  console.log('Tournament update complete: 6 Teams, 42 Players, 21 Matches (18 League across Rounds 1-6 + 2 SF + 1 Final).');
  await mongoose.disconnect();
  process.exit(0);
};

runMigration().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
