'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { STATUS_LABELS, STATUS_COLORS, CaseStatus } from '@/lib/types';

interface CaseDetail {
  id: number;
  case_number: string;
  title: string;
  description: string | null;
  complainant_name: string | null;
  complainant_address: string | null;
  respondent_name: string;
  respondent_address: string | null;
  respondent_contact: string | null;
  respondent_password: string | null;
  status: string;
  filing_date: string;
  settlement_date: string | null;
  repudiation_date: string | null;
  ctfa_date: string | null;
  remarks: string | null;
}

interface Hearing {
  id: number;
  hearing_number: number;
  scheduled_date: string;
  status: string;
  notes: string | null;
}

interface Assignment {
  id: number;
  lupon_member_name: string;
  role: string;
}

interface Attendance {
  id: number;
  hearing_id: number;
  person_name: string;
  role: string;
  attended: number;
}

interface Summon {
  id: number;
  status: string;
  respondent_credentials: string | null;
  generated_by_name: string;
  created_at: string;
}

interface Report {
  id: number;
  report_details: string;
  report_type: string;
  generated_by_name: string;
  created_at: string;
}

const STATUS_ORDER: CaseStatus[] = [
  'filed', 'for_mediation', 'ongoing_mediation', 'mediation_failed',
  'escalated_to_lupon', 'for_arbitration', 'settled', 'repudiated',
  'for_execution', 'escalated_to_court', 'closed'
];

const STATUS_FLOW: Record<CaseStatus, CaseStatus[]> = {
  filed: ['for_mediation'],
  for_mediation: ['ongoing_mediation', 'mediation_failed', 'settled'],
  ongoing_mediation: ['mediation_failed', 'settled', 'escalated_to_lupon'],
  mediation_failed: ['escalated_to_lupon', 'for_arbitration', 'settled'],
  escalated_to_lupon: ['for_arbitration', 'settled', 'escalated_to_court'],
  for_arbitration: ['settled', 'repudiated', 'escalated_to_court'],
  settled: ['repudiated', 'for_execution', 'closed'],
  repudiated: ['for_execution', 'escalated_to_court', 'closed'],
  for_execution: ['closed', 'escalated_to_court'],
  escalated_to_court: ['closed'],
  closed: [],
};

export default function CaseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [caseData, setCaseData] = useState<CaseDetail | null>(null);
  const [hearings, setHearings] = useState<Hearing[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [summons, setSummons] = useState<Summon[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [tab, setTab] = useState<'overview' | 'hearings' | 'summons' | 'attendance' | 'reports'>('overview');

  const [showHearingModal, setShowHearingModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showSummonModal, setShowSummonModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [showKpFormModal, setShowKpFormModal] = useState(false);
  const [selectedHearing, setSelectedHearing] = useState<number | null>(null);
  const [summonResult, setSummonResult] = useState<any>(null);
  const [generatingSummon, setGeneratingSummon] = useState(false);
  const [kpFormContent, setKpFormContent] = useState<string>('');
  const [attendanceRecords, setAttendanceRecords] = useState<{ person_name: string; role: string; attended: boolean }[]>([]);

  const [hearingDate, setHearingDate] = useState('');
  const [hearingNotes, setHearingNotes] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState<'member' | 'pangkat'>('member');
  const [newStatus, setNewStatus] = useState('');
  const [remarks, setRemarks] = useState('');

  function loadData() {
    fetch(`/api/cases/${id}`).then(r => r.json()).then(data => {
      setCaseData(data.case);
      setAssignments(data.assignments || []);
    });
    fetch(`/api/cases/${id}/hearings`).then(r => r.json()).then(data => setHearings(data.hearings || []));
    fetch(`/api/cases/${id}/summons`).then(r => r.json()).then(data => setSummons(data.summons || []));
    fetch(`/api/cases/${id}/attendance`).then(r => r.json()).then(data => setAttendance(data.attendance || []));
    fetch(`/api/cases/${id}/report`).then(r => r.json()).then(data => setReports(data.reports || []));
  }

  useEffect(() => { loadData(); }, [id]);

  async function scheduleHearing(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/cases/${id}/hearings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scheduled_date: hearingDate, notes: hearingNotes }),
    });
    const data = await res.json();
    if (res.ok) { setShowHearingModal(false); setHearingDate(''); setHearingNotes(''); loadData(); }
    else { alert(data.error); }
  }

  async function assignMember(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/cases/${id}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lupon_member_name: memberName, role: memberRole }),
    });
    if (res.ok) { setShowAssignModal(false); setMemberName(''); loadData(); }
  }

  async function generateSummon() {
    setGeneratingSummon(true);
    const res = await fetch(`/api/cases/${id}/summons`, { method: 'POST' });
    const data = await res.json();
    if (res.ok) {
      setSummonResult(data);
      setShowSummonModal(true);
      loadData();
    }
    setGeneratingSummon(false);
  }

  async function updateStatus(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/cases/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus, remarks }),
    });
    if (res.ok) { setShowStatusModal(false); setNewStatus(''); setRemarks(''); loadData(); }
  }

  async function updateHearingStatus(hearingId: number, status: string) {
    await fetch(`/api/cases/${id}/hearings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hearing_id: hearingId, status }),
    });
    loadData();
  }

  async function markAttendance(hearingId: number) {
    await fetch(`/api/cases/${id}/attendance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hearing_id: hearingId, records: attendanceRecords }),
    });
    loadData();
  }

  function openAttendanceModal(hearingId: number) {
    const hAttendance = attendance.filter(a => a.hearing_id === hearingId);
    const people = [
      { person_name: caseData?.complainant_name || 'Walk-in', role: 'complainant' },
      { person_name: caseData?.respondent_name || '', role: 'respondent' },
      ...(assignments.map(a => ({ person_name: a.lupon_member_name, role: a.role }))),
    ].filter(p => p.person_name);
    const records = people.map(p => ({
      person_name: p.person_name,
      role: p.role,
      attended: hAttendance.find(a => a.person_name === p.person_name)?.attended === 1,
    }));
    setAttendanceRecords(records);
    setSelectedHearing(hearingId);
    setShowAttendanceModal(true);
  }

  async function generateReport(reportType: string) {
    const msg = reportType === 'filing_action'
      ? 'Generate Certificate to File Action (KP Form No. 20)? This will set the case status to Escalated to Court.'
      : 'Generate Monthly Transmittal Report?';
    if (!confirm(msg)) return;
    const res = await fetch(`/api/cases/${id}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ report_type: reportType }),
    });
    if (res.ok) loadData();
  }

  function printReportDetails(details: string) {
    try {
      const parsed = JSON.parse(details);
      const win = window.open('', '_blank');
      if (!win) return;
      win.document.write(`
        <html><head><title>${parsed.title || 'Report'}${parsed.case_number ? ' - ' + parsed.case_number : ''}</title>
        <style>
          body { font-family: 'Times New Roman', serif; padding: 40px; max-width: 800px; margin: auto; font-size: 12pt; }
          h1, h2, h3 { text-align: center; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          td, th { padding: 8px; border: 1px solid #000; }
          .footer { margin-top: 50px; text-align: right; }
        </style></head><body>
        <h1>Republic of the Philippines</h1>
        <h2>Barangay Napolan, Pagadian City, Zamboanga del Sur</h2>
        <h3>OFFICE OF THE LUPONG TAGAPAMAYAPA</h3>
        ${parsed.title ? `<h3>${parsed.title}</h3>` : ''}
        ${parsed.case_number ? `<p style="text-align:center;"><strong>Case No.: ${parsed.case_number}</strong></p>` : ''}
        <pre style="font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.8;">${JSON.stringify(parsed, null, 2)}</pre>
        <div class="footer">
          <p>___________________________</p>
          <p><strong>MARIA SANTOS</strong></p>
          <p>Barangay Secretary / Lupon Secretary</p>
        </div>
        </body></html>`);
      win.document.close();
      win.print();
    } catch {
      const win = window.open('', '_blank');
      if (!win) return;
      win.document.write(`<pre>${details}</pre>`);
      win.document.close();
      win.print();
    }
  }

  function printKpForm(formType: string) {
    if (!caseData) return;
    const win = window.open('', '_blank');
    if (!win) return;

    const formTitle: Record<string, string> = {
      kp_form_8: 'NOTICE OF HEARING (KP Form No. 8)',
      kp_form_9: 'SUMMONS (KP Form No. 9)',
      kp_form_12: 'NOTICE OF CONCILIATION (KP Form No. 12)',
      kp_form_16: 'AMICABLE SETTLEMENT (KP Form No. 16)',
      kp_form_20: 'CERTIFICATE TO FILE ACTION (KP Form No. 20)',
    };

    win.document.write(`
      <html><head><title>${formTitle[formType] || formType} - ${caseData.case_number}</title>
      <style>
        body { font-family: 'Times New Roman', serif; padding: 40px; max-width: 800px; margin: auto; font-size: 12pt; }
        h1 { text-align: center; font-size: 16pt; margin-bottom: 5px; }
        h2 { text-align: center; font-size: 14pt; margin-bottom: 5px; }
        .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #000; padding-bottom: 15px; }
        .content { line-height: 2; text-align: justify; }
        .footer { margin-top: 50px; text-align: right; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        td, th { padding: 8px; border: 1px solid #000; }
        .label { font-weight: bold; }
      </style></head><body>
      <div class="header">
        <h1>Republic of the Philippines</h1>
        <h2>Barangay Napolan, Pagadian City, Zamboanga del Sur</h2>
        <h3 style="margin-top:20px;">OFFICE OF THE LUPONG TAGAPAMAYAPA</h3>
        <h4>${formTitle[formType] || formType}</h4>
        <p><strong>Case No.: ${caseData.case_number}</strong></p>
      </div>
      <div class="content">
        ${formType === 'kp_form_9' ? `
        <p><strong>TO: ${caseData.respondent_name}</strong></p>
        <p>${caseData.respondent_address || ''}</p>
        <p style="margin-top:20px;">You are hereby SUMMONED to appear before the Lupon Tagapamayapa of Barangay Napolan, Pagadian City, for mediation/conciliation proceedings regarding the complaint filed against you by ${caseData.complainant_name || 'the complainant'} concerning ${caseData.title}.</p>
        <p>FAILURE TO APPEAR on the scheduled date without justifiable cause shall be considered a waiver of your right to present your defense, and the case may proceed ex parte.</p>
        <p>WITNESS: The Punong Barangay of Barangay Napolan, Pagadian City, this ${new Date().toLocaleDateString()}.</p>
        ` : formType === 'kp_form_8' ? `
        <p><strong>TO: ALL CONCERNED PARTIES</strong></p>
        <p>Please take notice that the Lupon Tagapamayapa of Barangay Napolan will conduct a MEDIATION HEARING on the following:</p>
        <table>
          <tr><td class="label">Case No.:</td><td>${caseData.case_number}</td></tr>
          <tr><td class="label">Parties:</td><td>${caseData.complainant_name || 'Complainant'} vs. ${caseData.respondent_name}</td></tr>
          <tr><td class="label">Nature:</td><td>${caseData.title}</td></tr>
          <tr><td class="label">Date:</td><td>${hearings[0] ? new Date(hearings[0].scheduled_date).toLocaleString() : 'To be scheduled'}</td></tr>
        </table>
        ` : formType === 'kp_form_12' ? `
        <p><strong>TO: ALL CONCERNED PARTIES</strong></p>
        <p>Please take notice that the Pangkat Tagapagkasundo of Barangay Napolan will conduct a CONCILIATION/ARBITRATION HEARING on the following:</p>
        <table>
          <tr><td class="label">Case No.:</td><td>${caseData.case_number}</td></tr>
          <tr><td class="label">Parties:</td><td>${caseData.complainant_name || 'Complainant'} vs. ${caseData.respondent_name}</td></tr>
          <tr><td class="label">Nature:</td><td>${caseData.title}</td></tr>
        </table>
        ` : formType === 'kp_form_16' ? `
        <p><strong>AMICABLE SETTLEMENT</strong></p>
        <p>This Amicable Settlement is entered into by and between:</p>
        <p><strong>${caseData.complainant_name || 'Complainant'}</strong> - hereinafter referred to as the COMPLAINANT</p>
        <p><strong>${caseData.respondent_name}</strong> - hereinafter referred to as the RESPONDENT</p>
        <p style="margin-top:20px;">WHEREAS, the parties have submitted their dispute to the Lupon Tagapamayapa for mediation/conciliation;</p>
        <p>WHEREAS, after several conferences, the parties have voluntarily and freely agreed to settle their dispute under the following terms and conditions...</p>
        <p>Executed this ${new Date().toLocaleDateString()} at Barangay Napolan, Pagadian City, Zamboanga del Sur.</p>
        <table>
          <tr><td>___________________________</td><td>___________________________</td></tr>
          <tr><td>Complainant</td><td>Respondent</td></tr>
        </table>
        ` : formType === 'kp_form_20' ? `
        <p><strong>CERTIFICATE TO FILE ACTION</strong></p>
        <p>This is to CERTIFY that:</p>
        <p>1. The above-named parties have submitted their dispute for mediation/conciliation before the Lupon Tagapamayapa of Barangay Napolan, Pagadian City;</p>
        <p>2. The Lupon Chairman has exerted efforts to bring the parties to an amicable settlement but the same has failed;</p>
        <p>3. Accordingly, the complainant is hereby authorized to file the appropriate action in the proper court or government office in accordance with Section 412 of R.A. 7160.</p>
        <table>
          <tr><td>Case No.:</td><td>${caseData.case_number}</td></tr>
          <tr><td>Parties:</td><td>${caseData.complainant_name || 'Complainant'} vs. ${caseData.respondent_name}</td></tr>
          <tr><td>Nature of Dispute:</td><td>${caseData.title}</td></tr>
        </table>
        <p>Issued this ${new Date().toLocaleDateString()} at Barangay Napolan, Pagadian City, Zamboanga del Sur.</p>
        ` : `<p>KP Form content for ${formType}</p>`}
      </div>
      <div class="footer">
        <p>___________________________</p>
        <p><strong>MARIA SANTOS</strong></p>
        <p>Barangay Secretary / Lupon Secretary</p>
      </div>
      <p style="text-align:center;margin-top:30px;font-size:10px;">This document was generated by HUSTISYAKONEK - Barangay Case Management System on ${new Date().toLocaleString()}</p>
    </body></html>`);
    win.document.close();
    win.print();
  }

  if (!caseData) return <div className="text-slate-500">Loading case...</div>;

  const statusIdx = STATUS_ORDER.indexOf(caseData.status as CaseStatus);
  const availableStatuses = STATUS_FLOW[caseData.status as CaseStatus] || [];

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'hearings', label: `Hearings (${hearings.length})` },
    { key: 'summons', label: `Summons (${summons.length})` },
    { key: 'attendance', label: 'Attendance' },
    { key: 'reports', label: 'Reports' },
  ] as const;

  return (
    <div>
      <div className="mb-4 text-sm text-slate-500">
        <button onClick={() => router.push('/dashboard/secretary/cases')} className="hover:text-slate-700">Cases</button>
        <span className="mx-2">/</span>
        <span className="text-slate-900">{caseData.case_number}</span>
      </div>

      {/* Case Header */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{caseData.title}</h1>
            <p className="mt-1 text-sm text-slate-500">Case No. {caseData.case_number}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-sm font-medium ${STATUS_COLORS[caseData.status as keyof typeof STATUS_COLORS] || ''}`}>
            {STATUS_LABELS[caseData.status as keyof typeof STATUS_LABELS] || caseData.status}
          </span>
        </div>

        {/* Status Progress Bar */}
        <div className="mt-4 flex items-center gap-1 overflow-x-auto pb-2">
          {STATUS_ORDER.map((s, i) => {
            const colors = STATUS_COLORS[s] || 'bg-gray-100 text-gray-800';
            const isActive = i <= statusIdx;
            const isCurrent = i === statusIdx;
            return (
              <div key={s} className="flex items-center gap-1">
                <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-medium ${isCurrent ? 'ring-2 ring-blue-400 ring-offset-1 ' : ''}${isActive ? colors : 'bg-gray-100 text-gray-400'}`}>
                  {STATUS_LABELS[s]}
                </span>
                {i < STATUS_ORDER.length - 1 && <span className={`h-px w-3 ${i < statusIdx ? 'bg-blue-400' : 'bg-gray-200'}`} />}
              </div>
            );
          })}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-400">Complainant</p>
            <p className="text-sm font-medium text-slate-900">{caseData.complainant_name || 'Walk-in'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Respondent</p>
            <p className="text-sm font-medium text-slate-900">{caseData.respondent_name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Filed</p>
            <p className="text-sm font-medium text-slate-900">{new Date(caseData.filing_date).toLocaleDateString()}</p>
          </div>
        </div>
        {caseData.description && <p className="mt-3 text-sm text-slate-600">{caseData.description}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => setShowStatusModal(true)} className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700">
            Update Status
          </button>
          <button onClick={generateSummon} disabled={generatingSummon} className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-500 disabled:opacity-50">
            {generatingSummon ? 'Generating...' : 'Generate Summons (KP Form 9)'}
          </button>
          <button onClick={() => setShowHearingModal(true)} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500">
            Schedule Hearing
          </button>
          <button onClick={() => setShowKpFormModal(true)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
            Print KP Form
          </button>
          <button onClick={() => setShowAssignModal(true)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
            Assign Lupon Member
          </button>
          {caseData.status !== 'settled' && caseData.status !== 'closed' && caseData.status !== 'escalated_to_court' && (
            <button onClick={() => generateReport('filing_action')} className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-500">
              Issue CTFA (KP Form 20)
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-1 rounded-lg bg-slate-100 p-1">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`rounded-md px-4 py-2 text-sm font-medium transition ${tab === t.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab: Overview */}
      {tab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="mb-4 text-sm font-semibold text-slate-900">Case Information</h3>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                <tr><td className="py-2 text-slate-500">Nature of Dispute</td><td className="py-2 text-slate-900">{caseData.title}</td></tr>
                <tr><td className="py-2 text-slate-500">Case No.</td><td className="py-2 text-slate-900">{caseData.case_number}</td></tr>
                <tr><td className="py-2 text-slate-500">Status</td><td className="py-2">{STATUS_LABELS[caseData.status as keyof typeof STATUS_LABELS]}</td></tr>
                <tr><td className="py-2 text-slate-500">Complainant</td><td className="py-2 text-slate-900">{caseData.complainant_name || 'Walk-in'}</td></tr>
                <tr><td className="py-2 text-slate-500">Respondent</td><td className="py-2 text-slate-900">{caseData.respondent_name}</td></tr>
                <tr><td className="py-2 text-slate-500">Respondent Contact</td><td className="py-2 text-slate-900">{caseData.respondent_contact || 'N/A'}</td></tr>
                <tr><td className="py-2 text-slate-500">Filing Date</td><td className="py-2 text-slate-900">{new Date(caseData.filing_date).toLocaleDateString()}</td></tr>
                {caseData.settlement_date && <tr><td className="py-2 text-slate-500">Settlement Date</td><td className="py-2 text-slate-900">{new Date(caseData.settlement_date).toLocaleDateString()}</td></tr>}
                {caseData.repudiation_date && <tr><td className="py-2 text-slate-500">Repudiation Date</td><td className="py-2 text-slate-900">{new Date(caseData.repudiation_date).toLocaleDateString()}</td></tr>}
                {caseData.ctfa_date && <tr><td className="py-2 text-slate-500">CTFA Issued</td><td className="py-2 text-slate-900">{new Date(caseData.ctfa_date).toLocaleDateString()}</td></tr>}
                {caseData.remarks && <tr><td className="py-2 text-slate-500">Remarks</td><td className="py-2 text-slate-900">{caseData.remarks}</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="mb-4 text-sm font-semibold text-slate-900">Assigned Lupon Members</h3>
            {assignments.length === 0 ? (
              <p className="text-sm text-slate-400">No members assigned yet.</p>
            ) : (
              <table className="w-full text-sm">
                <thead><tr className="text-xs text-slate-500"><th className="py-2 text-left font-medium">Name</th><th className="py-2 text-left font-medium">Role</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {assignments.map((a) => (
                    <tr key={a.id}><td className="py-2 text-slate-900">{a.lupon_member_name}</td><td className="py-2 text-slate-600 capitalize">{a.role === 'pangkat' ? 'Pangkat Tagapagkasundo' : 'Lupon Member'}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Tab: Hearings */}
      {tab === 'hearings' && (
        <div className="space-y-4">
          {hearings.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
              No hearings scheduled yet.
            </div>
          ) : (
            hearings.map((h, idx) => {
              const prevDate = idx > 0 ? new Date(hearings[idx - 1].scheduled_date) : null;
              const currDate = new Date(h.scheduled_date);
              const diffDays = prevDate ? Math.floor((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24)) : null;
              return (
                <div key={h.id} className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-semibold text-slate-900">Hearing #{h.hearing_number}</h4>
                      <p className="mt-1 text-sm text-slate-500">{new Date(h.scheduled_date).toLocaleString()}</p>
                      {diffDays !== null && (
                        <p className={`mt-1 text-xs ${diffDays >= 15 ? 'text-green-600' : 'text-red-600'}`}>
                          {diffDays} days since last hearing {diffDays >= 15 ? '(15-day interval met)' : '(15-day interval NOT met)'}
                        </p>
                      )}
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      h.status === 'completed' ? 'bg-green-100 text-green-800' :
                      h.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {h.status.charAt(0).toUpperCase() + h.status.slice(1)}
                    </span>
                  </div>
                  {h.notes && <p className="mt-2 text-sm text-slate-600">{h.notes}</p>}
                  <div className="mt-3 flex gap-2">
                    {h.status === 'scheduled' && (
                      <>
                        <button onClick={() => updateHearingStatus(h.id, 'completed')} className="rounded bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 hover:bg-green-100">Mark Completed</button>
                        <button onClick={() => updateHearingStatus(h.id, 'cancelled')} className="rounded bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100">Cancel</button>
                        <button onClick={() => openAttendanceModal(h.id)} className="rounded bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100">Attendance</button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab: Summons */}
      {tab === 'summons' && (
        <div className="space-y-4">
          {summons.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
              No summons generated yet.
            </div>
          ) : (
            summons.map((s) => (
              <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">Summons (KP Form No. 9) #{s.id}</p>
                    <p className="text-xs text-slate-500">Generated by {s.generated_by_name} on {new Date(s.created_at).toLocaleString()}</p>
                    {s.respondent_credentials && (
                      <p className="mt-2 text-xs text-slate-600">{s.respondent_credentials}</p>
                    )}
                  </div>
                  <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800 capitalize">{s.status}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab: Attendance */}
      {tab === 'attendance' && (
        <div className="space-y-6">
          {hearings.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
              No hearings to record attendance for.
            </div>
          ) : (
            hearings.map((h) => {
              const hAttendance = attendance.filter(a => a.hearing_id === h.id);
              return (
                <div key={h.id} className="rounded-xl border border-slate-200 bg-white p-5">
                  <h4 className="mb-3 font-semibold text-slate-900">Hearing #{h.hearing_number} - {new Date(h.scheduled_date).toLocaleDateString()}</h4>
                  {hAttendance.length === 0 ? (
                    <p className="text-sm text-slate-400">No attendance recorded.</p>
                  ) : (
                    <table className="w-full text-sm">
                      <thead><tr className="text-xs text-slate-500"><th className="py-2 text-left font-medium">Name</th><th className="py-2 text-left font-medium">Role</th><th className="py-2 text-left font-medium">Status</th></tr></thead>
                      <tbody className="divide-y divide-slate-100">
                        {hAttendance.map((a) => (
                          <tr key={a.id}>
                            <td className="py-2 text-slate-900">{a.person_name}</td>
                            <td className="py-2 capitalize text-slate-600">{a.role}</td>
                            <td className="py-2">
                              <span className={`text-xs font-medium ${a.attended ? 'text-green-600' : 'text-red-600'}`}>
                                {a.attended ? 'Present' : 'Absent'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab: Reports */}
      {tab === 'reports' && (
        <div className="space-y-4">
          <div className="flex gap-2 mb-4">
            <button onClick={() => generateReport('filing_action')} className="rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-500">
              Generate CTFA (KP Form 20)
            </button>
            <button onClick={() => generateReport('monthly_transmittal')} className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-medium text-white hover:bg-purple-500">
              Generate Monthly Report
            </button>
          </div>
          {reports.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
              No reports generated yet.
            </div>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-slate-900">
                      {r.report_type === 'monthly_transmittal' ? 'Monthly Transmittal Report' : 'Certificate to File Action (KP Form No. 20)'}
                    </h4>
                    <p className="text-xs text-slate-500">Generated by {r.generated_by_name} on {new Date(r.created_at).toLocaleString()}</p>
                  </div>
                  <button
                    onClick={() => r.report_type === 'filing_action' ? printKpForm('kp_form_20') : printReportDetails(r.report_details)}
                    className="rounded border border-slate-300 px-3 py-1 text-xs text-slate-600 hover:bg-slate-50"
                  >
                    Print
                  </button>
                </div>
                <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-xs text-slate-700">{r.report_details}</pre>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modals */}
      {showHearingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setShowHearingModal(false)}>
          <div className="w-full max-w-md rounded-xl bg-white p-6" onClick={e => e.stopPropagation()}>
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Schedule Hearing</h3>
            <p className="mb-3 text-xs text-amber-600">Note: Under Section 8, Rule VI of the KP Rules, hearings must be scheduled at least 15 days apart.</p>
            <form onSubmit={scheduleHearing} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Date & Time *</label>
                <input type="datetime-local" value={hearingDate} onChange={e => setHearingDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:border-blue-400 focus:outline-none" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Notes</label>
                <textarea value={hearingNotes} onChange={e => setHearingNotes(e.target.value)} rows={3}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:border-blue-400 focus:outline-none" />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowHearingModal(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500">Schedule</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setShowAssignModal(false)}>
          <div className="w-full max-w-md rounded-xl bg-white p-6" onClick={e => e.stopPropagation()}>
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Assign Lupon Member</h3>
            <form onSubmit={assignMember} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Member Name *</label>
                <input type="text" value={memberName} onChange={e => setMemberName(e.target.value)}
                  placeholder="Enter full name of Lupon member"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:border-blue-400 focus:outline-none" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Role</label>
                <select value={memberRole} onChange={e => setMemberRole(e.target.value as any)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:border-blue-400 focus:outline-none">
                  <option value="member">Lupon Member</option>
                  <option value="pangkat">Pangkat Tagapagkasundo</option>
                </select>
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowAssignModal(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500">Assign</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setShowStatusModal(false)}>
          <div className="w-full max-w-md rounded-xl bg-white p-6" onClick={e => e.stopPropagation()}>
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Update Case Status</h3>
            <p className="mb-3 text-xs text-slate-500">Current: <strong>{STATUS_LABELS[caseData.status as keyof typeof STATUS_LABELS]}</strong></p>
            <form onSubmit={updateStatus} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">New Status *</label>
                <select value={newStatus} onChange={e => setNewStatus(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:border-blue-400 focus:outline-none" required>
                  <option value="">Select status...</option>
                  {availableStatuses.map(s => (
                    <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Remarks</label>
                <textarea value={remarks} onChange={e => setRemarks(e.target.value)} rows={3}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:border-blue-400 focus:outline-none" />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowStatusModal(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showSummonModal && summonResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setShowSummonModal(false)}>
          <div className="w-full max-w-lg rounded-xl bg-white p-6" onClick={e => e.stopPropagation()}>
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Summons Generated (KP Form No. 9)</h3>
            <div className="space-y-2 text-sm">
              <p><strong>Case No.:</strong> {summonResult.case_number}</p>
              <p><strong>Complainant:</strong> {summonResult.complainant_name || 'N/A'}</p>
              <p><strong>Respondent:</strong> {summonResult.respondent_name}</p>
              <p><strong>Respondent Password:</strong> <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-blue-700">{summonResult.respondent_password}</code></p>
              <p className="text-xs text-slate-500">Provide this password to the respondent along with the printed summons so they can log in to view their case.</p>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => printKpForm('kp_form_9')} className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500">Print Summons</button>
              <button onClick={() => setShowSummonModal(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700">Close</button>
            </div>
          </div>
        </div>
      )}

      {showKpFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setShowKpFormModal(false)}>
          <div className="w-full max-w-md rounded-xl bg-white p-6" onClick={e => e.stopPropagation()}>
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Print KP Form</h3>
            <p className="mb-4 text-sm text-slate-500">Select the KP Form to print:</p>
            <div className="space-y-2">
              {[
                { type: 'kp_form_8', label: 'Notice of Hearing (KP Form No. 8)' },
                { type: 'kp_form_9', label: 'Summons (KP Form No. 9)' },
                { type: 'kp_form_12', label: 'Notice of Conciliation (KP Form No. 12)' },
                { type: 'kp_form_16', label: 'Amicable Settlement (KP Form No. 16)' },
                { type: 'kp_form_20', label: 'Certificate to File Action (KP Form No. 20)' },
              ].map((form) => (
                <button
                  key={form.type}
                  onClick={() => { printKpForm(form.type); setShowKpFormModal(false); }}
                  className="w-full rounded-lg border border-slate-200 px-4 py-3 text-left text-sm text-slate-700 hover:bg-slate-50"
                >
                  {form.label}
                </button>
              ))}
            </div>
            <div className="mt-4 flex justify-end">
              <button onClick={() => setShowKpFormModal(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {showAttendanceModal && selectedHearing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => { setShowAttendanceModal(false); setSelectedHearing(null); }}>
          <div className="w-full max-w-md rounded-xl bg-white p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900">Attendance - Hearing #{hearings.find(h => h.id === selectedHearing)?.hearing_number}</h3>
            </div>
            <p className="mb-3 text-sm text-slate-500">Mark attendance for each party:</p>
            <div className="space-y-3">
              {attendanceRecords.map((rec, idx) => (
                <div key={rec.person_name} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                  <span className="text-sm text-slate-700">{rec.role === 'complainant' ? 'Complainant' : rec.role === 'respondent' ? 'Respondent' : `Lupon: ${rec.person_name}`}: {rec.person_name}</span>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rec.attended}
                      onChange={() => {
                        const updated = [...attendanceRecords];
                        updated[idx] = { ...updated[idx], attended: !updated[idx].attended };
                        setAttendanceRecords(updated);
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className={`text-xs font-medium ${rec.attended ? 'text-green-600' : 'text-slate-400'}`}>
                      {rec.attended ? 'Present' : 'Absent'}
                    </span>
                  </label>
                </div>
              ))}
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => { setShowAttendanceModal(false); setSelectedHearing(null); }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700">Cancel</button>
              <button onClick={() => { markAttendance(selectedHearing); setShowAttendanceModal(false); setSelectedHearing(null); }}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500">Save Attendance</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
