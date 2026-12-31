import React, { useEffect, useState } from 'react';

export const CountdownTimer: React.FC<{ targetDate?: string }> = ({ targetDate }) => {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    if (!targetDate) return;
    const tick = () => {
      const diff = Math.max(0, new Date(targetDate).getTime() - Date.now());
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  const items = [
    { label: 'Days', value: timeLeft.days },
    { label: 'Hrs', value: timeLeft.hours },
    { label: 'Min', value: timeLeft.minutes },
    { label: 'Sec', value: timeLeft.seconds },
  ];

  return (
    <div className="inline-flex items-center gap-2">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-col items-center justify-center w-12 sm:w-14 h-13 rounded-lg bg-slate-100 border border-slate-200"
        >
          <span className="font-mono text-base sm:text-lg font-bold text-slate-900 tabular-nums leading-none">
            {String(item.value).padStart(2, '0')}
          </span>
          <span className="text-[9px] uppercase tracking-wider text-slate-500 mt-1">{item.label}</span>
        </div>
      ))}
    </div>
  );
};
