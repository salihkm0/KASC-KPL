import React, { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { apiFetch, getImageUrl } from '../../lib/api';
import { Sponsor } from '../../types';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { EmptyState } from '../../components/common/EmptyState';

export const SponsorsPage: React.FC = () => {
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<Sponsor[]>('/public/sponsors')
      .then(setSponsors)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-lime-400">Official Partners</p>
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase">League Sponsors</h1>
      </div>

      {loading ? (
        <LoadingSkeleton count={3} height="h-40" />
      ) : sponsors.length === 0 ? (
        <EmptyState title="No sponsors listed yet" />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {sponsors.map((sp) => (
            <div
              key={sp._id}
              className="rounded-2xl bg-[#11141B] border border-white/10 p-6 flex flex-col items-center text-center justify-between gap-4"
            >
              <span className="px-3 py-1 rounded-full bg-lime-400/15 text-lime-400 text-[11px] font-bold uppercase tracking-wider">
                {sp.category}
              </span>
              <div className="h-24 flex items-center justify-center">
                {sp.logo ? (
                  <img src={getImageUrl(sp.logo)} alt={sp.name} className="max-h-20 object-contain" />
                ) : (
                  <span className="font-display text-3xl font-extrabold uppercase text-white">{sp.name}</span>
                )}
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold uppercase">{sp.name}</h2>
                {sp.website && (
                  <a
                    href={sp.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-lime-400 hover:underline mt-2"
                  >
                    Visit Partner <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
