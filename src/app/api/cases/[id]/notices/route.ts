import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAuthUser, createAuditLog } from '@/lib/auth';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const notices = await query(
      `SELECT n.*, u.name as generated_by_name
       FROM notices n LEFT JOIN users u ON n.generated_by = u.id
       WHERE n.case_id = ? ORDER BY n.created_at DESC`, [id]
    );
    return NextResponse.json({ notices });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch notices' }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user || user.role !== 'secretary') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const caseData = await query('SELECT * FROM cases WHERE id = ?', [id]) as any[];
    if (caseData.length === 0) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }

    const caseRecord = caseData[0];
    const { recipient_type, scheduled_date, notice_type, hearing_id } = await req.json();

    if (!recipient_type || !scheduled_date) {
      return NextResponse.json({ error: 'Recipient type and scheduled date are required' }, { status: 400 });
    }

    const recipientName = recipient_type === 'complainant'
      ? caseRecord.complainant_name || 'Complainant'
      : caseRecord.respondent_name;

    const kpFormNumber = notice_type === 'conciliation' ? 'KP Form No. 12' : 'KP Form No. 8';

    const result = await query(
      `INSERT INTO notices (case_id, hearing_id, generated_by, notice_type, recipient_name, recipient_type, scheduled_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, hearing_id || null, user.id, notice_type || 'mediation', recipientName, recipient_type, scheduled_date]
    ) as any;

    await createAuditLog(user.id, 'GENERATE_NOTICE',
      `Generated ${kpFormNumber} (${notice_type || 'mediation'} notice) for ${recipient_type} on case ${caseRecord.case_number}`);

    return NextResponse.json({
      message: 'Notice generated',
      noticeId: result.insertId,
      case_number: caseRecord.case_number,
      kp_form: kpFormNumber,
      recipient_name: recipientName,
      recipient_type,
      scheduled_date,
      notice_type: notice_type || 'mediation',
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to generate notice' }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user || user.role !== 'secretary') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const { notice_id, status } = await req.json();

    if (!notice_id || !status) {
      return NextResponse.json({ error: 'Notice ID and status are required' }, { status: 400 });
    }

    if (!['generated', 'served'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    await query('UPDATE notices SET status = ? WHERE id = ? AND case_id = ?', [status, notice_id, id]);
    await createAuditLog(user.id, 'UPDATE_NOTICE', `Updated notice #${notice_id} status to ${status}`);

    return NextResponse.json({ message: 'Notice updated' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update notice' }, { status: 500 });
  }
}
