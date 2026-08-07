import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAuthUser, createAuditLog } from '@/lib/auth';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user || user.role !== 'secretary') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const { lupon_member_name, role } = await req.json();

    if (!lupon_member_name) {
      return NextResponse.json({ error: 'Member name is required' }, { status: 400 });
    }

    await query(
      'INSERT INTO case_assignments (case_id, lupon_member_name, role) VALUES (?, ?, ?)',
      [id, lupon_member_name, role || 'member']
    );

    await createAuditLog(user.id, 'ASSIGN_MEMBER', `Assigned ${lupon_member_name} to case #${id}`);

    return NextResponse.json({ message: 'Member assigned' }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to assign member' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user || user.role !== 'secretary') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const { assignment_id } = await req.json();

    await query('DELETE FROM case_assignments WHERE id = ? AND case_id = ?', [assignment_id, id]);
    await createAuditLog(user.id, 'UNASSIGN_MEMBER', `Removed assignment #${assignment_id} from case #${id}`);

    return NextResponse.json({ message: 'Member unassigned' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to unassign member' }, { status: 500 });
  }
}
