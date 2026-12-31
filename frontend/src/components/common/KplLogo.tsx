import React from 'react';

interface KplLogoProps {
  className?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const KplLogo: React.FC<KplLogoProps> = ({
  className = '',
  showText = true,
  size = 'md',
}) => {
  const dim = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-10 h-10';

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <img
        src="/kasc-logo.jpg"
        alt="KASC Kalarandi Logo"
        className={`${dim} rounded-full object-cover border border-slate-200 shadow-xs shrink-0 bg-black`}
      />
      {showText && (
        <div className="leading-none">
          <div className="font-display text-xl font-extrabold tracking-tight text-slate-900 uppercase">
            KPL<span className="text-emerald-600">.</span>
          </div>
          <div className="text-[10px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
            KASC Kalarandi
          </div>
        </div>
      )}
    </div>
  );
};
