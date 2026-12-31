import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export const NotFoundPage: React.FC = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center space-y-4">
    <span className="font-mono text-6xl sm:text-8xl font-extrabold text-emerald-600">404</span>
    <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-slate-900">Page Not Found</h1>
    <p className="text-sm text-slate-500 max-w-md">
      The page you are looking for does not exist or has been moved.
    </p>
    <Link
      to="/"
      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-slate-900 text-white font-semibold text-xs uppercase tracking-wider"
    >
      <ArrowLeft className="w-4 h-4" />
      Return Home
    </Link>
  </div>
);
