import React from 'react';
import { Team } from '../../types';
import { getImageUrl } from '../../lib/api';

interface TeamBadgeProps {
  team?: Partial<Team> | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

export const TeamBadge: React.FC<TeamBadgeProps> = ({ team, size = 'md' }) => {
  const sizeMap = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-xs',
    lg: 'w-14 h-14 text-base',
    xl: 'w-20 h-20 text-xl',
  };

  if (team?.logo) {
    return (
      <img
        src={getImageUrl(team.logo)}
        alt={team.name || 'Team logo'}
        className={`${sizeMap[size]} rounded-lg object-contain p-0.5 bg-white border border-slate-200 shrink-0`}
      />
    );
  }

  const bg = team?.primaryColor || '#0F172A';
  return (
    <div
      className={`${sizeMap[size]} rounded-lg flex items-center justify-center font-display font-bold tracking-wider text-slate-900 shrink-0 border border-black/10`}
      style={{ backgroundColor: bg }}
    >
      {team?.shortName || 'KPL'}
    </div>
  );
};
