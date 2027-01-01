import React from 'react';
import { getImageUrl } from '../lib/api';
import { KplTeamInfo } from '../types';

export const TeamBadge: React.FC<{
  team?: Partial<KplTeamInfo> | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}> = ({ team, size = 'md' }) => {
  const sizes = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-14 h-14 text-base',
  };

  if (team?.logo) {
    return (
      <img
        src={getImageUrl(team.logo)}
        alt={team.name || 'Team'}
        className={`${sizes[size]} rounded-lg object-contain shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizes[size]} rounded-lg flex items-center justify-center font-display font-bold text-slate-900 shrink-0 border border-slate-200`}
      style={{ backgroundColor: team?.primaryColor || '#e2e8f0' }}
    >
      {team?.shortName || 'KPL'}
    </div>
  );
};
