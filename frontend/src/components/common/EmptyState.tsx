import React from 'react';
import { Trophy } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, icon }) => (
  <div className="flex flex-col items-center justify-center py-12 px-6 text-center rounded-xl bg-white border border-slate-200">
    <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 mb-3">
      {icon || <Trophy className="w-5 h-5" />}
    </div>
    <h3 className="font-display text-xl font-bold uppercase text-slate-900">{title}</h3>
    {description && <p className="text-sm text-slate-500 mt-1 max-w-md">{description}</p>}
  </div>
);
