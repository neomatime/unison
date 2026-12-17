// Database rows to the shapes the screens use, and back. Pure, so it is tested without a database.
import { expiryDate, type Agreement, type AgreementStatus, type Client, type ContractedService, type EngagementId } from './model.ts'

export type AgreementRow = {
  reference: string
  client_id: string
  engagement: string
  status: string
  monthly_retainer: number | string | null
  monthly_credits: number | null
  implementation_fee: number | string
  discount: number | string
  credit_rate: number | string
  start_date: string
  months: number
  end_date: string
  manager: string
  commercial_owner: string
  billing_cycle: string
  payment_terms: string
  renewal_method: string
  notice_days: number
  template: string
  rule_version: string
  services: unknown
  pricing_exception: string | null
  signed_on: string | null
}

export type ClientRow = { id: string; name: string; industry: string | null; status: string; owner_id: string | null }

const num = (value: number | string | null): number | null => (value === null ? null : Number(value))

export function agreementFromRow(row: AgreementRow): Agreement {
  return {
    id: row.reference,
    clientId: row.client_id,
    engagementId: row.engagement as EngagementId,
    status: row.status as AgreementStatus,
    risk: null,
    monthlyRetainer: num(row.monthly_retainer),
    monthlyCredits: row.monthly_credits,
    implementationFee: Number(row.implementation_fee),
    discount: Number(row.discount),
    creditRate: Number(row.credit_rate),
    startDate: row.start_date,
    months: row.months,
    endDate: row.end_date || expiryDate(row.start_date, row.months),
    manager: row.manager,
    commercialOwner: row.commercial_owner,
    billingCycle: row.billing_cycle,
    paymentTerms: row.payment_terms,
    renewalMethod: row.renewal_method,
    noticeDays: row.notice_days,
    template: row.template,
    ruleVersion: row.rule_version,
    services: Array.isArray(row.services) ? (row.services as ContractedService[]) : [],
    signedOn: row.signed_on,
    pricingException: row.pricing_exception,
  }
}

/** A real client as the Agreements screens show it. The reference is derived from the id; clients have no separate number yet. */
export function clientFromRow(row: ClientRow, ownerName: string | null): Client {
  return {
    id: row.id,
    reference: `CL-${row.id.slice(0, 8).toUpperCase()}`,
    name: row.name,
    industry: row.industry?.trim() || 'Not recorded',
    manager: ownerName ?? 'Unassigned',
    status: row.status,
  }
}

/** The row to insert for a new agreement. No reference or status: the database numbers it and starts it as Pending Internal Approval. */
export function rowFromAgreement(agreement: Agreement, organizationId: string) {
  return {
    organization_id: organizationId,
    client_id: agreement.clientId,
    engagement: agreement.engagementId,
    status: agreement.status,
    monthly_retainer: agreement.monthlyRetainer,
    monthly_credits: agreement.monthlyCredits,
    implementation_fee: agreement.implementationFee,
    discount: agreement.discount,
    credit_rate: agreement.creditRate,
    start_date: agreement.startDate,
    months: agreement.months,
    end_date: agreement.endDate,
    manager: agreement.manager,
    commercial_owner: agreement.commercialOwner,
    billing_cycle: agreement.billingCycle,
    payment_terms: agreement.paymentTerms,
    renewal_method: agreement.renewalMethod,
    notice_days: agreement.noticeDays,
    template: agreement.template,
    rule_version: agreement.ruleVersion,
    services: agreement.services,
    pricing_exception: agreement.pricingException,
  }
}
