import React from 'react';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import { downloadReport } from '../../lib/api';

const REPORT_TYPES = [
  { key: 'standings', title: 'Tournament Standings', desc: 'Current league table with points, GD, and form.' },
  { key: 'teams', title: 'Participating Teams', desc: 'Complete list of clubs, coaches, captains, and venues.' },
  { key: 'players', title: 'Registered Players', desc: 'Full player directory with jersey numbers and positions.' },
  { key: 'schedules', title: 'Match Schedules', desc: 'All upcoming, live, and completed fixtures.' },
  { key: 'results', title: 'Published Results', desc: 'Confirmed full-time scores and venues.' },
  { key: 'player-stats', title: 'Player Statistics', desc: 'Goals, assists, appearances, cards, and clean sheets.' },
];

export const AdminStatisticsPage: React.FC = () => {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Exports</p>
        <h1 className="font-display text-3xl font-extrabold uppercase text-slate-900">Reports</h1>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORT_TYPES.map((rep) => (
          <div key={rep.key} className="rounded-xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold uppercase text-slate-900">{rep.title}</h2>
              <p className="text-xs text-slate-500 mt-1">{rep.desc}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => downloadReport(rep.key, 'pdf')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold uppercase"
              >
                <FileDown className="w-4 h-4" /> PDF
              </button>
              <button
                onClick={() => downloadReport(rep.key, 'excel')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold uppercase"
              >
                <FileSpreadsheet className="w-4 h-4" /> Excel
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
