import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

async function seed() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'hustisyakonek',
  });

  const hash = await bcrypt.hash('password123', 12);

  await conn.query(`DELETE FROM sms_log`);
  await conn.query(`DELETE FROM kp_forms`);
  await conn.query(`DELETE FROM audit_logs`);
  await conn.query(`DELETE FROM notifications`);
  await conn.query(`DELETE FROM attendance`);
  await conn.query(`DELETE FROM summons`);
  await conn.query(`DELETE FROM notices`);
  await conn.query(`DELETE FROM filing_reports`);
  await conn.query(`DELETE FROM case_assignments`);
  await conn.query(`DELETE FROM hearings`);
  await conn.query(`DELETE FROM cases`);
  await conn.query(`DELETE FROM users`);

  await conn.query(
    `INSERT INTO users (email, username, password, name, role, contact, address) VALUES
     (?, 'secretary', ?, 'Maria Santos', 'secretary', '09171234567', 'Barangay Hall, Napolan, Pagadian City'),
     (?, 'complainant', ?, 'Juan dela Cruz', 'complainant', '09171234572', 'Purok 5, Napolan, Pagadian City'),
     (?, 'respondent', ?, 'Maria Clara', 'respondent', '09171234573', 'Purok 6, Napolan, Pagadian City')`,
    ['secretary@hustisyakonek.com', hash, 'complainant@hustisyakonek.com', hash, 'respondent@hustisyakonek.com', hash]
  );

  console.log('Seed data inserted successfully!');
  console.log('Accounts: secretary / complainant / respondent (password: password123)');
  await conn.end();
}

seed().catch(console.error);
