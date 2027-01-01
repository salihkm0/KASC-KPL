import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Gavel, User, XCircle } from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import { formatMoney, getImageUrl } from '../lib/api';
import { TeamBadge } from './TeamBadge';

export const HammerCelebration: React.FC = () => {
  const { state, soldEvent, clearSoldEvent, unsoldEvent, clearUnsoldEvent } = useAuction();
  const currency = state?.settings?.currencySymbol || '₹';

  return (
    <>
      <AnimatePresence>
        {soldEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={clearSoldEvent}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ scale: 0.65, y: 24, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-white border-2 border-emerald-500 shadow-2xl overflow-hidden text-center"
            >
              <div className="bg-emerald-600 text-white py-3 px-4 flex items-center justify-center gap-2 font-display text-xl font-extrabold uppercase tracking-widest">
                <Gavel className="w-5 h-5" /> SOLD!
              </div>
              <div className="p-6 space-y-4">
                <div className="mx-auto w-28 h-28 rounded-2xl overflow-hidden bg-slate-100 border-2 border-emerald-200 flex items-center justify-center">
                  {soldEvent.player.photo ? (
                    <img
                      src={getImageUrl(soldEvent.player.photo)}
                      alt={soldEvent.player.fullName}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <User className="w-12 h-12 text-slate-300" />
                  )}
                </div>
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold uppercase">
                    {soldEvent.player.position} • {soldEvent.player.category}
                  </span>
                  <h2 className="font-display text-3xl font-extrabold uppercase text-slate-900 mt-1">
                    {soldEvent.player.fullName}
                  </h2>
                </div>

                <div className="flex items-center justify-center gap-3 py-3 px-4 rounded-xl bg-slate-50 border border-slate-200">
                  <TeamBadge team={soldEvent.team.team} size="sm" />
                  <div className="text-left">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Sold To</p>
                    <p className="font-display text-lg font-bold uppercase text-slate-900">
                      {soldEvent.team.team?.name}
                    </p>
                  </div>
                </div>

                <div className="py-2">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Final Price</p>
                  <p className="font-mono text-4xl font-extrabold text-emerald-700 tabular-nums">
                    {formatMoney(soldEvent.amount, currency)}
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {unsoldEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={clearUnsoldEvent}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm rounded-2xl bg-white border-2 border-rose-400 shadow-2xl overflow-hidden text-center"
            >
              <div className="bg-rose-600 text-white py-2.5 px-4 flex items-center justify-center gap-2 font-display text-lg font-extrabold uppercase tracking-widest">
                <XCircle className="w-5 h-5" /> UNSOLD
              </div>
              <div className="p-6 space-y-2">
                <h3 className="font-display text-2xl font-extrabold uppercase text-slate-900">
                  {unsoldEvent.player.fullName}
                </h3>
                <p className="text-xs text-slate-500">
                  {unsoldEvent.player.position} • Base {formatMoney(unsoldEvent.player.basePrice, currency)}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
