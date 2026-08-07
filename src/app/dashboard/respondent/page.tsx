'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { STATUS_LABELS, STATUS_COLORS } from '@/lib/types';

interface Case {
  id: number;
  case_number: string;
  title: string;
  status: string;
  complainant_name: string;
  filing_date: string;
  respondent_address: string | null;
  remarks: string | null;
}

export default function RespondentDashboardPage() {
  const router = useRouter();
  const [cases, setCases] = useState<Case[]>([]);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.json()).then(data => {
      if (data.user) setUser(data.user);
      else router.push('/login');
    });
    fetch('/api/cases').then(r => r.json()).then(data => setCases(data.cases || []));
  }, [router]);

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-slate-900">My Case</h1>
      <p className="mb-6 text-sm text-slate-500">
        View-only portal. For any questions about your case, please visit the Barangay Hall.
      </p>

      {cases.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
          No cases found for your account.
        </div>
      ) : (
        <div className="space-y-4">
          {cases.map((c) => (
            <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900">{c.title}</h3>
                  <p className="text-sm text-slate-500">Case No. {c.case_number}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Complainant: {c.complainant_name || 'N/A'} | Filed: {new Date(c.filing_date).toLocaleDateString()}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[c.status as keyof typeof STATUS_COLORS] || ''}`}>
                  {STATUS_LABELS[c.status as keyof typeof STATUS_LABELS] || c.status}
                </span>
              </div>
              {c.respondent_address && <p className="mt-2 text-xs text-slate-500">Address: {c.respondent_address}</p>}
              {c.remarks && <p className="mt-1 text-xs text-slate-500">Remarks: {c.remarks}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
