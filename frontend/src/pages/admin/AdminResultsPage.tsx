import React, { useEffect, useState } from 'react';
import { CheckCircle2, EyeOff, FileText, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { Match } from '../../types';

export const AdminResultsPage: React.FC = () => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Match | null>(null);
  const [reportText, setReportText] = useState('');

  const load = () => {
    setLoading(true);
    apiFetch<Match[]>('/admin/matches')
      .then((all) => setMatches(all.filter((m) => ['Full Time', 'Live', 'Half Time'].includes(m.status))))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const togglePublish = async (m: Match) => {
    await apiFetch(`/admin/matches/${m._id}/live-action`, {
      method: 'POST',
      body: JSON.stringify({ action: m.isResultPublished ? 'unpublish_result' : 'publish_result' }),
    });
    load();
  };

  const saveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await apiFetch(`/admin/matches/${editing._id}`, {
      method: 'PUT',
      body: JSON.stringify({ matchReport: reportText }),
    });
    setEditing(null);
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Standings Confirmation</p>
        <h1 className="font-display text-3xl font-extrabold uppercase text-slate-900">Results Management</h1>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[540px]">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 bg-slate-50">
              <th className="py-3 px-4">Match</th>
              <th className="py-3 px-4 text-center">Score</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-4 text-center">Published</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-xs text-slate-400">
                  Loading results...
                </td>
              </tr>
            ) : matches.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                  No live or completed matches yet. Results will appear here once matches are started or finished in{' '}
                  <strong className="text-slate-800">Live Control</strong>.
                </td>
              </tr>
            ) : (
              matches.map((m) => (
              <tr key={m._id} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-semibold text-slate-900">
                  {m.homeTeam?.name || m.homePlaceholder} vs {m.awayTeam?.name || m.awayPlaceholder}
                  <p className="text-xs text-slate-500 font-normal">{m.round}</p>
                </td>
                <td className="py-3 px-4 text-center font-mono text-base font-bold text-emerald-700">
                  {m.homeScore} - {m.awayScore}
                </td>
                <td className="py-3 px-4 text-center text-xs text-slate-600">{m.status}</td>
                <td className="py-3 px-4 text-center">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      m.isResultPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {m.isResultPublished ? 'Published' : 'Unpublished'}
                  </span>
                </td>
                <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                  <button
                    onClick={() => {
                      setEditing(m);
                      setReportText(m.matchReport || '');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                  >
                    <FileText className="w-3.5 h-3.5" /> Report
                  </button>
                  <button
                    onClick={() => togglePublish(m)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold ${
                      m.isResultPublished
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-slate-900 text-white'
                    }`}
                  >
                    {m.isResultPublished ? <EyeOff className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    {m.isResultPublished ? 'Unpublish' : 'Publish'}
                  </button>
                </td>
              </tr>
            ))
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold uppercase text-slate-900">Match Report</h2>
              <button onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={saveReport} className="space-y-4">
              <textarea
                rows={5}
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder="Write match summary..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-slate-900 text-white font-semibold text-xs uppercase"
              >
                Save Match Report
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
