// Calculations behind the Domains, Legal & Compliance and Commercial tabs. Pure: no directive, no server code.
// Dates are plain calendar days (yyyy-mm-dd). "Expiring" always means within EXPIRY_WINDOW_DAYS of today.
export const EXPIRY_WINDOW_DAYS = 90

const dayNumber = (iso: string) => Math.floor(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / 86_400_000)

/** Whole days from `today` to `date`: negative once it has passed, null when there is no date. */
export function daysUntil(date: string | null | undefined, today: string): number | null {
  return date ? dayNumber(date) - dayNumber(today) : null
}

export type DomainState = 'Active' | 'Expiring' | 'Expired' | 'Inactive'

export function domainState(row: { status: string; expires_on: string | null }, today: string): DomainState {
  if (row.status === 'Inactive') return 'Inactive'
  const left = daysUntil(row.expires_on, today)
  if (left !== null && left < 0) return 'Expired'
  if (left !== null && left <= EXPIRY_WINDOW_DAYS) return 'Expiring'
  return 'Active'
}

export function domainStats(rows: ReadonlyArray<{ status: string; expires_on: string | null }>, today: string) {
  const stats = { total: rows.length, active: 0, expiring: 0, expired: 0 }
  for (const row of rows) {
    const state = domainState(row, today)
    // Expiring domains are still live, so they count as active too.
    if (state === 'Active' || state === 'Expiring') stats.active++
    if (state === 'Expiring') stats.expiring++
    if (state === 'Expired') stats.expired++
  }
  return stats
}

export type ComplianceState = 'Compliant' | 'Expiring' | 'Non-compliant' | 'Unverified' | 'Not applicable'

/**
 * A record is Compliant only when somebody has verified it and it has not lapsed. Expired records are Non-compliant even if they
 * were once verified. An uploaded but unchecked record is Unverified, never Compliant.
 */
export function complianceState(row: { status: string; expires_on: string | null }, today: string): ComplianceState {
  if (row.status === 'Not applicable') return 'Not applicable'
  if (row.status === 'Non-compliant') return 'Non-compliant'
  const left = daysUntil(row.expires_on, today)
  if (left !== null && left < 0) return 'Non-compliant'
  if (row.status !== 'Verified') return 'Unverified'
  if (left !== null && left <= EXPIRY_WINDOW_DAYS) return 'Expiring'
  return 'Compliant'
}

export function complianceStats(rows: ReadonlyArray<{ status: string; expires_on: string | null }>, today: string) {
  const stats = { total: rows.length, compliant: 0, expiring: 0, nonCompliant: 0, unverified: 0, notApplicable: 0, percent: null as number | null }
  for (const row of rows) {
    const state = complianceState(row, today)
    if (state === 'Compliant') stats.compliant++
    else if (state === 'Expiring') stats.expiring++
    else if (state === 'Non-compliant') stats.nonCompliant++
    else if (state === 'Unverified') stats.unverified++
    else stats.notApplicable++
  }
  // Share of the records that apply to this client which are verified and current; not-applicable records are left out.
  const applicable = stats.total - stats.notApplicable
  stats.percent = applicable > 0 ? Math.round((stats.compliant / applicable) * 100) : null
  return stats
}

/** Agreements in force today, by their dates as well as their status. */
export function agreementIsActive(row: { status: string; starts_on: string | null; ends_on: string | null }, today: string): boolean {
  if (row.status !== 'Active') return false
  if (row.starts_on && daysUntil(row.starts_on, today)! > 0) return false
  return !(row.ends_on && daysUntil(row.ends_on, today)! < 0)
}

export function commercialStats(
  agreements: ReadonlyArray<{ status: string; starts_on: string | null; ends_on: string | null; contract_value: number | null; currency: string }>,
  opportunities: ReadonlyArray<{ stage: string }>,
  today: string,
) {
  const active = agreements.filter((row) => agreementIsActive(row, today))
  // Contract value is a commitment, not revenue: it is summed only across agreements in ZAR, and never reported as revenue.
  const zar = active.filter((row) => row.currency === 'ZAR' && row.contract_value !== null)
  return {
    activeAgreements: active.length,
    contractValueZar: zar.length ? zar.reduce((sum, row) => sum + Number(row.contract_value), 0) : null,
    activeOpportunities: opportunities.filter((row) => row.stage !== 'Won' && row.stage !== 'Lost').length,
  }
}

/** Months of the year to date, for the revenue chart: paid invoices only, by payment date. */
export function revenueByMonth(payments: ReadonlyArray<{ paid_on: string; amount: number }>, year: number) {
  const months = Array.from({ length: 12 }, (_, index) => ({ month: index, total: 0 }))
  for (const payment of payments) {
    if (Number(payment.paid_on.slice(0, 4)) !== year) continue
    months[Number(payment.paid_on.slice(5, 7)) - 1]!.total += Number(payment.amount)
  }
  return months
}
