import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import Team from '../models/Team.js';
import Player from '../models/Player.js';
import Match from '../models/Match.js';
import PlayerStatistics from '../models/PlayerStatistics.js';
import { getStandingsTable } from './standingsService.js';

export const getReportDataset = async (type) => {
  switch (type) {
    case 'teams': {
      const teams = await Team.find().populate('captain', 'fullName jerseyNumber').lean();
      return {
        title: 'KPL - Teams Directory',
        columns: ['Name', 'Short', 'Coach', 'Captain', 'Venue', 'Status'],
        rows: teams.map((t) => [
          t.name,
          t.shortName,
          t.coach || '-',
          t.captain?.fullName || '-',
          t.homeGround || '-',
          t.isActive ? 'Active' : 'Inactive',
        ]),
      };
    }
    case 'players': {
      const players = await Player.find().populate('team', 'name shortName').lean();
      return {
        title: 'KPL - Players Directory',
        columns: ['Full Name', 'Team', 'Jersey', 'Position', 'Age', 'Role'],
        rows: players.map((p) => [
          p.fullName,
          p.team?.name || '-',
          `#${p.jerseyNumber}`,
          p.position,
          p.age ?? '-',
          p.isCaptain ? 'Captain' : p.isViceCaptain ? 'Vice-Captain' : 'Squad',
        ]),
      };
    }
    case 'schedules': {
      const matches = await Match.find()
        .populate('homeTeam awayTeam', 'name shortName')
        .sort({ matchDate: 1 })
        .lean();
      return {
        title: 'KPL - Match Schedule',
        columns: ['Match #', 'Round', 'Home Team', 'Away Team', 'Date', 'Time', 'Venue', 'Status'],
        rows: matches.map((m) => [
          m.matchNumber,
          m.round,
          m.homeTeam?.name || '-',
          m.awayTeam?.name || '-',
          new Date(m.matchDate).toISOString().split('T')[0],
          m.kickOffTime,
          m.venue,
          m.status,
        ]),
      };
    }
    case 'results': {
      const matches = await Match.find({ status: 'Full Time', isResultPublished: true })
        .populate('homeTeam awayTeam', 'name shortName')
        .sort({ matchDate: -1 })
        .lean();
      return {
        title: 'KPL - Match Results',
        columns: ['Match #', 'Round', 'Home Team', 'Score', 'Away Team', 'Date', 'Venue'],
        rows: matches.map((m) => [
          m.matchNumber,
          m.round,
          m.homeTeam?.name || '-',
          `${m.homeScore} - ${m.awayScore}`,
          m.awayTeam?.name || '-',
          new Date(m.matchDate).toISOString().split('T')[0],
          m.venue,
        ]),
      };
    }
    case 'player-stats': {
      const stats = await PlayerStatistics.find()
        .populate('player', 'fullName position jerseyNumber')
        .populate('team', 'shortName')
        .sort({ goals: -1, assists: -1 })
        .lean();
      return {
        title: 'KPL - Player Statistics',
        columns: ['Player', 'Team', 'Pos', 'Apps', 'Goals', 'Assists', 'YC', 'RC', 'CS'],
        rows: stats.map((s) => [
          s.player?.fullName || '-',
          s.team?.shortName || '-',
          s.player?.position || '-',
          s.appearances,
          s.goals,
          s.assists,
          s.yellowCards,
          s.redCards,
          s.cleanSheets,
        ]),
      };
    }
    case 'standings':
    default: {
      const standings = await getStandingsTable();
      return {
        title: 'KPL - League Standings',
        columns: ['Pos', 'Team', 'P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'PTS'],
        rows: standings.map((s) => [
          s.position,
          s.team?.name || '-',
          s.played,
          s.won,
          s.drawn,
          s.lost,
          s.goalsFor,
          s.goalsAgainst,
          s.goalDifference,
          s.points,
        ]),
      };
    }
  }
};

export const generateExcelBuffer = async (dataset) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('KPL Report');
  sheet.addRow([dataset.title]);
  sheet.addRow([`Generated: ${new Date().toISOString()}`]);
  sheet.addRow([]);
  const headerRow = sheet.addRow(dataset.columns);
  headerRow.font = { bold: true };
  for (const row of dataset.rows) {
    sheet.addRow(row);
  }
  sheet.columns.forEach((col) => {
    col.width = 18;
  });
  return workbook.xlsx.writeBuffer();
};

export const generatePdfBuffer = (dataset) =>
  new Promise((resolve) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'landscape' });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));

    doc.fontSize(18).text(dataset.title, { align: 'left' });
    doc.fontSize(10).fillColor('#666666').text(`Kalarandi Premier League • Generated ${new Date().toLocaleString()}`);
    doc.moveDown(1);

    const colWidth = Math.floor(760 / dataset.columns.length);
    let y = doc.y;

    // Header
    doc.fontSize(9).fillColor('#000000');
    dataset.columns.forEach((col, i) => {
      doc.text(String(col), 40 + i * colWidth, y, { width: colWidth - 4, ellipsis: true });
    });
    y += 18;
    doc.moveTo(40, y - 4).lineTo(800, y - 4).stroke();

    // Rows
    for (const row of dataset.rows) {
      if (y > 530) {
        doc.addPage();
        y = 40;
      }
      row.forEach((cell, i) => {
        doc.text(String(cell ?? '-'), 40 + i * colWidth, y, { width: colWidth - 4, ellipsis: true });
      });
      y += 16;
    }

    doc.end();
  });
