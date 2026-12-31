import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Team from '../models/Team.js';
import Player from '../models/Player.js';
import Match from '../models/Match.js';
import MatchEvent from '../models/MatchEvent.js';
import PlayerStatistics from '../models/PlayerStatistics.js';
import TeamStatistics from '../models/TeamStatistics.js';
import TournamentSettings from '../models/TournamentSettings.js';
import News from '../models/News.js';
import Sponsor from '../models/Sponsor.js';
import Registration from '../models/Registration.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';
import { recalculateStandings } from '../services/standingsService.js';
import { recalculatePlayerStats } from '../services/statsService.js';

const TEAM_DEFS = [
  {
    name: 'Kalarandi United FC',
    shortName: 'KUF',
    primaryColor: '#A3E635',
    coach: 'Ramesh Nair',
    homeGround: 'Kalarandi Municipal Stadium',
    foundedYear: 2018,
    description: 'The reigning powerhouse of Kalarandi football, known for high-pressing attacking football and a fierce home support.',
  },
  {
    name: 'Royal Strikers Kalarandi',
    shortName: 'RSK',
    primaryColor: '#38BDF8',
    coach: 'Faisal Rahman',
    homeGround: 'Royal Turf Arena',
    foundedYear: 2019,
    description: 'Built on technical midfield mastery and rapid counter-attacks, Royal Strikers are perennial title contenders.',
  },
  {
    name: 'Emerald Valley FC',
    shortName: 'EVF',
    primaryColor: '#10B981',
    coach: 'Suresh Menon',
    homeGround: 'Valley Sports Ground',
    foundedYear: 2020,
    description: 'A youth-centric club famous for developing academy talent and disciplined defensive organization.',
  },
  {
    name: 'Northern Lions SC',
    shortName: 'NLS',
    primaryColor: '#F59E0B',
    coach: 'Arjun Verma',
    homeGround: 'Lions Den Park',
    foundedYear: 2017,
    description: 'One of the oldest local clubs in the region with a proud heritage of physical, direct football.',
  },
  {
    name: 'Coastal Dynamos',
    shortName: 'CDY',
    primaryColor: '#6366F1',
    coach: 'Vikram Das',
    homeGround: 'Harbour View Pitch',
    foundedYear: 2021,
    description: 'Known for flair, pace on the wings, and electrifying late-game comebacks.',
  },
  {
    name: 'Metro Rangers FC',
    shortName: 'MRF',
    primaryColor: '#EC4899',
    coach: 'Kiran Mathew',
    homeGround: 'Metro Athletics Bowl',
    foundedYear: 2019,
    description: 'Tactically adaptable and resilient, Metro Rangers thrive in high-pressure derby fixtures.',
  },
  {
    name: 'Highland Rovers',
    shortName: 'HLR',
    primaryColor: '#F97316',
    coach: 'Deepak Krishnan',
    homeGround: 'Highland Crest Ground',
    foundedYear: 2022,
    description: 'Ambitious newcomers bringing modern analytics and relentless energy to the KPL.',
  },
  {
    name: 'Sunrise Athletic',
    shortName: 'SUN',
    primaryColor: '#14B8A6',
    coach: 'Nikhil Thomas',
    homeGround: 'Sunrise Community Stadium',
    foundedYear: 2020,
    description: 'Community-owned club celebrated for sportsmanship, possession play, and passionate fans.',
  },
];

const FIRST_NAMES = [
  'Aarav', 'Rohan', 'Zaid', 'Kiran', 'Vikram', 'Nikhil', 'Siddharth', 'Farhan',
  'Adnan', 'Rahul', 'Ashwin', 'Dev', 'Imran', 'Sanjay', 'Pranav', 'Jithin',
  'Harish', 'Salman', 'Vishal', 'Manoj', 'Anas', 'Tarun', 'Gaurav', 'Bilal',
];

const LAST_NAMES = [
  'Sharma', 'Nair', 'Khan', 'Patel', 'Menon', 'Verma', 'Das', 'Mathew',
  'Thomas', 'Ali', 'Reddy', 'Joshi', 'Rao', 'Pillai', 'Iyer', 'Sheikh',
  'Kulkarni', 'Bhat', 'Gupta', 'Choudhary', 'Kappor', 'Joseph', 'Hussain', 'Sen',
];

const POSITIONS = ['GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD'];
const JERSEYS = [1, 2, 4, 5, 3, 6, 8, 10, 7, 9, 11];

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const seed = async () => {
  await connectDB();
  console.log('Clearing existing KPL collections...');

  await Promise.all([
    User.deleteMany({}),
    Team.deleteMany({}),
    Player.deleteMany({}),
    Match.deleteMany({}),
    MatchEvent.deleteMany({}),
    PlayerStatistics.deleteMany({}),
    TeamStatistics.deleteMany({}),
    TournamentSettings.deleteMany({}),
    News.deleteMany({}),
    Sponsor.deleteMany({}),
    Registration.deleteMany({}),
    Notification.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);

  // 1. Admin Users
  const adminUser = await User.create({
    name: 'KPL Tournament Director',
    email: 'admin@kpl.org',
    password: 'KplAdmin@2027',
    role: 'super_admin',
  });

  await User.create({
    name: 'KPL Match Official',
    email: 'official@kpl.org',
    password: 'KplOfficial@2027',
    role: 'match_official',
  });

  // 2. Tournament Settings (startDate 12 days in the future for Countdown, or season opening)
  const now = new Date();
  const futureOpening = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  const seasonEnd = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);

  await TournamentSettings.create({
    tournamentName: 'Kalarandi Premier League',
    shortName: 'KPL',
    season: 'Season 2027',
    tagline: 'Where Local Legends Rise',
    bannerImage:
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1920&q=80',
    startDate: futureOpening,
    endDate: seasonEnd,
    numberOfTeams: 8,
    format: 'Double Round Robin + Playoffs',
    pointsForWin: 3,
    pointsForDraw: 1,
    pointsForLoss: 0,
    matchDuration: 90,
    defaultVenue: 'Kalarandi Municipal Stadium',
    registrationEnabled: true,
    contactEmail: 'hello@kplfootball.org',
    contactPhone: '+91 98765 43210',
    contactAddress: 'Kalarandi Municipal Stadium Complex, Main Road, Kalarandi',
  });

  // 3. Teams & Players
  const createdTeams = [];
  const playersByTeam = new Map();

  for (let tIdx = 0; tIdx < TEAM_DEFS.length; tIdx++) {
    const def = TEAM_DEFS[tIdx];
    const team = await Team.create({
      ...def,
      slug: slugify(def.name),
      isActive: true,
    });
    createdTeams.push(team);

    const teamPlayers = [];
    for (let pIdx = 0; pIdx < 11; pIdx++) {
      const fn = FIRST_NAMES[(tIdx * 7 + pIdx * 3) % FIRST_NAMES.length];
      const ln = LAST_NAMES[(tIdx * 5 + pIdx * 2) % LAST_NAMES.length];
      const fullName = `${fn} ${ln}`;
      const age = 19 + ((tIdx + pIdx) % 11);

      const player = await Player.create({
        fullName,
        slug: `${slugify(fullName)}-${def.shortName.toLowerCase()}-${JERSEYS[pIdx]}`,
        team: team._id,
        jerseyNumber: JERSEYS[pIdx],
        position: POSITIONS[pIdx],
        age,
        nationality: 'India',
        isCaptain: pIdx === 7, // #10 is Captain
        isViceCaptain: pIdx === 2, // #4 is Vice-Captain
        phone: `+91 98000 ${String(tIdx * 100 + pIdx).padStart(5, '0')}`,
        address: `Sector ${tIdx + 1}, Kalarandi`,
      });
      teamPlayers.push(player);
    }

    team.captain = teamPlayers[7]._id;
    await team.save();
    playersByTeam.set(String(team._id), teamPlayers);
  }

  // 4. Matches & Events
  const daysAgo = (d) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
  const daysAhead = (d) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  const completedFixtures = [
    { h: 0, a: 1, hs: 3, as: 1, days: 5, venue: 'Kalarandi Municipal Stadium' },
    { h: 2, a: 3, hs: 1, as: 1, days: 5, venue: 'Valley Sports Ground' },
    { h: 4, a: 5, hs: 2, as: 0, days: 4, venue: 'Harbour View Pitch' },
    { h: 6, a: 7, hs: 0, as: 2, days: 4, venue: 'Highland Crest Ground' },
  ];

  let matchNumber = 1;
  for (const fx of completedFixtures) {
    const home = createdTeams[fx.h];
    const away = createdTeams[fx.a];
    const hPlayers = playersByTeam.get(String(home._id));
    const aPlayers = playersByTeam.get(String(away._id));

    const match = await Match.create({
      matchNumber: matchNumber++,
      round: 'Matchday 1',
      matchday: 1,
      homeTeam: home._id,
      awayTeam: away._id,
      matchDate: daysAgo(fx.days),
      kickOffTime: '16:30',
      venue: fx.venue,
      status: 'Full Time',
      homeScore: fx.hs,
      awayScore: fx.as,
      currentMinute: 90,
      isResultPublished: true,
      homeLineup: hPlayers.map((p) => p._id),
      awayLineup: aPlayers.map((p) => p._id),
      manOfTheMatch: fx.hs >= fx.as ? hPlayers[9]._id : aPlayers[9]._id,
      matchReport: `${home.name} and ${away.name} delivered an intense opening clash at ${fx.venue} ending ${fx.hs}-${fx.as}.`,
      stats: {
        homePossession: 54,
        awayPossession: 46,
        homeShots: 14,
        awayShots: 9,
        homeShotsOnTarget: 6,
        awayShotsOnTarget: 4,
        homeCorners: 6,
        awayCorners: 3,
        homeFouls: 10,
        awayFouls: 12,
      },
    });

    // Add goal events matching exact scores
    for (let g = 0; g < fx.hs; g++) {
      await MatchEvent.create({
        match: match._id,
        team: home._id,
        type: 'goal',
        minute: 18 + g * 23,
        player: hPlayers[9 - (g % 2)]._id,
        assistPlayer: hPlayers[7]._id,
      });
    }
    for (let g = 0; g < fx.as; g++) {
      await MatchEvent.create({
        match: match._id,
        team: away._id,
        type: 'goal',
        minute: 31 + g * 29,
        player: aPlayers[10 - (g % 2)]._id,
        assistPlayer: aPlayers[6]._id,
      });
    }
    // Add a yellow card
    await MatchEvent.create({
      match: match._id,
      team: away._id,
      type: 'yellow_card',
      minute: 62,
      player: aPlayers[2]._id,
      notes: 'Tactical foul',
    });
  }

  // Live Match (Matchday 2)
  const liveHome = createdTeams[0];
  const liveAway = createdTeams[2];
  const liveHPlayers = playersByTeam.get(String(liveHome._id));
  const liveAPlayers = playersByTeam.get(String(liveAway._id));

  const liveMatch = await Match.create({
    matchNumber: matchNumber++,
    round: 'Matchday 2',
    matchday: 2,
    homeTeam: liveHome._id,
    awayTeam: liveAway._id,
    matchDate: now,
    kickOffTime: '15:30',
    venue: 'Kalarandi Municipal Stadium',
    status: 'Live',
    homeScore: 2,
    awayScore: 1,
    currentMinute: 67,
    timerRunning: true,
    timerStartedAt: now,
    isResultPublished: false,
    homeLineup: liveHPlayers.map((p) => p._id),
    awayLineup: liveAPlayers.map((p) => p._id),
    stats: {
      homePossession: 58,
      awayPossession: 42,
      homeShots: 11,
      awayShots: 7,
      homeShotsOnTarget: 5,
      awayShotsOnTarget: 3,
      homeCorners: 5,
      awayCorners: 2,
      homeFouls: 7,
      awayFouls: 9,
    },
  });

  await MatchEvent.create([
    {
      match: liveMatch._id,
      team: liveHome._id,
      type: 'goal',
      minute: 14,
      player: liveHPlayers[9]._id,
      assistPlayer: liveHPlayers[7]._id,
    },
    {
      match: liveMatch._id,
      team: liveAway._id,
      type: 'goal',
      minute: 38,
      player: liveAPlayers[10]._id,
      assistPlayer: liveAPlayers[6]._id,
    },
    {
      match: liveMatch._id,
      team: liveAway._id,
      type: 'yellow_card',
      minute: 51,
      player: liveAPlayers[3]._id,
      notes: 'Late challenge',
    },
    {
      match: liveMatch._id,
      team: liveHome._id,
      type: 'goal',
      minute: 61,
      player: liveHPlayers[8]._id,
      assistPlayer: liveHPlayers[9]._id,
    },
  ]);

  // Upcoming Fixtures (Matchday 2 & 3)
  const upcomingFixtures = [
    { h: 1, a: 3, md: 2, days: 1, time: '16:00', venue: 'Royal Turf Arena' },
    { h: 4, a: 6, md: 2, days: 2, time: '18:30', venue: 'Harbour View Pitch' },
    { h: 5, a: 7, md: 2, days: 2, time: '16:00', venue: 'Metro Athletics Bowl' },
    { h: 0, a: 4, md: 3, days: 6, time: '19:00', venue: 'Kalarandi Municipal Stadium' },
    { h: 1, a: 2, md: 3, days: 7, time: '16:30', venue: 'Royal Turf Arena' },
    { h: 3, a: 7, md: 3, days: 7, time: '19:00', venue: 'Lions Den Park' },
    { h: 5, a: 6, md: 3, days: 8, time: '16:30', venue: 'Metro Athletics Bowl' },
  ];

  for (const fx of upcomingFixtures) {
    await Match.create({
      matchNumber: matchNumber++,
      round: `Matchday ${fx.md}`,
      matchday: fx.md,
      homeTeam: createdTeams[fx.h]._id,
      awayTeam: createdTeams[fx.a]._id,
      matchDate: daysAhead(fx.days),
      kickOffTime: fx.time,
      venue: fx.venue,
      status: 'Upcoming',
    });
  }

  // 5. News Articles
  await News.create([
    {
      title: 'KPL Season 2027 Kicks Off with Electric Opening Weekend',
      slug: 'kpl-season-2027-kicks-off',
      summary: 'Eight premier local clubs battle for glory across 14 action-packed matchdays at Kalarandi Municipal Stadium.',
      content:
        'The Kalarandi Premier League (KPL) Season 2027 has officially kicked off in front of a packed Kalarandi Municipal Stadium. With 8 clubs, 88 registered athletes, and a revamped league-plus-playoff format, fans can expect thrilling football every week.\n\nReigning favorites Kalarandi United FC opened their campaign with a dominant 3-1 victory over Royal Strikers Kalarandi, while Sunrise Athletic stunned Highland Rovers on the road.',
      category: 'Tournament Announcement',
      image: 'https://images.unsplash.com/photo-1518091043644-c1d4457512c6?auto=format&fit=crop&w=1200&q=80',
      status: 'published',
      isFeatured: true,
      author: adminUser._id,
    },
    {
      title: 'Matchday 1 Report: Kalarandi United Statement Win Over Royal Strikers',
      slug: 'matchday-1-kuf-vs-rsk-report',
      summary: 'A clinical attacking display saw KUF claim all three points in the season curtain-raiser.',
      content:
        'Kalarandi United FC sent a clear message to the rest of the league with a 3-1 triumph over Royal Strikers. High pressing forced early turnovers and clinical finishing sealed the victory before the 70th minute.',
      category: 'Match Report',
      image: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=1200&q=80',
      status: 'published',
      author: adminUser._id,
    },
    {
      title: 'Public Player & Volunteer Registrations Now Open for Mid-Season Window',
      slug: 'registrations-open-season-2027',
      summary: 'Aspiring local players and matchday volunteers can now submit applications online through the official KPL portal.',
      content:
        'The KPL Organizing Committee is pleased to announce that online registrations for reserve players and tournament volunteers are now open. Visit the Registration page to submit your details for review.',
      category: 'Important Notice',
      image: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1200&q=80',
      status: 'published',
      author: adminUser._id,
    },
  ]);

  // 6. Sponsors
  await Sponsor.create([
    { name: 'Apex Energy Corp', category: 'Title Sponsor', website: 'https://example.com', displayOrder: 1 },
    { name: 'Kalarandi Bank', category: 'Principal Partner', website: 'https://example.com', displayOrder: 2 },
    { name: 'Velocity Sportswear', category: 'Kit Partner', website: 'https://example.com', displayOrder: 3 },
    { name: 'Metro Telecom', category: 'Official Partner', website: 'https://example.com', displayOrder: 4 },
    { name: 'Kalarandi Sports TV', category: 'Media Partner', website: 'https://example.com', displayOrder: 5 },
  ]);

  // 7. Sample Registrations
  await Registration.create([
    {
      type: 'player',
      status: 'pending',
      applicantName: 'Sameer Krishnan',
      email: 'sameer.k@example.com',
      phone: '+91 98111 22334',
      position: 'MID',
      jerseyNumber: 14,
      preferredTeam: createdTeams[0]._id,
      notes: 'District U-21 midfielder looking for squad trial.',
    },
    {
      type: 'volunteer',
      status: 'pending',
      applicantName: 'Meera Nair',
      email: 'meera.n@example.com',
      phone: '+91 98222 33445',
      volunteerRole: 'Matchday Operations & Media',
      availability: 'Weekends',
    },
  ]);

  // 8. Notifications
  await Notification.create([
    {
      title: 'LIVE NOW: Kalarandi United FC vs Emerald Valley FC',
      message: 'Tune into the Live Match Centre for real-time commentary and stats!',
      type: 'live_alert',
      match: liveMatch._id,
    },
    {
      title: 'Matchday 2 Tickets & Gate Information',
      message: 'Gates open 90 minutes before kick-off at Kalarandi Municipal Stadium.',
      type: 'announcement',
    },
  ]);

  // 9. Recalculate Standings & Player Statistics
  await recalculateStandings();
  await recalculatePlayerStats();

  console.log('KPL Seed completed successfully!');
  console.log('Admin Login: admin@kpl.org / KplAdmin@2027');
  console.log('Official Login: official@kpl.org / KplOfficial@2027');
  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
