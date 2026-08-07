import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAuthUser, createAuditLog } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function GET(req: Request) {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const q = searchParams.get('q');

    let sql = `SELECT c.* FROM cases c WHERE 1=1`;
    const params: any[] = [];

    if (user.role === 'complainant') {
      sql += ' AND c.complainant_name = ?';
      params.push(user.name);
    } else if (user.role === 'respondent') {
      sql += ' AND c.respondent_name = ?';
      params.push(user.name);
    }

    if (status) {
      sql += ' AND c.status = ?';
      params.push(status);
    }
    if (q) {
      sql += ' AND (c.case_number LIKE ? OR c.title LIKE ? OR c.respondent_name LIKE ?)';
      const like = `%${q}%`;
      params.push(like, like, like);
    }

    sql += ' ORDER BY c.created_at DESC';

    const cases = await query(sql, params);
    return NextResponse.json({ cases });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch cases' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getAuthUser();
    if (!user || user.role !== 'secretary') {
      return NextResponse.json({ error: 'Forbidden. Only the Barangay Secretary can docket cases.' }, { status: 403 });
    }

    const { title, description, complainant_name, complainant_address, respondent_name, respondent_address, respondent_contact } = await req.json();
    if (!title || !respondent_name) {
      return NextResponse.json({ error: 'Title and respondent name are required' }, { status: 400 });
    }

    const year = new Date().getFullYear();
    const count = await query('SELECT COUNT(*) as cnt FROM cases WHERE YEAR(created_at) = ?', [year]) as any[];
    const caseNumber = `NAP-${year}-${String(count[0].cnt + 1).padStart(4, '0')}`;

    const result = await query(
      `INSERT INTO cases (case_number, title, description, complainant_name, complainant_address, respondent_name, respondent_address, respondent_contact, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'filed')`,
      [caseNumber, title, description || null, complainant_name || null, complainant_address || null, respondent_name, respondent_address || null, respondent_contact || null]
    ) as any;

    if (respondent_contact && respondent_contact.includes('@')) {
      const tempPassword = Math.random().toString(36).slice(2, 10);
      const hashedPassword = await bcrypt.hash(tempPassword, 12);
      const existingResp = await query('SELECT id FROM users WHERE email = ?', [respondent_contact]) as any[];
      if (existingResp.length === 0) {
        await query(
          'INSERT INTO users (email, password, name, role, contact, address) VALUES (?, ?, ?, ?, ?, ?)',
          [respondent_contact, hashedPassword, respondent_name, 'respondent', respondent_contact, respondent_address || null]
        );
      }
      await query('UPDATE cases SET respondent_password = ? WHERE id = ?', [tempPassword, result.insertId]);
    }

    if (complainant_name) {
      const existingComp = await query('SELECT id FROM users WHERE name = ? AND role = ?', [complainant_name, 'complainant']) as any[];
      if (existingComp.length === 0) {
        const compUsername = complainant_name.toLowerCase().replace(/\s+/g, '.');
        const compPassword = Math.random().toString(36).slice(2, 10);
        const hashedCompPassword = await bcrypt.hash(compPassword, 12);
        await query(
          'INSERT INTO users (username, password, name, role, address) VALUES (?, ?, ?, ?, ?)',
          [compUsername, hashedCompPassword, complainant_name, 'complainant', complainant_address || null]
        );
      }
    }

    await createAuditLog(user.id, 'DOCKET_CASE', `Docketed case ${caseNumber}: ${title}`);

    return NextResponse.json({ message: 'Case docketed', caseId: result.insertId, case_number: caseNumber }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to docket case' }, { status: 500 });
  }
}
