import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user || user.role !== 'secretary') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const reports = await query(
      `SELECT fr.*, c.case_number, c.title, c.respondent_name, c.status, u.name as generated_by_name
       FROM filing_reports fr
       JOIN cases c ON fr.case_id = c.id
       LEFT JOIN users u ON fr.generated_by = u.id
       ORDER BY fr.created_at DESC`
    );

    return NextResponse.json({ reports });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch reports' }, { status: 500 });
  }
}
