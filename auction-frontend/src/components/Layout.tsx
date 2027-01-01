import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Gavel, Radio } from 'lucide-react';
import { HammerCelebration } from './HammerCelebration';
import { useAuction } from '../context/AuctionContext';

export const Layout: React.FC = () => {
  const { state } = useAuction();
  const isLive = state?.settings?.status === 'Live';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <HammerCelebration />

      {/* Public Top Header (Live Stage Only) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <NavLink to="/" className="flex items-center gap-3 shrink-0">
            <img
              src="/kasc-logo.jpg"
              alt="KASC KPL"
              className="w-9 h-9 rounded-full object-cover border border-slate-200"
            />
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="font-display text-xl font-extrabold uppercase tracking-tight text-slate-900">
                  KPL Auction
                </span>
                {isLive && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[10px] font-bold uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse" /> Live
                  </span>
                )}
              </div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                KASC Kalarandi • Season 04
              </p>
            </div>
          </NavLink>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider">
              <Radio className="w-3.5 h-3.5" /> Live Stage
            </span>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Gavel className="w-4 h-4 text-emerald-600" />
              <span>
                {state?.stats?.soldCount ?? 0}/{state?.stats?.totalPlayers ?? 0} Sold
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
};
