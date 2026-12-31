import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { apiFetch, getImageUrl } from '../../lib/api';
import { NewsArticle } from '../../types';
import { ShareButtons } from '../../components/common/ShareButtons';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';

export const NewsDetailPage: React.FC = () => {
  const { slug } = useParams();
  const [article, setArticle] = useState<NewsArticle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<NewsArticle>(`/public/news/${slug}`)
      .then(setArticle)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <LoadingSkeleton count={2} height="h-52" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-4xl font-bold uppercase">Article Not Found</h1>
        <Link to="/news" className="text-lime-400 text-sm mt-4 inline-block hover:underline">
          ← Back to News
        </Link>
      </div>
    );
  }

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <Link to="/news" className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-lime-400 hover:underline">
        <ArrowLeft className="w-4 h-4" /> Back to News
      </Link>

      <div className="space-y-3">
        <span className="inline-block px-3 py-1 rounded-full bg-lime-400/15 text-lime-400 text-xs font-bold uppercase">
          {article.category}
        </span>
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase leading-tight">
          {article.title}
        </h1>
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400 pt-1">
          <span>
            Published on{' '}
            {new Date(article.publishedAt || article.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </span>
          <ShareButtons title={article.title} />
        </div>
      </div>

      {article.image && (
        <div className="rounded-3xl overflow-hidden border border-white/10 max-h-[450px]">
          <img src={getImageUrl(article.image)} alt={article.title} className="w-full h-full object-cover" />
        </div>
      )}

      <div className="rounded-2xl bg-[#11141B] border border-white/10 p-6 sm:p-8 space-y-4 text-slate-200 leading-relaxed whitespace-pre-line">
        <p className="text-lg font-medium text-white">{article.summary}</p>
        <hr className="border-white/10" />
        <p>{article.content}</p>
      </div>
    </article>
  );
};
