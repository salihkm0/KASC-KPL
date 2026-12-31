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
        p.vy += 0.14; // gravity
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

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[101]"
    />
  );
};

export const GoalCelebrationListener: React.FC = () => {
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
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4"
          onClick={() => setGoalData(null)}
        >
          <ConfettiCanvas />

          <motion.div
            initial={{ scale: 0.45, y: 30, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.85, y: -20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 340, damping: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-[102] w-full max-w-sm rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden text-center"
          >
            {/* Top Emerald Header */}
            <div className="bg-emerald-600 text-white px-5 py-3 flex items-center justify-between">
              <span className="font-display text-xl font-extrabold uppercase tracking-wider">
                🎉 {goalData.event.type === 'penalty_goal' ? 'Penalty Goal!' : 'Goal!'}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold bg-white/20 px-2.5 py-0.5 rounded-full">
                  {goalData.event.minute}&apos;
                </span>
                <button
                  type="button"
                  onClick={() => setGoalData(null)}
                  className="p-1 rounded-full hover:bg-white/20 transition"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Player Photo + Details */}
            <div className="p-6 space-y-4">
              <motion.div
                initial={{ scale: 0.7 }}
                animate={{ scale: [0.7, 1.08, 1] }}
                transition={{ duration: 0.45, delay: 0.08 }}
                className="relative mx-auto w-28 h-28 rounded-2xl bg-slate-100 border-4 border-emerald-500 overflow-hidden flex items-center justify-center shadow-lg"
              >
                {goalData.event.player?.photo ? (
                  <img
                    src={getImageUrl(goalData.event.player.photo)}
                    alt={goalData.event.player.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-400">
                    <User className="w-10 h-10" />
                    <span className="font-mono text-sm font-extrabold text-emerald-700 mt-0.5">
                      #{goalData.event.player?.jerseyNumber}
                    </span>
                  </div>
                )}
              </motion.div>

              <div>
                <div className="inline-flex items-center gap-2 mb-1">
                  <TeamBadge team={goalData.event.team} size="xs" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {goalData.event.team?.name}
                  </span>
                </div>
                <h2 className="font-display text-3xl font-extrabold uppercase text-slate-900">
                  {goalData.event.player?.fullName}
                </h2>
                {goalData.event.assistPlayer && (
                  <p className="text-xs text-slate-500 mt-1">
                    Assist: <strong className="text-slate-700">{goalData.event.assistPlayer.fullName}</strong>
                  </p>
                )}
              </div>

              {/* Updated Score Pill */}
              <div className="inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-slate-100 border border-slate-200 font-mono text-sm font-bold text-slate-900">
                <span>{goalData.match.homeTeam?.shortName}</span>
                <span className="text-emerald-700 text-base">
                  {goalData.match.homeScore} - {goalData.match.awayScore}
                </span>
                <span>{goalData.match.awayTeam?.shortName}</span>
              </div>
            </div>

            {/* 5-Second Auto-Dismiss Progress Bar */}
            <div className="h-1.5 w-full bg-slate-100">
              <motion.div
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: 5, ease: 'linear' }}
                className="h-full bg-emerald-600"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
