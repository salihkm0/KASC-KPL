import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Crown, Gavel, User, XCircle } from 'lucide-react';
import { useAuction } from '../context/AuctionContext';
import { formatMoney, getImageUrl } from '../lib/api';
import { TeamBadge } from './TeamBadge';

export const HammerCelebration: React.FC = () => {
  const { state, soldEvent, clearSoldEvent, unsoldEvent, clearUnsoldEvent } = useAuction();
  const currency = state?.settings?.currencySymbol || '₹';

  const soldNameParts = (soldEvent?.player.fullName || '').trim().split(/\s+/);
  const soldFirst = soldNameParts[0] || '';
  const soldRest = soldNameParts.slice(1).join(' ');

  return (
    <>
      <AnimatePresence>
        {soldEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={clearSoldEvent}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.65, y: 24, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 22 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg rounded-3xl bg-[#12141A] border-2 border-amber-400/60 shadow-[0_28px_80px_rgba(0,0,0,0.85)] overflow-hidden text-white"
            >
              {/* Diagonal Gold Geometric Accents */}
              <div className="pointer-events-none absolute -top-14 -left-14 w-36 h-36 rotate-45 bg-gradient-to-br from-amber-400/70 via-amber-500/30 to-transparent" />
              <div className="pointer-events-none absolute -bottom-16 -right-14 w-48 h-48 rotate-45 bg-gradient-to-tl from-amber-400/80 via-amber-500/40 to-transparent" />

              {/* Top SOLD Banner */}
              <div className="relative z-10 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-slate-950 py-2.5 px-4 flex items-center justify-center gap-2 font-display text-xl font-black uppercase tracking-[0.2em]">
                <Gavel className="w-5 h-5" /> SOLD!
              </div>

              <div className="relative z-10 p-6 sm:p-7 flex flex-col sm:flex-row items-center gap-6">
                {/* Left: Player Info & Winning Team */}
                <div className="flex-1 text-center sm:text-left space-y-4 min-w-0">
                  <div className="inline-flex items-center gap-2">
                    <Crown className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <span className="font-display text-lg font-black italic tracking-wide text-white">
                      KPL
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300/90">
                      • {soldEvent.player.position} • {soldEvent.player.category}
                    </span>
                  </div>

                  <h2 className="font-display text-4xl uppercase tracking-tight leading-[0.95]">
                    <span className="font-black text-white block">{soldFirst}</span>
                    {soldRest && <span className="font-light text-slate-200 block">{soldRest}</span>}
                  </h2>

                  <div className="flex items-center justify-center sm:justify-start gap-3 py-2.5 px-3.5 rounded-2xl bg-white/5 border border-white/10">
                    <TeamBadge team={soldEvent.team.team} size="sm" />
                    <div className="text-left min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                        Sold To
                      </p>
                      <p className="font-display text-xl font-extrabold uppercase text-white truncate">
                        {soldEvent.team.team?.name}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400">
                      Final Price
                    </p>
                    <p className="font-mono text-4xl font-extrabold text-amber-400 tabular-nums">
                      {formatMoney(soldEvent.amount, currency)}
                    </p>
                  </div>
                </div>

                {/* Right: Framed Player Portrait */}
                <div className="w-44 aspect-[4/5] rounded-2xl overflow-hidden bg-slate-900 border-2 border-amber-400/50 shadow-xl flex items-center justify-center shrink-0">
                  {soldEvent.player.photo ? (
                    <img
                      src={getImageUrl(soldEvent.player.photo)}
                      alt={soldEvent.player.fullName}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <User className="w-16 h-16 text-slate-700" />
                  )}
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm rounded-3xl bg-[#12141A] border-2 border-rose-500/60 shadow-2xl overflow-hidden text-center text-white"
            >
              <div className="bg-rose-600 text-white py-2.5 px-4 flex items-center justify-center gap-2 font-display text-lg font-extrabold uppercase tracking-widest">
                <XCircle className="w-5 h-5" /> UNSOLD
              </div>
              <div className="p-6 space-y-3">
                <div className="mx-auto w-24 aspect-[4/5] rounded-2xl overflow-hidden bg-slate-900 border border-white/15 flex items-center justify-center">
                  {unsoldEvent.player.photo ? (
                    <img
                      src={getImageUrl(unsoldEvent.player.photo)}
                      alt={unsoldEvent.player.fullName}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <User className="w-10 h-10 text-slate-700" />
                  )}
                </div>
                <h3 className="font-display text-3xl font-extrabold uppercase text-white">
                  {unsoldEvent.player.fullName}
                </h3>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {unsoldEvent.player.position} • {unsoldEvent.player.category}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
