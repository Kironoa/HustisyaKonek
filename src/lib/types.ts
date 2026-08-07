export type UserRole = 'secretary' | 'complainant' | 'respondent';

export type CaseStatus =
  | 'filed'
  | 'for_mediation'
  | 'ongoing_mediation'
  | 'mediation_failed'
  | 'escalated_to_lupon'
  | 'for_arbitration'
  | 'settled'
  | 'repudiated'
  | 'for_execution'
  | 'escalated_to_court'
  | 'closed';

export type HearingStatus = 'scheduled' | 'completed' | 'cancelled';

export type NoticeType = 'mediation' | 'conciliation';
export type NoticeStatus = 'generated' | 'served';

export type KPFormType = 'kp_form_8' | 'kp_form_9' | 'kp_form_12' | 'kp_form_16' | 'kp_form_20';

export interface User {
  id: number;
  email: string;
  username: string;
  name: string;
  role: UserRole;
  contact: string | null;
  address: string | null;
  created_at: string;
}

export interface Case {
  id: number;
  case_number: string;
  title: string;
  description: string | null;
  complainant_name: string | null;
  complainant_address: string | null;
  respondent_name: string;
  respondent_address: string | null;
  respondent_contact: string | null;
  respondent_password: string | null;
  status: CaseStatus;
  filing_date: string;
  settlement_date: string | null;
  repudiation_date: string | null;
  ctfa_date: string | null;
  remarks: string | null;
  created_at: string;
  updated_at: string;
}

export interface Hearing {
  id: number;
  case_id: number;
  hearing_number: number;
  scheduled_date: string;
  status: HearingStatus;
  notes: string | null;
  created_at: string;
}

export interface Attendance {
  id: number;
  hearing_id: number;
  user_id: number;
  user_name?: string;
  role: string;
  attended: boolean;
}

export interface Notice {
  id: number;
  case_id: number;
  hearing_id: number | null;
  generated_by: number;
  notice_type: NoticeType;
  recipient_name: string;
  recipient_type: 'complainant' | 'respondent';
  scheduled_date: string;
  status: NoticeStatus;
  created_at: string;
}

export interface Summon {
  id: number;
  case_id: number;
  notice_id: number | null;
  generated_by: number;
  respondent_credentials: string | null;
  status: 'generated' | 'delivered';
  created_at: string;
}

export interface KPForm {
  id: number;
  case_id: number;
  form_type: KPFormType;
  generated_by: number;
  form_data: string;
  created_at: string;
}

export interface Notification {
  id: number;
  user_id: number;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface AuditLog {
  id: number;
  user_id: number | null;
  user_name?: string;
  action: string;
  details: string | null;
  created_at: string;
}

export interface CaseAssignment {
  id: number;
  case_id: number;
  lupon_member_id: number;
  member_name?: string;
  role: 'member' | 'pangkat';
  created_at: string;
}

export interface FilingReport {
  id: number;
  case_id: number;
  generated_by: number;
  report_details: string | null;
  report_type: 'filing_action' | 'monthly_transmittal';
  created_at: string;
}

export const STATUS_LABELS: Record<CaseStatus, string> = {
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

export const STATUS_COLORS: Record<CaseStatus, string> = {
  filed: 'bg-yellow-100 text-yellow-800',
  for_mediation: 'bg-blue-100 text-blue-800',
  ongoing_mediation: 'bg-indigo-100 text-indigo-800',
  mediation_failed: 'bg-orange-100 text-orange-800',
  escalated_to_lupon: 'bg-purple-100 text-purple-800',
  for_arbitration: 'bg-teal-100 text-teal-800',
  settled: 'bg-green-100 text-green-800',
  repudiated: 'bg-red-100 text-red-800',
  for_execution: 'bg-rose-100 text-rose-800',
  escalated_to_court: 'bg-pink-100 text-pink-800',
  closed: 'bg-gray-100 text-gray-800',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  secretary: 'Barangay Secretary',
  complainant: 'Complainant',
  respondent: 'Respondent',
};
