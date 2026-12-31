import React from 'react';

export const LoadingSkeleton: React.FC<{ count?: number; height?: string }> = ({
  count = 3,
  height = 'h-28',
}) => (
  <div className="grid gap-4">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className={`${height} w-full rounded-xl bg-slate-200/70 animate-pulse`}
      />
    ))}
  </div>
);
