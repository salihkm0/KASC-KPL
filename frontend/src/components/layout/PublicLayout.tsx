import React, { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../common/Navbar';
import { Footer } from '../common/Footer';
import { GoalCelebrationListener } from '../match/GoalCelebrationModal';
import { apiFetch } from '../../lib/api';
import { TournamentSettings } from '../../types';

export const PublicLayout: React.FC = () => {
  const [settings, setSettings] = useState<TournamentSettings | null>(null);

  useEffect(() => {
    apiFetch<TournamentSettings>('/public/settings')
      .then(setSettings)
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 pb-16 md:pb-0">
      <GoalCelebrationListener />
      <Navbar />
      <main className="flex-1">
        <Outlet context={{ settings }} />
      </main>
      <Footer settings={settings} />
    </div>
  );
};
