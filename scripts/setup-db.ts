import mysql from 'mysql2/promise';

async function setup() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    multipleStatements: true,
  });

  await conn.query(`CREATE DATABASE IF NOT EXISTS hustisyakonek`);
  await conn.query(`USE hustisyakonek`);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(255) UNIQUE,
      username VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      name VARCHAR(255) NOT NULL,
      role ENUM('secretary','complainant','respondent') NOT NULL,
      contact VARCHAR(50),
      address TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS cases (
      id INT AUTO_INCREMENT PRIMARY KEY,
      case_number VARCHAR(50) UNIQUE NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      complainant_name VARCHAR(255),
      complainant_address TEXT,
      respondent_name VARCHAR(255) NOT NULL,
      respondent_address TEXT,
      respondent_contact VARCHAR(50),
      respondent_password VARCHAR(255),
      status ENUM('filed','for_mediation','ongoing_mediation','mediation_failed','escalated_to_lupon','for_arbitration','settled','repudiated','for_execution','escalated_to_court','closed') DEFAULT 'filed',
      filing_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      settlement_date TIMESTAMP NULL,
      repudiation_date TIMESTAMP NULL,
      ctfa_date TIMESTAMP NULL,
      remarks TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS case_assignments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      case_id INT NOT NULL,
      lupon_member_name VARCHAR(255) NOT NULL,
      role ENUM('member','pangkat') DEFAULT 'member',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS hearings (
      id INT AUTO_INCREMENT PRIMARY KEY,
      case_id INT NOT NULL,
      hearing_number INT NOT NULL,
      scheduled_date DATETIME NOT NULL,
      status ENUM('scheduled','completed','cancelled') DEFAULT 'scheduled',
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS attendance (
      id INT AUTO_INCREMENT PRIMARY KEY,
      hearing_id INT NOT NULL,
      person_name VARCHAR(255) NOT NULL,
      role VARCHAR(50) NOT NULL,
      attended BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (hearing_id) REFERENCES hearings(id) ON DELETE CASCADE
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS notices (
      id INT AUTO_INCREMENT PRIMARY KEY,
      case_id INT NOT NULL,
      hearing_id INT,
      generated_by INT NOT NULL,
      notice_type ENUM('mediation','conciliation') NOT NULL DEFAULT 'mediation',
      recipient_name VARCHAR(255) NOT NULL,
      recipient_type ENUM('complainant','respondent') NOT NULL,
      scheduled_date DATETIME NOT NULL,
      status ENUM('generated','served') DEFAULT 'generated',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
      FOREIGN KEY (hearing_id) REFERENCES hearings(id) ON DELETE SET NULL,
      FOREIGN KEY (generated_by) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS summons (
      id INT AUTO_INCREMENT PRIMARY KEY,
      case_id INT NOT NULL,
      notice_id INT,
      generated_by INT NOT NULL,
      respondent_credentials VARCHAR(255),
      status ENUM('generated','delivered') DEFAULT 'generated',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
      FOREIGN KEY (notice_id) REFERENCES notices(id) ON DELETE SET NULL,
      FOREIGN KEY (generated_by) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS kp_forms (
      id INT AUTO_INCREMENT PRIMARY KEY,
      case_id INT NOT NULL,
      form_type ENUM('kp_form_8','kp_form_9','kp_form_12','kp_form_16','kp_form_20') NOT NULL,
      generated_by INT NOT NULL,
      form_data JSON NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
      FOREIGN KEY (generated_by) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      title VARCHAR(255) NOT NULL,
      message TEXT NOT NULL,
      is_read BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT,
      action VARCHAR(255) NOT NULL,
      details TEXT,
      ip_address VARCHAR(50),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS filing_reports (
      id INT AUTO_INCREMENT PRIMARY KEY,
      case_id INT NOT NULL,
      generated_by INT NOT NULL,
      report_details TEXT,
      report_type ENUM('filing_action','monthly_transmittal') DEFAULT 'filing_action',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
      FOREIGN KEY (generated_by) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS sms_log (
      id INT AUTO_INCREMENT PRIMARY KEY,
      case_id INT NOT NULL,
      recipient_contact VARCHAR(50) NOT NULL,
      recipient_name VARCHAR(255) NOT NULL,
      message TEXT NOT NULL,
      status ENUM('sent','failed') DEFAULT 'sent',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
    )
  `);

  console.log('Database tables created successfully!');
  await conn.end();
}

setup().catch(console.error);
