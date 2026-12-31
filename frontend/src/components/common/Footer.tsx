import React from 'react';
import { Link } from 'react-router-dom';
import { KplLogo } from './KplLogo';
import { TournamentSettings } from '../../types';

export const Footer: React.FC<{ settings?: TournamentSettings | null }> = ({ settings }) => {
  return (
    <footer className="bg-white border-t border-slate-200 mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <KplLogo size="sm" />
            <p className="text-xs text-slate-500">
              KASC Kalarandi • {settings?.tournamentName || 'Kalarandi Premier League'} • {settings?.season || 'Season 04'} • {settings?.defaultVenue || 'FIFO Turf, Veettukad'}
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
            <Link to="/teams" className="hover:text-emerald-700">Teams</Link>
            <Link to="/players" className="hover:text-emerald-700">Players</Link>
            <Link to="/fixtures" className="hover:text-emerald-700">Fixtures</Link>
            <Link to="/results" className="hover:text-emerald-700">Results</Link>
            <Link to="/standings" className="hover:text-emerald-700">Points Table</Link>
            <Link to="/statistics" className="hover:text-emerald-700">Statistics</Link>
            <Link to="/admin/login" className="hover:text-emerald-700">Admin</Link>
          </div>
        </div>

        <div className="border-t border-slate-100 mt-6 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Kalarandi Premier League (KPL).</p>
          <p>{settings?.contactEmail || 'hello@kplfootball.org'}</p>
        </div>
      </div>
    </footer>
  );
};
