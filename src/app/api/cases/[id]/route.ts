import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAuthUser, createAuditLog } from '@/lib/auth';

const VALID_STATUSES = [
  'filed', 'for_mediation', 'ongoing_mediation', 'mediation_failed',
  'escalated_to_lupon', 'for_arbitration', 'settled', 'repudiated',
  'for_execution', 'escalated_to_court', 'closed'
];

const STATUS_LABELS: Record<string, string> = {
  filed: 'Filed',
  for_mediation: 'For Mediation',
  ongoing_mediation: 'Ongoing Mediation',
  mediation_failed: 'Mediation Failed',
  escalated_to_lupon: 'Escalated to Lupon',
  for_arbitration: 'For Arbitration',
  settled: 'Settled',
  repudiated: 'Repudiated',
  for_execution: 'For Execution',
  escalated_to_court: 'Escalated to Court',
  closed: 'Closed',
};

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const cases = await query(`SELECT * FROM cases WHERE id = ?`, [id]) as any[];

    if (cases.length === 0) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }

    const caseData = cases[0];

    const assignments = await query(
      `SELECT * FROM case_assignments WHERE case_id = ?`, [id]
    );

    let notices: any[] = [];
    try {
      notices = await query(
        `SELECT n.*, u.name as generated_by_name
         FROM notices n LEFT JOIN users u ON n.generated_by = u.id
         WHERE n.case_id = ? ORDER BY n.created_at DESC`, [id]
      ) as any[];
    } catch {
      notices = [];
    }

    return NextResponse.json({ case: caseData, assignments, notices });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch case' }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'secretary') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();

    if (body.status) {
      if (!VALID_STATUSES.includes(body.status)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
      }

      const updates: string[] = [];
      const updateParams: any[] = [];

      updates.push('status = ?');
      updateParams.push(body.status);

      if (body.status === 'settled') {
        updates.push('settlement_date = NOW()');
      }
      if (body.status === 'repudiated') {
        updates.push('repudiation_date = NOW()');
      }
      if (body.status === 'escalated_to_court') {
        updates.push('ctfa_date = NOW()');
      }
      if (body.remarks) {
        updates.push('remarks = ?');
        updateParams.push(body.remarks);
      }

      updateParams.push(id);
      await query(`UPDATE cases SET ${updates.join(', ')} WHERE id = ?`, updateParams);

      await createAuditLog(user.id, 'UPDATE_CASE_STATUS', `Updated case #${id} status to ${STATUS_LABELS[body.status] || body.status}`);

      if (body.status === 'settled') {
        const caseRecord = await query('SELECT case_number, title FROM cases WHERE id = ?', [id]) as any[];
        if (caseRecord.length > 0) {
          await query(
            `INSERT INTO filing_reports (case_id, generated_by, report_details, report_type) VALUES (?, ?, ?, ?)`,
            [id, user.id, `Case ${caseRecord[0].case_number} (${caseRecord[0].title}) was settled with an amicable settlement.`, 'filing_action']
          );
        }
      }

      if (body.status === 'escalated_to_court') {
        const caseRecord = await query('SELECT case_number, title FROM cases WHERE id = ?', [id]) as any[];
        if (caseRecord.length > 0) {
          await query(
            `INSERT INTO filing_reports (case_id, generated_by, report_details, report_type) VALUES (?, ?, ?, ?)`,
            [id, user.id, `CTFA issued for case ${caseRecord[0].case_number} (${caseRecord[0].title}). All barangay avenues exhausted.`, 'filing_action']
          );
        }
      }
    }

    return NextResponse.json({ message: 'Case updated' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update case' }, { status: 500 });
  }
}
