import Match from '../models/Match.js';
import { getStandingsTable } from './standingsService.js';

/**
 * Resolves the winner of a knockout match (including penalty shootout if tied).
 */
export const resolveMatchWinner = (match) => {
  if (!match || match.status !== 'Full Time' || !match.isResultPublished) return null;
  if (!match.homeTeam || !match.awayTeam) return null;

  const hg = match.homeScore ?? 0;
  const ag = match.awayScore ?? 0;

  if (hg > ag) return match.homeTeam._id || match.homeTeam;
  if (ag > hg) return match.awayTeam._id || match.awayTeam;

  if (match.decidedByPenalties) {
    const hp = match.homePenalties ?? 0;
    const ap = match.awayPenalties ?? 0;
    if (hp > ap) return match.homeTeam._id || match.homeTeam;
    if (ap > hp) return match.awayTeam._id || match.awayTeam;
  }

  return null;
};

/**
 * Synchronizes Semi-Final and Grand Final matchups automatically:
 * - Semi-Finals only populate once ALL 10 League Stage matches are Full Time & published.
 *   If league stage is incomplete, SF1 & SF2 teams are reset to null (TBD).
 * - Grand Final only populates once BOTH SF1 and SF2 have confirmed winners.
 */
export const syncKnockoutBracket = async () => {
  const [leagueMatches, sf1, sf2, finalMatch] = await Promise.all([
    Match.find({ stage: 'League' }).lean(),
    Match.findOne({ stageSlot: 'SF1' }),
    Match.findOne({ stageSlot: 'SF2' }),
    Match.findOne({ stageSlot: 'FINAL' }),
  ]);

  const totalLeagueMatches = leagueMatches.length;
  const completedLeagueMatches = leagueMatches.filter(
    (m) => m.status === 'Full Time' && m.isResultPublished
  ).length;

  const leagueCompleted = totalLeagueMatches > 0 && completedLeagueMatches === totalLeagueMatches;

  if (sf1 && sf2) {
    if (leagueCompleted) {
      const standings = await getStandingsTable();
      if (standings.length >= 4) {
        sf1.homeTeam = standings[0].team._id;
        sf1.awayTeam = standings[3].team._id;
        sf2.homeTeam = standings[1].team._id;
        sf2.awayTeam = standings[2].team._id;
        await Promise.all([sf1.save(), sf2.save()]);
      }
    } else {
      // Do not allow semi-final qualification before league stage is completed
      if (sf1.homeTeam || sf1.awayTeam) {
        sf1.homeTeam = null;
        sf1.awayTeam = null;
        await sf1.save();
      }
      if (sf2.homeTeam || sf2.awayTeam) {
        sf2.homeTeam = null;
        sf2.awayTeam = null;
        await sf2.save();
      }
    }
  }

  // Update winners on SF1 & SF2 if completed
  if (sf1) {
    sf1.winner = resolveMatchWinner(sf1);
    await sf1.save();
  }
  if (sf2) {
    sf2.winner = resolveMatchWinner(sf2);
    await sf2.save();
  }

  if (finalMatch) {
    if (leagueCompleted && sf1?.winner && sf2?.winner) {
      finalMatch.homeTeam = sf1.winner;
      finalMatch.awayTeam = sf2.winner;
    } else {
      finalMatch.homeTeam = null;
      finalMatch.awayTeam = null;
    }
    finalMatch.winner = resolveMatchWinner(finalMatch);
    await finalMatch.save();
  }

  return getTournamentOverview();
};

export const getTournamentOverview = async () => {
  const [matches, standings] = await Promise.all([
    Match.find()
      .populate('homeTeam awayTeam byeTeam winner', 'name shortName slug logo primaryColor')
      .sort({ matchday: 1, matchNumber: 1 })
      .lean(),
    getStandingsTable(),
  ]);

  const leagueMatches = matches.filter((m) => m.stage === 'League');
  const semiFinals = matches.filter((m) => m.stage === 'Semi-Final');
  const finalMatch = matches.find((m) => m.stage === 'Final') || null;

  const completedLeagueCount = leagueMatches.filter(
    (m) => m.status === 'Full Time' && m.isResultPublished
  ).length;

  const leagueCompleted = leagueMatches.length > 0 && completedLeagueCount === leagueMatches.length;

  const qualifiedTeams = leagueCompleted ? standings.slice(0, 4) : [];
  const champion =
    finalMatch && finalMatch.status === 'Full Time' && finalMatch.isResultPublished && finalMatch.winner
      ? finalMatch.winner
      : null;

  return {
    totalMatches: matches.length,
    leagueMatchesCount: leagueMatches.length,
    completedLeagueCount,
    leagueCompleted,
    qualifiedTeams,
    semiFinals,
    finalMatch,
    champion,
    standings,
  };
};
