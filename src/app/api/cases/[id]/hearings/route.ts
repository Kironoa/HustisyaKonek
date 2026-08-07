import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAuthUser, createAuditLog, createNotification } from '@/lib/auth';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const hearings = await query(
      'SELECT * FROM hearings WHERE case_id = ? ORDER BY hearing_number ASC', [id]
    );
    return NextResponse.json({ hearings });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch hearings' }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user || user.role !== 'secretary') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const { scheduled_date, notes } = await req.json();
    if (!scheduled_date) {
      return NextResponse.json({ error: 'Scheduled date is required' }, { status: 400 });
    }

    const count = await query('SELECT COUNT(*) as cnt FROM hearings WHERE case_id = ?', [id]) as any[];
    const hearingNumber = count[0].cnt + 1;

    const scheduledDateTime = new Date(scheduled_date);

    if (hearingNumber > 1) {
      const lastHearing = await query(
        'SELECT scheduled_date FROM hearings WHERE case_id = ? ORDER BY hearing_number DESC LIMIT 1', [id]
      ) as any[];
      if (lastHearing.length > 0) {
        const lastDate = new Date(lastHearing[0].scheduled_date);
        const diffDays = Math.floor((scheduledDateTime.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays < 15) {
          return NextResponse.json({
            error: `Under Section 8, Rule VI of the KP Rules, hearings must be scheduled at least 15 days apart. Only ${diffDays} day(s) have passed since the last hearing.`
          }, { status: 400 });
        }
      }
    }

    await query(
      'INSERT INTO hearings (case_id, hearing_number, scheduled_date, notes) VALUES (?, ?, ?, ?)',
      [id, hearingNumber, scheduled_date, notes || null]
    );

    if (hearingNumber === 1) {
      await query("UPDATE cases SET status = 'for_mediation' WHERE id = ? AND status = 'filed'", [id]);
    }

    await createAuditLog(user.id, 'SCHEDULE_HEARING', `Scheduled hearing #${hearingNumber} for case #${id} on ${scheduled_date}`);

    return NextResponse.json({ message: 'Hearing scheduled' }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to schedule hearing' }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user || user.role !== 'secretary') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const { hearing_id, status, notes } = await req.json();

    await query(
      'UPDATE hearings SET status = ?, notes = COALESCE(?, notes) WHERE id = ? AND case_id = ?',
      [status, notes, hearing_id, id]
    );

    if (status === 'completed') {
      const hearing = await query('SELECT hearing_number FROM hearings WHERE id = ?', [hearing_id]) as any[];
      if (hearing.length > 0 && hearing[0].hearing_number === 2) {
        await query("UPDATE cases SET status = 'mediation_failed' WHERE id = ? AND status IN ('for_mediation','ongoing_mediation')", [id]);
      }
    }

    await createAuditLog(user.id, 'UPDATE_HEARING', `Updated hearing #${hearing_id} for case #${id}`);

    return NextResponse.json({ message: 'Hearing updated' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update hearing' }, { status: 500 });
  }
}
