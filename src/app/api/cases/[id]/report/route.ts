import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAuthUser, createAuditLog } from '@/lib/auth';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const reports = await query(
      `SELECT fr.*, u.name as generated_by_name
       FROM filing_reports fr LEFT JOIN users u ON fr.generated_by = u.id
       WHERE fr.case_id = ? ORDER BY fr.created_at DESC`,
      [id]
    );
    return NextResponse.json({ reports });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch reports' }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user || user.role !== 'secretary') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const { report_type } = await req.json();

    const caseData = await query('SELECT * FROM cases WHERE id = ?', [id]) as any[];
    if (caseData.length === 0) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }

    const c = caseData[0];
    const hearings = await query(
      'SELECT * FROM hearings WHERE case_id = ? ORDER BY hearing_number', [id]
    ) as any[];

    if (!report_type || report_type === 'filing_action') {
      const reportDetails = JSON.stringify({
        form_type: 'KP Form No. 20',
        title: 'CERTIFICATE TO FILE ACTION',
        case_number: c.case_number,
        complainant: c.complainant_name,
        respondent: c.respondent_name,
        filing_date: c.filing_date,
        nature_of_dispute: c.title,
        hearings_conducted: hearings.length,
        certification: 'This is to certify that the parties have personally appeared before the Lupon Tagapamayapa for mediation/conciliation proceedings, but failed to reach a settlement, thereby authorizing the complainant to file the case in the appropriate court or government office.',
        issued_date: new Date().toISOString(),
      });

      await query(
        "INSERT INTO filing_reports (case_id, generated_by, report_details, report_type) VALUES (?, ?, ?, 'filing_action')",
        [id, user.id, reportDetails]
      );

      await query("UPDATE cases SET status = 'escalated_to_court', ctfa_date = NOW() WHERE id = ? AND status NOT IN ('settled','closed')", [id]);

      await createAuditLog(user.id, 'GENERATE_CTFA', `Generated KP Form No. 20 (CTFA) for case ${c.case_number}`);
    } else if (report_type === 'monthly_transmittal') {
      const month = new Date().getMonth() + 1;
      const year = new Date().getFullYear();

      const allCases = await query(
        "SELECT * FROM cases WHERE MONTH(filing_date) = ? AND YEAR(filing_date) = ? ORDER BY filing_date",
        [month, year]
      ) as any[];

      const reportDetails = JSON.stringify({
        form_type: 'Monthly Transmittal of Final Reports',
        month: `${month.toString().padStart(2, '0')}/${year}`,
        total_cases: allCases.length,
        cases: allCases.map((ca: any) => ({
          case_number: ca.case_number,
          parties: `${ca.complainant_name || 'Complainant'} vs ${ca.respondent_name}`,
          nature: ca.title,
          status: ca.status,
          date_filed: ca.filing_date,
        })),
      });

      await query(
        "INSERT INTO filing_reports (case_id, generated_by, report_details, report_type) VALUES (?, ?, ?, 'monthly_transmittal')",
        [id, user.id, reportDetails]
      );

      await createAuditLog(user.id, 'GENERATE_MONTHLY_REPORT', `Generated Monthly Transmittal Report for ${month}/${year}`);
    }

    return NextResponse.json({ message: `${report_type === 'monthly_transmittal' ? 'Monthly report' : 'CTFA'} generated` });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to generate report' }, { status: 500 });
  }
}
