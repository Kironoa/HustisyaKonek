import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    let totalCases, activeCases, forMediation, ongoingMediation, mediationFailed,
      escalatedToLupon, forArbitration, settledCases, repudiated,
      forExecution, escalatedToCourt, closedCases, pendingHearings;

    const baseWhere = user.role === 'complainant'
      ? 'WHERE complainant_name = ?'
      : user.role === 'respondent'
      ? 'WHERE respondent_name = ?'
      : '';
    const baseParams = (user.role === 'complainant' || user.role === 'respondent') ? [user.name] : [];

    totalCases = await query(`SELECT COUNT(*) as count FROM cases ${baseWhere}`, baseParams) as any[];
    activeCases = await query(
      `SELECT COUNT(*) as count FROM cases ${baseWhere ? baseWhere + ' AND' : 'WHERE'} status IN ('filed','for_mediation','ongoing_mediation')`,
      baseParams
    ) as any[];
    forMediation = await query(
      `SELECT COUNT(*) as count FROM cases ${baseWhere ? baseWhere + ' AND' : 'WHERE'} status = 'for_mediation'`, baseParams
    ) as any[];
    ongoingMediation = await query(
      `SELECT COUNT(*) as count FROM cases ${baseWhere ? baseWhere + ' AND' : 'WHERE'} status = 'ongoing_mediation'`, baseParams
    ) as any[];
    mediationFailed = await query(
      `SELECT COUNT(*) as count FROM cases ${baseWhere ? baseWhere + ' AND' : 'WHERE'} status = 'mediation_failed'`, baseParams
    ) as any[];
    escalatedToLupon = await query(
      `SELECT COUNT(*) as count FROM cases ${baseWhere ? baseWhere + ' AND' : 'WHERE'} status = 'escalated_to_lupon'`, baseParams
    ) as any[];
    forArbitration = await query(
      `SELECT COUNT(*) as count FROM cases ${baseWhere ? baseWhere + ' AND' : 'WHERE'} status = 'for_arbitration'`, baseParams
    ) as any[];
    settledCases = await query(
      `SELECT COUNT(*) as count FROM cases ${baseWhere ? baseWhere + ' AND' : 'WHERE'} status = 'settled'`, baseParams
    ) as any[];
    repudiated = await query(
      `SELECT COUNT(*) as count FROM cases ${baseWhere ? baseWhere + ' AND' : 'WHERE'} status = 'repudiated'`, baseParams
    ) as any[];
    forExecution = await query(
      `SELECT COUNT(*) as count FROM cases ${baseWhere ? baseWhere + ' AND' : 'WHERE'} status = 'for_execution'`, baseParams
    ) as any[];
    escalatedToCourt = await query(
      `SELECT COUNT(*) as count FROM cases ${baseWhere ? baseWhere + ' AND' : 'WHERE'} status = 'escalated_to_court'`, baseParams
    ) as any[];
    closedCases = await query(
      `SELECT COUNT(*) as count FROM cases ${baseWhere ? baseWhere + ' AND' : 'WHERE'} status = 'closed'`, baseParams
    ) as any[];
    const hearingWhere = user.role === 'complainant'
      ? 'WHERE h.status = \'scheduled\' AND c.complainant_name = ?'
      : user.role === 'respondent'
      ? 'WHERE h.status = \'scheduled\' AND c.respondent_name = ?'
      : 'WHERE h.status = \'scheduled\'';
    const hearingParams = (user.role === 'complainant' || user.role === 'respondent') ? [user.name] : [];
    pendingHearings = await query(
      `SELECT COUNT(*) as count FROM hearings h JOIN cases c ON h.case_id = c.id ${hearingWhere}`, hearingParams
    ) as any[];

    const settlementRate = totalCases[0].count > 0
      ? Math.round((settledCases[0].count / totalCases[0].count) * 100)
      : 0;

    return NextResponse.json({
      totalCases: totalCases[0].count,
      activeCases: activeCases[0].count,
      forMediation: forMediation[0].count,
      ongoingMediation: ongoingMediation[0].count,
      mediationFailed: mediationFailed[0].count,
      escalatedToLupon: escalatedToLupon[0].count,
      forArbitration: forArbitration[0].count,
      settledCases: settledCases[0].count,
      repudiated: repudiated[0].count,
      forExecution: forExecution[0].count,
      escalatedToCourt: escalatedToCourt[0].count,
      closedCases: closedCases[0].count,
      pendingHearings: pendingHearings[0].count,
      settlementRate,
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
