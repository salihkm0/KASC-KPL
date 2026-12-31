import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Calendar,
  Trophy,
  Shield,
  LayoutGrid,
  Users,
  BarChart3,
  CheckCircle2,
  ArrowLeft,
  X,
} from 'lucide-react';
import { KplLogo } from './KplLogo';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Teams', to: '/teams' },
  { label: 'Players', to: '/players' },
  { label: 'Fixtures', to: '/fixtures' },
  { label: 'Results', to: '/results' },
  { label: 'Points Table', to: '/standings' },
  { label: 'Statistics', to: '/statistics' },
];

const MOBILE_TABS = [
  { label: 'Home', to: '/', icon: Home, end: true },
  { label: 'Fixtures', to: '/fixtures', icon: Calendar },
  { label: 'Table', to: '/standings', icon: Trophy },
  { label: 'Teams', to: '/teams', icon: Shield },
];

export const Navbar: React.FC = () => {
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isNestedPage = /^\/(teams|players|matches|news)\/.+/.test(location.pathname);

  return (
    <>
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14 md:h-16">
            <div className="flex items-center gap-2.5 min-w-0">
              {isNestedPage && (
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="md:hidden p-1.5 -ml-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 shrink-0"
                  aria-label="Go Back"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <Link to="/" className="shrink-0">
                <KplLogo size="sm" />
              </Link>
            </div>

            <nav className="hidden md:flex items-center gap-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-lg text-xs font-semibold uppercase tracking-wide transition ${
                      isActive
                        ? 'text-emerald-700 bg-emerald-50'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Mobile More Sheet */}
      {moreOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-2xl border-t border-slate-200 p-4 pb-24 space-y-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="font-display text-lg font-bold uppercase text-slate-900">More</span>
              <button
                onClick={() => setMoreOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {[
                { label: 'Results', to: '/results', icon: CheckCircle2 },
                { label: 'Players', to: '/players', icon: Users },
                { label: 'Statistics', to: '/statistics', icon: BarChart3 },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMoreOpen(false)}
                    className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-sm font-semibold text-slate-800"
                  >
                    <Icon className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom App Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 h-16">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                onClick={() => setMoreOpen(false)}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition ${
                    isActive ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div
                      className={`p-1.5 rounded-xl transition ${
                        isActive ? 'bg-emerald-50 text-emerald-700' : ''
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span>{tab.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition ${
              moreOpen ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <div className={`p-1.5 rounded-xl ${moreOpen ? 'bg-emerald-50 text-emerald-700' : ''}`}>
              <LayoutGrid className="w-5 h-5" />
            </div>
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
};
