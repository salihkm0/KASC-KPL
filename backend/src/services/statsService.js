import Player from '../models/Player.js';
import Match from '../models/Match.js';
import MatchEvent from '../models/MatchEvent.js';
import PlayerStatistics from '../models/PlayerStatistics.js';

/**
 * Recalculates PlayerStatistics from published Full Time matches
 * and active Live / Half Time matches.
 */
export const recalculatePlayerStats = async () => {
  const [players, countedMatches] = await Promise.all([
    Player.find().lean(),
    Match.find({
      $or: [
        { status: 'Full Time', isResultPublished: true },
        { status: { $in: ['Live', 'Half Time'] } },
      ],
    }).lean(),
  ]);

  const matchMap = new Map(countedMatches.map((m) => [String(m._id), m]));
  const matchIds = countedMatches.map((m) => m._id);

  const events = await MatchEvent.find({ match: { $in: matchIds } }).lean();

  const statsMap = new Map();
  for (const p of players) {
    statsMap.set(String(p._id), {
      player: p._id,
      team: p.team,
      appearances: 0,
      goals: 0,
      assists: 0,
      yellowCards: 0,
      redCards: 0,
      cleanSheets: 0,
      _position: p.position,
      _matchSet: new Set(),
    });
  }

  // Appearances from lineups + clean sheets for GK in published Full Time matches
  for (const m of countedMatches) {
    const homeLineup = (m.homeLineup || []).map(String);
    const awayLineup = (m.awayLineup || []).map(String);
    const isPublishedFT = m.status === 'Full Time' && m.isResultPublished;

    for (const pid of homeLineup) {
      const s = statsMap.get(pid);
      if (!s) continue;
      s._matchSet.add(String(m._id));
      if (isPublishedFT && s._position === 'GK' && (m.awayScore ?? 0) === 0) {
        s.cleanSheets += 1;
      }
    }

    for (const pid of awayLineup) {
      const s = statsMap.get(pid);
      if (!s) continue;
      s._matchSet.add(String(m._id));
      if (isPublishedFT && s._position === 'GK' && (m.homeScore ?? 0) === 0) {
        s.cleanSheets += 1;
      }
    }
  }

  // Events: goals, assists, cards, substitutions (subbed-in players also count as appearances)
  for (const ev of events) {
    if (!matchMap.has(String(ev.match))) continue;
    const pid = String(ev.player);
    const s = statsMap.get(pid);

    if (s) {
      s._matchSet.add(String(ev.match));
      if (ev.type === 'goal' || ev.type === 'penalty_goal') {
        s.goals += 1;
      } else if (ev.type === 'yellow_card') {
        s.yellowCards += 1;
      } else if (ev.type === 'red_card') {
        s.redCards += 1;
      }
    }

    if (ev.assistPlayer) {
      const assistStat = statsMap.get(String(ev.assistPlayer));
      if (assistStat) {
        assistStat._matchSet.add(String(ev.match));
        assistStat.assists += 1;
      }
    }

    if (ev.playerOut) {
      const outStat = statsMap.get(String(ev.playerOut));
      if (outStat) {
        outStat._matchSet.add(String(ev.match));
      }
    }
  }

  const bulkOps = [];
  for (const s of statsMap.values()) {
    const doc = {
      player: s.player,
      team: s.team,
      appearances: s._matchSet.size,
      goals: s.goals,
      assists: s.assists,
      yellowCards: s.yellowCards,
      redCards: s.redCards,
      cleanSheets: s.cleanSheets,
    };
    bulkOps.push({
      updateOne: {
        filter: { player: s.player },
        update: { $set: doc },
        upsert: true,
      },
    });
  }

  if (bulkOps.length > 0) {
    await PlayerStatistics.bulkWrite(bulkOps);
  }
};
