import 'server-only'

import { listOrganizationMembers } from '@/features/memberships/queries/list-organization-members'
import { getSessionContext } from '@/lib/auth/get-session-context'
import { createServerSupabase } from '@/lib/supabase/server'

async function context() {
  const { organization } = await getSessionContext()
  return { org: organization.id, db: (await createServerSupabase()) as any }
}

export const todayInSouthAfrica = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg' }).format(new Date())

export async function listDomains(clientId: string) {
  const { org, db } = await context()
  const { data, error } = await db.from('client_domains').select('*').eq('organization_id', org).eq('client_id', clientId).is('archived_at', null).order('domain')
  if (error) throw error
  return (data ?? []) as Array<{ id: string; domain: string; purpose: string; registrar: string | null; status: string; expires_on: string | null; auto_renew: boolean; notes: string | null }>
}

export async function getInfrastructure(clientId: string) {
  const { org, db } = await context()
  const { data, error } = await db.from('client_infrastructure').select('*').eq('organization_id', org).eq('client_id', clientId).maybeSingle()
  if (error) throw error
  return (data ?? null) as Record<string, string | null> | null
}

export async function listCompliance(clientId: string) {
  const { org, db } = await context()
  const [{ data, error }, members] = await Promise.all([
    db.from('compliance_records').select('*').eq('organization_id', org).eq('client_id', clientId).is('archived_at', null).order('name'),
    listOrganizationMembers(),
  ])
  if (error) throw error
  const names = new Map(members.map((member) => [member.userId, member.displayName]))
  return ((data ?? []) as Array<{ id: string; name: string; category: string; status: string; issued_on: string | null; expires_on: string | null; owner_id: string | null; document_id: string | null; notes: string | null }>)
    .map((row) => ({ ...row, ownerName: row.owner_id ? names.get(row.owner_id) ?? null : null }))
}

export async function listIdentifiers(clientId: string) {
  const { org, db } = await context()
  const { data, error } = await db.from('client_identifiers').select('id, kind, label, value').eq('organization_id', org).eq('client_id', clientId).order('kind')
  if (error) throw error
  return (data ?? []) as Array<{ id: string; kind: string; label: string; value: string }>
}

export async function listAgreements(clientId: string) {
  const { org, db } = await context()
  const { data, error } = await db.from('client_agreements').select('*').eq('organization_id', org).eq('client_id', clientId).is('archived_at', null).order('starts_on', { ascending: false, nullsFirst: false })
  if (error) throw error
  return (data ?? []) as Array<{ id: string; name: string; kind: string; contract_value: number | null; currency: string; starts_on: string | null; ends_on: string | null; status: string; document_id: string | null; notes: string | null }>
}

export async function getTerms(clientId: string) {
  const { org, db } = await context()
  const { data, error } = await db.from('client_commercial_terms').select('*').eq('organization_id', org).eq('client_id', clientId).maybeSingle()
  if (error) throw error
  return (data ?? null) as Record<string, string | number | null> | null
}

export async function listClientOpportunities(clientId: string) {
  const { org, db } = await context()
  const { data, error } = await db.from('sales_opportunities').select('id, name, stage, expected_value, currency, expected_close').eq('organization_id', org).eq('client_id', clientId).is('archived_at', null).order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Array<{ id: string; name: string; stage: string; expected_value: number; currency: string; expected_close: string | null }>
}

/** Recorded (not voided) payments on this client's invoices received from `from` (or ever, when null) up to `to`, for the revenue chart. */
export async function listClientPayments(clientId: string, from: string | null, to: string) {
  const { org, db } = await context()
  const { data: invoices, error } = await db.from('invoices').select('id').eq('organization_id', org).eq('client_id', clientId)
  if (error) throw error
  const ids = (invoices ?? []).map((row: any) => row.id)
  if (!ids.length) return []
  let query = db.from('payments').select('amount, received_on').eq('organization_id', org).in('invoice_id', ids).is('voided_at', null).lte('received_on', to)
  if (from) query = query.gte('received_on', from)
  const { data, error: paymentError } = await query
  if (paymentError) throw paymentError
  return (data ?? []).map((row: any) => ({ paid_on: row.received_on as string, amount: Number(row.amount) }))
}
