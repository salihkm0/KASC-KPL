import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, getImageUrl } from '../../lib/api';
import { NewsArticle } from '../../types';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { EmptyState } from '../../components/common/EmptyState';

const CATEGORIES = [
  '',
  'Tournament Announcement',
  'Match Preview',
  'Match Report',
  'Team Announcement',
  'Important Notice',
  'Sponsor Announcement',
];

export const NewsPage: React.FC = () => {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('');

  useEffect(() => {
    setLoading(true);
    const q = category ? `?category=${encodeURIComponent(category)}` : '';
    apiFetch<{ articles: NewsArticle[] }>(`/public/news${q}`)
      .then((res) => setArticles(res.articles || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [category]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-lime-400">Media & Updates</p>
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase">News & Announcements</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat || 'all'}
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition ${
              category === cat
                ? 'bg-lime-400 text-black'
                : 'bg-[#11141B] text-slate-300 border border-white/10 hover:bg-white/5'
            }`}
          >
            {cat || 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSkeleton count={3} height="h-56" />
      ) : articles.length === 0 ? (
        <EmptyState title="No news articles found" description="Check back soon for official league updates." />
      ) : (
        <div className="grid md:grid-cols-3 gap-6">
          {articles.map((a) => (
            <Link
              key={a._id}
              to={`/news/${a.slug}`}
              className="group rounded-2xl overflow-hidden bg-[#11141B] border border-white/10 hover:border-lime-400/50 transition flex flex-col"
            >
              <div className="h-48 bg-[#181D27] overflow-hidden">
                {a.image && (
                  <img
                    src={getImageUrl(a.image)}
                    alt={a.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between text-[11px] mb-2">
                  <span className="font-bold uppercase tracking-wider text-lime-400">{a.category}</span>
                  <span className="text-slate-500">
                    {new Date(a.publishedAt || a.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold uppercase text-white group-hover:text-lime-400 transition line-clamp-2">
                  {a.title}
                </h2>
                <p className="text-xs text-slate-400 mt-2 line-clamp-3">{a.summary}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
