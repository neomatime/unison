'use server'

import { revalidatePath } from 'next/cache'

import { writeContext } from '@/features/crm-workspace/server-context'
import type { ActionState } from '@/features/crm-workspace/types'
import { rightDenied } from '@/features/rights/server'
import { isUuid } from '@/lib/utils'

// Every write here is checked twice: the right is checked in this file, and the database policy checks it again. Records are
// archived, never deleted. No field takes a password or a secret.

const text = (form: FormData, key: string, max = 500): string | null => {
  const value = String(form.get(key) ?? '').trim()
  return value ? value.slice(0, max) : null
}
const date = (form: FormData, key: string): string | null | 'bad' => {
  const value = text(form, key, 10)
  if (!value) return null
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : 'bad'
}
const money = (form: FormData, key: string): number | null | 'bad' => {
  const value = text(form, key, 20)
  if (!value) return null
  const number = Number(value.replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(number) && number >= 0 ? number : 'bad'
}
const oneOf = <T extends string>(value: string | null, allowed: readonly T[]): T | null => (value && (allowed as readonly string[]).includes(value) ? (value as T) : null)
const refresh = () => revalidatePath('/(unison)/operations/clients/[clientId]', 'layout')

const fail = (error: string): ActionState => ({ error })
const saved = (success: string): ActionState => { refresh(); return { success } }
const dbError = (error: { code?: string } | null, duplicate: string): ActionState | null => (error ? fail(error.code === '23505' ? duplicate : error.code === '23503' ? 'That record no longer exists.' : 'It could not be saved.') : null)

export async function saveDomainAction(clientId: string, id: string | null, _previous: ActionState, form: FormData): Promise<ActionState> {
  const denied = await rightDenied('clients', 'edit')
  if (denied) return fail(denied)
  if (!isUuid(clientId) || (id && !isUuid(id))) return fail('That record is invalid.')
  const domain = text(form, 'domain', 253)?.toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')
  if (!domain || !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(domain)) return fail('Enter a domain name, such as example.co.za.')
  const expires = date(form, 'expires_on')
  if (expires === 'bad') return fail('Enter the expiry date as a valid date.')
  const { organization, db } = await writeContext()
  const row = {
    domain, purpose: text(form, 'purpose', 80) ?? 'Primary Website', registrar: text(form, 'registrar', 120), status: oneOf(text(form, 'status'), ['Active', 'Inactive'] as const) ?? 'Active',
    expires_on: expires, auto_renew: form.get('auto_renew') === 'on', notes: text(form, 'notes'),
  }
  const result = id
    ? await db.from('client_domains').update(row).eq('organization_id', organization.id).eq('client_id', clientId).eq('id', id)
    : await db.from('client_domains').insert({ ...row, organization_id: organization.id, client_id: clientId })
  return dbError(result.error, 'That domain is already on this client.') ?? saved(id ? 'Domain saved.' : 'Domain added.')
}

export async function archiveDomainAction(id: string, _p: ActionState, _f: FormData): Promise<ActionState> {
  return archive('client_domains', 'clients', id)
}

export async function saveInfrastructureAction(clientId: string, _previous: ActionState, form: FormData): Promise<ActionState> {
  const denied = await rightDenied('clients', 'edit')
  if (denied) return fail(denied)
  if (!isUuid(clientId)) return fail('That record is invalid.')
  const ssl = date(form, 'ssl_expires_on')
  if (ssl === 'bad') return fail('Enter the certificate expiry as a valid date.')
  const url = text(form, 'dashboard_url', 300)
  if (url && !/^https?:\/\/\S+$/i.test(url)) return fail('The provider dashboard link must start with http:// or https://.')
  const { organization, db } = await writeContext()
  const { error } = await db.from('client_infrastructure').upsert({
    organization_id: organization.id, client_id: clientId, dns_provider: text(form, 'dns_provider', 120), hosting_provider: text(form, 'hosting_provider', 120),
    hosting_region: text(form, 'hosting_region', 80), ssl_status: oneOf(text(form, 'ssl_status'), ['Active', 'Expiring', 'Expired', 'None'] as const), ssl_expires_on: ssl,
    email_provider: text(form, 'email_provider', 120), mx_records: text(form, 'mx_records', 1000), dns_notes: text(form, 'dns_notes', 1000), dashboard_url: url,
  }, { onConflict: 'client_id' })
  return dbError(error, 'Already saved.') ?? saved('Configuration saved.')
}

const CATEGORIES = ['Corporate', 'Licences', 'Compliance', 'Tax', 'Policies', 'Other'] as const
const STATUSES = ['Verified', 'Unverified', 'Non-compliant', 'Not applicable'] as const

export async function saveComplianceAction(clientId: string, id: string | null, _previous: ActionState, form: FormData): Promise<ActionState> {
  const denied = await rightDenied('clients', 'edit')
  if (denied) return fail(denied)
  if (!isUuid(clientId) || (id && !isUuid(id))) return fail('That record is invalid.')
  const name = text(form, 'name', 200)
  if (!name) return fail('Give the record a name.')
  const issued = date(form, 'issued_on')
  const expires = date(form, 'expires_on')
  if (issued === 'bad' || expires === 'bad') return fail('Enter the dates as valid dates.')
  if (issued && expires && expires < issued) return fail('The expiry date cannot be before the issue date.')
  const documentId = text(form, 'document_id', 40)
  if (documentId && !isUuid(documentId)) return fail('Choose a file from this client’s assets.')
  const { organization, db } = await writeContext()
  if (documentId) {
    // The file must be one of this client's own assets, so a record can never point at another client's document.
    const { data } = await db.from('documents').select('id').eq('organization_id', organization.id).eq('id', documentId).eq('linked_record_type', 'clients').eq('linked_record_id', clientId).is('archived_at', null).maybeSingle()
    if (!data) return fail('Choose a file from this client’s assets.')
  }
  const row = { name, category: oneOf(text(form, 'category'), CATEGORIES) ?? 'Other', status: oneOf(text(form, 'status'), STATUSES) ?? 'Unverified', issued_on: issued, expires_on: expires, document_id: documentId, notes: text(form, 'notes') }
  const result = id
    ? await db.from('compliance_records').update(row).eq('organization_id', organization.id).eq('client_id', clientId).eq('id', id)
    : await db.from('compliance_records').insert({ ...row, organization_id: organization.id, client_id: clientId })
  return dbError(result.error, 'That record already exists.') ?? saved(id ? 'Record saved.' : 'Record added.')
}

export async function archiveComplianceAction(id: string, _p: ActionState, _f: FormData): Promise<ActionState> {
  return archive('compliance_records', 'clients', id)
}

export async function saveIdentifierAction(clientId: string, _previous: ActionState, form: FormData): Promise<ActionState> {
  const denied = await rightDenied('clients', 'edit')
  if (denied) return fail(denied)
  if (!isUuid(clientId)) return fail('That record is invalid.')
  const kind = oneOf(text(form, 'kind'), ['CIPC registration', 'Tax reference', 'VAT registration', 'Other'] as const)
  const value = text(form, 'value', 80)
  if (!kind || !value) return fail('Choose the type and enter the number.')
  const { organization, db } = await writeContext()
  const { error } = await db.from('client_identifiers').upsert({ organization_id: organization.id, client_id: clientId, kind, label: kind === 'Other' ? (text(form, 'label', 60) ?? '') : '', value }, { onConflict: 'client_id,kind,label' })
  return dbError(error, 'Already saved.') ?? saved('Identifier saved.')
}

const AGREEMENT_KINDS = ['Growth partnership', 'Retainer', 'Implementation', 'Consulting', 'Service', 'Other'] as const

export async function saveAgreementAction(clientId: string, id: string | null, _previous: ActionState, form: FormData): Promise<ActionState> {
  const denied = await rightDenied('invoices', 'edit')
  if (denied) return fail(denied)
  if (!isUuid(clientId) || (id && !isUuid(id))) return fail('That record is invalid.')
  const name = text(form, 'name', 200)
  if (!name) return fail('Give the agreement a name.')
  const starts = date(form, 'starts_on')
  const ends = date(form, 'ends_on')
  const value = money(form, 'contract_value')
  if (starts === 'bad' || ends === 'bad') return fail('Enter the dates as valid dates.')
  if (value === 'bad') return fail('Enter the contract value as a number.')
  if (starts && ends && ends < starts) return fail('The end date cannot be before the start date.')
  const documentId = text(form, 'document_id', 40)
  const { organization, db } = await writeContext()
  if (documentId) {
    if (!isUuid(documentId)) return fail('Choose a file from this client’s assets.')
    const { data } = await db.from('documents').select('id').eq('organization_id', organization.id).eq('id', documentId).eq('linked_record_type', 'clients').eq('linked_record_id', clientId).is('archived_at', null).maybeSingle()
    if (!data) return fail('Choose a file from this client’s assets.')
  }
  const row = { name, kind: oneOf(text(form, 'kind'), AGREEMENT_KINDS) ?? 'Service', contract_value: value, starts_on: starts, ends_on: ends, status: oneOf(text(form, 'status'), ['Draft', 'Active', 'Expired', 'Terminated'] as const) ?? 'Draft', document_id: documentId, notes: text(form, 'notes') }
  const result = id
    ? await db.from('client_agreements').update(row).eq('organization_id', organization.id).eq('client_id', clientId).eq('id', id)
    : await db.from('client_agreements').insert({ ...row, organization_id: organization.id, client_id: clientId })
  return dbError(result.error, 'That agreement already exists.') ?? saved(id ? 'Agreement saved.' : 'Agreement added.')
}

export async function archiveAgreementAction(id: string, _p: ActionState, _f: FormData): Promise<ActionState> {
  return archive('client_agreements', 'invoices', id)
}

export async function saveTermsAction(clientId: string, _previous: ActionState, form: FormData): Promise<ActionState> {
  const denied = await rightDenied('invoices', 'edit')
  if (denied) return fail(denied)
  if (!isUuid(clientId)) return fail('That record is invalid.')
  const retainer = money(form, 'monthly_retainer')
  const fee = money(form, 'implementation_fee')
  if (retainer === 'bad' || fee === 'bad') return fail('Enter the amounts as numbers.')
  const { organization, db } = await writeContext()
  const { error } = await db.from('client_commercial_terms').upsert({
    organization_id: organization.id, client_id: clientId, engagement_model: text(form, 'engagement_model', 120), monthly_retainer: retainer, implementation_fee: fee,
    billing_cycle: text(form, 'billing_cycle', 120), vat_treatment: text(form, 'vat_treatment', 120), payment_terms: text(form, 'payment_terms', 120),
  }, { onConflict: 'client_id' })
  return dbError(error, 'Already saved.') ?? saved('Terms saved.')
}

async function archive(table: string, module: 'clients' | 'invoices', id: string): Promise<ActionState> {
  const denied = await rightDenied(module, 'edit')
  if (denied) return fail(denied)
  if (!isUuid(id)) return fail('That record is invalid.')
  const { organization, db } = await writeContext()
  const { error } = await db.from(table).update({ archived_at: new Date().toISOString() }).eq('organization_id', organization.id).eq('id', id)
  return error ? fail('It could not be archived.') : saved('Archived.')
}
