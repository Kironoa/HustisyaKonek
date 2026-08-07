import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { hashPassword, getAuthUser, createAuditLog } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const user = await getAuthUser();
    if (!user || user.role !== 'secretary') {
      return NextResponse.json({ error: 'Forbidden. Only the Barangay Secretary can create accounts.' }, { status: 403 });
    }

    const { email, username, password, name, contact, address, role } = await req.json();

    if (!username || !password || !name || !role) {
      return NextResponse.json({ error: 'Username, password, name, and role are required' }, { status: 400 });
    }

    const validRoles = ['secretary', 'complainant', 'respondent'];
    if (!validRoles.includes(role)) {
      return NextResponse.json({ error: 'Invalid role. Must be secretary, complainant, or respondent.' }, { status: 400 });
    }

    if (email) {
      const existingEmail = await query('SELECT id FROM users WHERE email = ?', [email]) as any[];
      if (existingEmail.length > 0) {
        return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
      }
    }

    const existingUsername = await query('SELECT id FROM users WHERE username = ?', [username]) as any[];
    if (existingUsername.length > 0) {
      return NextResponse.json({ error: 'Username already taken' }, { status: 409 });
    }

    const hashedPassword = await hashPassword(password);
    await query(
      'INSERT INTO users (email, username, password, name, role, contact, address) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [email || null, username, hashedPassword, name, role, contact || null, address || null]
    );

    await createAuditLog(user.id, 'CREATE_USER', `Created ${role} account for ${name} (${username})`);

    return NextResponse.json({ message: 'Account created successfully' }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create account' }, { status: 500 });
  }
}
