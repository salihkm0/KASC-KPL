import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';

interface AuditRow {
  _id: string;
  userEmail: string;
  userRole: string;
  action: string;
  entity: string;
  details: string;
  createdAt: string;
}

export const AdminAuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditRow[]>([]);

  useEffect(() => {
    apiFetch<{ logs: AuditRow[] }>('/admin/audit-logs')
      .then((res) => setLogs(res.logs || []))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Security Trail</p>
        <h1 className="font-display text-3xl font-extrabold uppercase text-slate-900">Audit Logs</h1>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[540px]">
          <thead>
            <tr className="border-b border-slate-200 uppercase text-slate-500 bg-slate-50">
              <th className="py-3 px-4">Time</th>
              <th className="py-3 px-4">User</th>
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((l) => (
              <tr key={l._id} className="hover:bg-slate-50">
                <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                  {new Date(l.createdAt).toLocaleString()}
                </td>
                <td className="py-3 px-4 text-slate-900 font-medium">{l.userEmail}</td>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono font-bold">
                    {l.action}
                  </span>
                </td>
                <td className="py-3 px-4 text-slate-600">{l.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
