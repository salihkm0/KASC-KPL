import Team from '../models/Team.js';
import Match from '../models/Match.js';
import MatchEvent from '../models/MatchEvent.js';
import TeamStatistics from '../models/TeamStatistics.js';
import TournamentSettings from '../models/TournamentSettings.js';

/**
 * Recalculates TeamStatistics and league standings strictly from
 * published Full Time League-stage matches.
 * Sorts by: 1. Points, 2. Goal Difference, 3. Goals Scored, 4. Head-to-Head result.
 */
export const recalculateStandings = async () => {
  const [teams, publishedLeagueMatches, settings, cardEvents] = await Promise.all([
    Team.find({ isActive: true }).lean(),
    Match.find({ stage: 'League', status: 'Full Time', isResultPublished: true })
      .sort({ matchDate: 1 })
      .lean(),
    TournamentSettings.findOne().lean(),
    MatchEvent.find({ type: { $in: ['yellow_card', 'red_card'] } }).lean(),
  ]);

  const winPts = settings?.pointsForWin ?? 3;
  const drawPts = settings?.pointsForDraw ?? 1;
  const lossPts = settings?.pointsForLoss ?? 0;

  const publishedMatchIds = new Set(publishedLeagueMatches.map((m) => String(m._id)));
  const statsMap = new Map();

  for (const team of teams) {
    statsMap.set(String(team._id), {
      team: team._id,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0,
      cleanSheets: 0,
      yellowCards: 0,
      redCards: 0,
      form: [],
    });
  }

  for (const match of publishedLeagueMatches) {
    if (!match.homeTeam || !match.awayTeam) continue;
    const homeId = String(match.homeTeam);
    const awayId = String(match.awayTeam);
    const home = statsMap.get(homeId);
    const away = statsMap.get(awayId);

    const hg = match.homeScore ?? 0;
    const ag = match.awayScore ?? 0;

    if (home) {
      home.played += 1;
      home.goalsFor += hg;
      home.goalsAgainst += ag;
      if (ag === 0) home.cleanSheets += 1;
      if (hg > ag) {
        home.won += 1;
        home.points += winPts;
        home.form.push('W');
      } else if (hg === ag) {
        home.drawn += 1;
        home.points += drawPts;
        home.form.push('D');
      } else {
        home.lost += 1;
        home.points += lossPts;
        home.form.push('L');
      }
    }

    if (away) {
      away.played += 1;
      away.goalsFor += ag;
      away.goalsAgainst += hg;
      if (hg === 0) away.cleanSheets += 1;
      if (ag > hg) {
        away.won += 1;
        away.points += winPts;
        away.form.push('W');
      } else if (ag === hg) {
        away.drawn += 1;
        away.points += drawPts;
        away.form.push('D');
      } else {
        away.lost += 1;
        away.points += lossPts;
        away.form.push('L');
      }
    }
  }

  for (const ev of cardEvents) {
    if (!publishedMatchIds.has(String(ev.match))) continue;
    const t = statsMap.get(String(ev.team));
    if (!t) continue;
    if (ev.type === 'yellow_card') t.yellowCards += 1;
    if (ev.type === 'red_card') t.redCards += 1;
  }

  const bulkOps = [];
  for (const stat of statsMap.values()) {
    stat.goalDifference = stat.goalsFor - stat.goalsAgainst;
    stat.form = stat.form.slice(-5);
    bulkOps.push({
      updateOne: {
        filter: { team: stat.team },
        update: { $set: stat },
        upsert: true,
      },
    });
  }

  if (bulkOps.length > 0) {
    await TeamStatistics.bulkWrite(bulkOps);
  }

  return getStandingsTable();
};

const compareHeadToHead = (teamAId, teamBId, leagueMatches) => {
  let aPts = 0;
  let bPts = 0;
  let aGd = 0;
  let bGd = 0;

  for (const m of leagueMatches) {
    const h = String(m.homeTeam);
    const a = String(m.awayTeam);
    if ((h === teamAId && a === teamBId) || (h === teamBId && a === teamAId)) {
      const hg = m.homeScore ?? 0;
      const ag = m.awayScore ?? 0;
      if (h === teamAId) {
        aGd += hg - ag;
        bGd += ag - hg;
        if (hg > ag) aPts += 3;
        else if (ag > hg) bPts += 3;
        else {
          aPts += 1;
          bPts += 1;
        }
      } else {
        bGd += hg - ag;
        aGd += ag - hg;
        if (hg > ag) bPts += 3;
        else if (ag > hg) aPts += 3;
        else {
          aPts += 1;
          bPts += 1;
        }
      }
    }
  }

  if (bPts !== aPts) return bPts - aPts;
  return bGd - aGd;
};

export const getStandingsTable = async () => {
  const [rows, leagueMatches] = await Promise.all([
    TeamStatistics.find()
      .populate({
        path: 'team',
        match: { isActive: true },
        select: 'name shortName slug logo primaryColor coach',
      })
      .lean(),
    Match.find({ stage: 'League', status: 'Full Time', isResultPublished: true }).lean(),
  ]);

  const valid = rows.filter((r) => r.team);
  valid.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    const h2h = compareHeadToHead(String(a.team._id), String(b.team._id), leagueMatches);
    if (h2h !== 0) return h2h;
    return a.team.name.localeCompare(b.team.name);
  });

  return valid.map((row, idx) => ({
    position: idx + 1,
    qualifiedForSemiFinal: idx < 4,
    ...row,
  }));
};
