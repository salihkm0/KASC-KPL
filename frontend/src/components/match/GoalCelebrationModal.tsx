import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { User, X } from 'lucide-react';
import { Match, MatchEvent } from '../../types';
import { getImageUrl } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { TeamBadge } from '../common/TeamBadge';

interface GoalPopupData {
  match: Match;
  event: MatchEvent;
}

const CONFETTI_COLORS = ['#FACC15', '#EF4444', '#14B8A6', '#F97316', '#38BDF8', '#10B981', '#EC4899'];

const ConfettiCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = Array.from({ length: 130 }, (_, i) => {
      const fromTop = i < 80;
      return {
        x: fromTop ? Math.random() * canvas.width : canvas.width / 2 + (Math.random() - 0.5) * 160,
        y: fromTop ? -Math.random() * canvas.height * 0.6 : canvas.height * 0.55,
        vx: fromTop ? (Math.random() - 0.5) * 3 : (Math.random() - 0.5) * 16,
        vy: fromTop ? 2.5 + Math.random() * 4.5 : -(8 + Math.random() * 12),
        size: 6 + Math.random() * 7,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.22,
        shape: i % 3 === 0 ? 'circle' : i % 3 === 1 ? 'ribbon' : 'rect',
        wobble: Math.random() * 10,
      };
    });

    let frameId: number;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx + Math.sin(p.wobble) * 0.8;
        p.y += p.vy;
        p.vy += 0.14;
        p.vx *= 0.99;
        p.rotation += p.vRot;
        p.wobble += 0.08;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'ribbon') {
          ctx.beginPath();
          ctx.moveTo(-p.size, -p.size * 0.3);
          ctx.quadraticCurveTo(0, p.size * 0.5, p.size, -p.size * 0.3);
          ctx.lineTo(p.size, p.size * 0.25);
          ctx.quadraticCurveTo(0, p.size * 0.9, -p.size, p.size * 0.25);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
        }
        ctx.restore();
      }
      frameId = requestAnimationFrame(render);
    };

    frameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frameId);
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[101]" />;
};

const SHIELD_CLIP =
  'polygon(50% 0%, 60% 4%, 92% 7%, 100% 15%, 100% 87%, 88% 93%, 50% 100%, 12% 93%, 0% 87%, 0% 15%, 8% 7%, 40% 4%)';

export const GoalCelebrationListener: React.FC<{ broadcastMode?: boolean }> = ({
  broadcastMode = false,
}) => {
  const [goalData, setGoalData] = useState<GoalPopupData | null>(null);

  useEffect(() => {
    const socket = getSocket();
    const handleGoal = (payload: GoalPopupData) => {
      if (payload?.event && payload?.match) {
        setGoalData(payload);
      }
    };
    socket.on('goal_scored', handleGoal);
    return () => {
      socket.off('goal_scored', handleGoal);
    };
  }, []);

  useEffect(() => {
    if (!goalData) return;
    const timer = setTimeout(() => {
      setGoalData(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [goalData]);

  return (
    <AnimatePresence>
      {goalData && (
        <motion.div
          key={goalData.event._id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className={`fixed inset-0 z-[100] flex items-center justify-center p-4 ${
            broadcastMode ? 'bg-transparent pointer-events-none' : 'bg-slate-950/70 backdrop-blur-xs'
          }`}
          onClick={() => {
            if (!broadcastMode) setGoalData(null);
          }}
        >
          <ConfettiCanvas />

          {/* FIFA-Style Shield Player Card */}
          <motion.div
            initial={{ scale: 0.4, y: 40, rotate: -4, opacity: 0 }}
            animate={{ scale: 1, y: 0, rotate: 0, opacity: 1 }}
            exit={{ scale: 0.8, y: -20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-[102] w-[300px] sm:w-[325px] select-none"
          >
            {/* Close Button */}
            {!broadcastMode && (
              <button
                type="button"
                onClick={() => setGoalData(null)}
                className="absolute -top-2 -right-2 z-20 w-8 h-8 rounded-full bg-white text-slate-800 shadow-lg border border-slate-200 flex items-center justify-center hover:bg-slate-100 transition"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {/* Outer Gold Shield Frame */}
            <div
              className="p-[5px] bg-gradient-to-b from-amber-300 via-amber-500 to-amber-600 shadow-[0_25px_60px_rgba(0,0,0,0.45)]"
              style={{ clipPath: SHIELD_CLIP }}
            >
              {/* Inner White/Pearl Icon Card */}
              <div
                className="relative bg-gradient-to-b from-white via-slate-50 to-amber-50/70 pt-7 pb-6 px-5 text-slate-900 overflow-hidden"
                style={{ clipPath: SHIELD_CLIP }}
              >
                {/* Watermark Team Crest */}
                {goalData.event.team?.logo && (
                  <img
                    src={getImageUrl(goalData.event.team.logo)}
                    alt=""
                    className="pointer-events-none absolute top-8 left-1/2 -translate-x-1/2 w-52 h-52 object-contain opacity-[0.07]"
                  />
                )}

                {/* Top Badge: GOAL! */}
                <div className="relative z-10 flex justify-center mb-1">
                  <span className="px-3 py-0.5 rounded-full bg-emerald-600 text-white font-display text-xs font-extrabold uppercase tracking-widest shadow-xs">
                    ⚽ {goalData.event.type === 'penalty_goal' ? 'Penalty Goal!' : 'Goal!'} • {goalData.event.minute}&apos;
                  </span>
                </div>

                {/* Card Upper Body: Left Info Column + Right Player Portrait */}
                <div className="relative z-10 grid grid-cols-[76px_1fr] items-end gap-1 pt-1">
                  {/* Left Column: Jersey #, Position, Team Crest */}
                  <div className="flex flex-col items-center text-center pb-2 border-r border-amber-500/25 pr-1">
                    <span className="font-display text-4xl font-extrabold leading-none text-slate-900">
                      {goalData.event.player?.jerseyNumber ?? '10'}
                    </span>
                    <span className="font-display text-sm font-bold uppercase tracking-wider text-slate-700 mt-0.5">
                      {goalData.event.player?.position || 'FWD'}
                    </span>
                    <div className="w-8 h-[1px] bg-amber-500/40 my-1.5" />
                    <TeamBadge team={goalData.event.team} size="sm" />
                    <div className="w-8 h-[1px] bg-amber-500/40 my-1.5" />
                    <img
                      src="/kasc-logo.jpg"
                      alt="KPL"
                      className="w-6 h-6 rounded-full object-cover border border-slate-300"
                    />
                  </div>

                  {/* Right Portrait */}
                  <motion.div
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.35, delay: 0.08 }}
                    className="h-44 sm:h-48 flex items-end justify-center overflow-hidden"
                  >
                    {goalData.event.player?.photo ? (
                      <img
                        src={getImageUrl(goalData.event.player.photo)}
                        alt={goalData.event.player.fullName}
                        className="h-full w-full object-cover object-top rounded-t-xl drop-shadow-md"
                      />
                    ) : (
                      <div className="w-28 h-36 rounded-t-2xl bg-slate-200/70 flex flex-col items-center justify-center text-slate-400">
                        <User className="w-12 h-12" />
                      </div>
                    )}
                  </motion.div>
                </div>

                {/* Name Banner */}
                <div className="relative z-10 border-t-2 border-b border-amber-500/40 py-2 text-center bg-white/80 backdrop-blur-xs">
                  <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-slate-900 leading-none truncate">
                    {goalData.event.player?.fullName}
                  </h2>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-amber-700 mt-1">
                    {goalData.event.team?.name}
                  </p>
                </div>

                {/* Bottom Match Stats Grid (FIFA Attribute Style) */}
                <div className="relative z-10 grid grid-cols-3 gap-1 pt-2.5 pb-1 text-center">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-500">MIN</p>
                    <p className="font-mono text-base font-extrabold text-slate-900">
                      {goalData.event.minute}&apos;
                    </p>
                  </div>
                  <div className="border-x border-amber-500/25">
                    <p className="text-[10px] font-bold uppercase text-slate-500">SCORE</p>
                    <p className="font-mono text-base font-extrabold text-emerald-700">
                      {goalData.match.homeScore}-{goalData.match.awayScore}
                    </p>
                  </div>
                  <div className="px-1">
                    <p className="text-[10px] font-bold uppercase text-slate-500">ASSIST</p>
                    <p className="text-xs font-bold text-slate-900 truncate mt-0.5">
                      {goalData.event.assistPlayer?.fullName || 'Solo'}
                    </p>
                  </div>
                </div>

                {/* 5-Second Auto-Dismiss Bar */}
                <div className="relative z-10 mx-auto w-2/3 h-1 rounded-full bg-slate-200 overflow-hidden mt-2">
                  <motion.div
                    initial={{ width: '100%' }}
                    animate={{ width: '0%' }}
                    transition={{ duration: 5, ease: 'linear' }}
                    className="h-full bg-amber-500"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
