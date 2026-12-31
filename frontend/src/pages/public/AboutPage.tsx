import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { Trophy, Users, Calendar, ShieldCheck } from 'lucide-react';
import { TournamentSettings } from '../../types';

export const AboutPage: React.FC = () => {
  const { settings } = useOutletContext<{ settings: TournamentSettings | null }>();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-lime-400">About the League</p>
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase">
          {settings?.tournamentName || 'Kalarandi Premier League'}
        </h1>
      </div>

      <div className="rounded-3xl bg-[#11141B] border border-white/10 p-8 space-y-4 text-slate-300 leading-relaxed">
        <p className="text-lg text-white font-medium">
          {settings?.aboutText ||
            'The Kalarandi Premier League (KPL) is the flagship local football championship bringing together the finest clubs, emerging youth talent, and passionate supporters across Kalarandi.'}
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Trophy, label: 'Format', val: settings?.format || 'League + Knockout' },
          { icon: Users, label: 'Teams', val: `${settings?.numberOfTeams || 8} Clubs` },
          { icon: Calendar, label: 'Match Duration', val: `${settings?.matchDuration || 90} Minutes` },
          {
            icon: ShieldCheck,
            label: 'Points System',
            val: `W:${settings?.pointsForWin ?? 3} / D:${settings?.pointsForDraw ?? 1} / L:${settings?.pointsForLoss ?? 0}`,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-2xl bg-[#11141B] border border-white/10 p-5">
              <Icon className="w-6 h-6 text-lime-400 mb-3" />
              <p className="text-xs uppercase text-slate-400">{item.label}</p>
              <p className="font-display text-xl font-bold uppercase text-white mt-1">{item.val}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
