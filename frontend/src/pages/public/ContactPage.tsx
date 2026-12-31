import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { Mail, Phone, MapPin } from 'lucide-react';
import { TournamentSettings } from '../../types';

export const ContactPage: React.FC = () => {
  const { settings } = useOutletContext<{ settings: TournamentSettings | null }>();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-lime-400">Get In Touch</p>
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase">Contact KPL</h1>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="rounded-2xl bg-[#11141B] border border-white/10 p-6 space-y-2">
          <MapPin className="w-6 h-6 text-lime-400" />
          <h3 className="font-display text-xl font-bold uppercase">Stadium & Office</h3>
          <p className="text-sm text-slate-300">
            {settings?.contactAddress || 'Kalarandi Municipal Stadium Complex, Main Road, Kalarandi'}
          </p>
        </div>

        <div className="rounded-2xl bg-[#11141B] border border-white/10 p-6 space-y-2">
          <Phone className="w-6 h-6 text-lime-400" />
          <h3 className="font-display text-xl font-bold uppercase">Phone</h3>
          <p className="text-sm text-slate-300">{settings?.contactPhone || '+91 98765 43210'}</p>
        </div>

        <div className="rounded-2xl bg-[#11141B] border border-white/10 p-6 space-y-2">
          <Mail className="w-6 h-6 text-lime-400" />
          <h3 className="font-display text-xl font-bold uppercase">Email</h3>
          <p className="text-sm text-slate-300">{settings?.contactEmail || 'hello@kplfootball.org'}</p>
        </div>
      </div>
    </div>
  );
};
