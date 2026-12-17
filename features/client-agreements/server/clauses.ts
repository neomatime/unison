'use server'

import { revalidatePath } from 'next/cache'

import { writeContext } from '@/features/crm-workspace/server-context'
import { myRight, rightDenied } from '@/features/rights/server'
import type { AgreementStatus } from '../model'
import { agreementFromRow, type AgreementRow } from '../rows'
import { agreementPlaceholderValues, clausesFromLibrary, sendBlockers, type LibraryTemplate } from '../clauses'
import { currentAgreementDocument } from './agreement-document'
import { loadPricing } from './pricing'

// The clauses written on one agreement, and the two shortcuts that move it along: approve and send, and record signed.
// The database enforces the rights, that only a Draft's clauses change, and that nothing is sent without a frozen document.
const REFERENCE = /^HIM-AGR-\d{4,}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const refresh = () => revalidatePath('/commercial/agreements', 'layout')
const plain = (message: string | undefined) => (message && message.length < 220 ? message : 'That could not be saved. Try again.')
const COLUMNS = 'id, status, reference, client_id, engagement, monthly_retainer, monthly_credits, implementation_fee, discount, credit_rate, start_date, months, end_date, manager, commercial_owner, billing_cycle, payment_terms, renewal_method, notice_days, template, rule_version, services, pricing_exception, signed_on'

export type ClauseView = { id: string; body: string; edited: boolean; fromLibrary: boolean }
export type ClausesState = {
  status: AgreementStatus
  clauses: ClauseView[]
  canEdit: boolean
  canApprove: boolean
  frozenVersion: number | null
}

async function findAgreement(reference: string) {
  if (typeof reference !== 'string' || !REFERENCE.test(reference)) return null
  const { organization, db } = await writeContext()
  const { data } = await db.from('agreements').select(COLUMNS).eq('organization_id', organization.id).eq('reference', reference).is('archived_at', null).maybeSingle()
  return data ? { organization, db, row: data as AgreementRow & { id: string } } : null
}

/** Null when the agreement is not saved (the sample agreements), so the page shows no clauses for them. */
export async function loadClausesAction(reference: string): Promise<ClausesState | null> {
  const found = await findAgreement(reference)
  if (!found) return null
  const { organization, db, row } = found
  const [clauses, versions, canEditRight, canApprove] = await Promise.all([
    db.from('agreement_clauses').select('id, body, edited, source_version_id').eq('organization_id', organization.id).eq('agreement_id', row.id).order('position'),
    db.from('agreement_document_versions').select('version').eq('organization_id', organization.id).eq('agreement_id', row.id).order('version', { ascending: false }).limit(1),
    myRight('agreements', 'edit'),
    myRight('agreements', 'approve'),
  ])
  return {
    status: row.status as AgreementStatus,
    canEdit: canEditRight && row.status === 'Draft',
    canApprove,
    frozenVersion: versions.data?.[0]?.version ?? null,
    clauses: (clauses.data ?? []).map((item: Record<string, any>) => ({ id: item.id, body: item.body, edited: item.edited, fromLibrary: item.source_version_id !== null })),
  }
}

async function nextPosition(db: any, organizationId: string, agreementId: string) {
  const { data } = await db.from('agreement_clauses').select('position').eq('organization_id', organizationId).eq('agreement_id', agreementId).order('position', { ascending: false }).limit(1)
  return (data?.[0]?.position ?? 0) + 1
}

const cleanBody = (raw: unknown) => (typeof raw === 'string' ? raw.replace(/\r\n?/g, '\n').trim() : '')

export async function addClauseAction(reference: string, body: string): Promise<{ error?: string }> {
  const text = cleanBody(body)
  if (text.length < 3 || text.length > 4000) return { error: 'A clause needs between 3 and 4000 characters.' }
  const denied = await rightDenied('agreements', 'edit')
  if (denied) return { error: denied }
  const found = await findAgreement(reference)
  if (!found) return { error: 'That agreement no longer exists.' }
  const { organization, db, row } = found
  const { error } = await db.from('agreement_clauses').insert({ organization_id: organization.id, agreement_id: row.id, position: await nextPosition(db, organization.id, row.id), body: text })
  if (error) return { error: plain(error.message) }
  refresh()
  return {}
}

export async function updateClauseAction(id: string, body: string): Promise<{ error?: string }> {
  const text = cleanBody(body)
  if (typeof id !== 'string' || !UUID.test(id)) return { error: 'That clause is invalid.' }
  if (text.length < 3 || text.length > 4000) return { error: 'A clause needs between 3 and 4000 characters.' }
  const denied = await rightDenied('agreements', 'edit')
  if (denied) return { error: denied }
  const { organization, db } = await writeContext()
  const { data, error } = await db.from('agreement_clauses').update({ body: text }).eq('organization_id', organization.id).eq('id', id).select('id')
  if (error) return { error: plain(error.message) }
  if (!data?.length) return { error: 'That clause no longer exists.' }
  refresh()
  return {}
}

export async function removeClauseAction(id: string): Promise<{ error?: string }> {
  if (typeof id !== 'string' || !UUID.test(id)) return { error: 'That clause is invalid.' }
  const denied = await rightDenied('agreements', 'edit')
  if (denied) return { error: denied }
  const { organization, db } = await writeContext()
  const { data, error } = await db.from('agreement_clauses').delete().eq('organization_id', organization.id).eq('id', id).select('id')
  if (error) return { error: plain(error.message) }
  if (!data?.length) return { error: 'That clause no longer exists.' }
  refresh()
  return {}
}

export async function moveClauseAction(reference: string, id: string, direction: 'up' | 'down'): Promise<{ error?: string }> {
  if (typeof id !== 'string' || !UUID.test(id) || (direction !== 'up' && direction !== 'down')) return { error: 'That clause is invalid.' }
  const denied = await rightDenied('agreements', 'edit')
  if (denied) return { error: denied }
  const found = await findAgreement(reference)
  if (!found) return { error: 'That agreement no longer exists.' }
  const { organization, db, row } = found
  const { data } = await db.from('agreement_clauses').select('id, position').eq('organization_id', organization.id).eq('agreement_id', row.id).order('position').order('created_at')
  const list = (data ?? []) as Array<{ id: string; position: number }>
  const at = list.findIndex((item) => item.id === id)
  const to = direction === 'up' ? at - 1 : at + 1
  if (at < 0 || to < 0 || to >= list.length) return {}
  ;[list[at], list[to]] = [list[to], list[at]]
  for (const [index, item] of list.entries()) {
    const { error } = await db.from('agreement_clauses').update({ position: index + 1 }).eq('organization_id', organization.id).eq('id', item.id)
    if (error) return { error: plain(error.message) }
  }
  refresh()
  return {}
}

/** Adds the approved library wording for this agreement's engagement, once. Reports what it added and what it could not fill in. */
export async function addFromLibraryAction(reference: string): Promise<{ error?: string; added?: number; skipped?: number }> {
  const denied = await rightDenied('agreements', 'edit')
  if (denied) return { error: denied }
  const found = await findAgreement(reference)
  if (!found) return { error: 'That agreement no longer exists.' }
  const { organization, db, row } = found
  const agreement = agreementFromRow(row)
  const [templates, existing, client, pricing] = await Promise.all([
    db.from('terms_templates').select('id, target_kind, target_key').eq('organization_id', organization.id).eq('applies_to', 'agreement'),
    db.from('agreement_clauses').select('body').eq('organization_id', organization.id).eq('agreement_id', row.id),
    db.from('clients').select('name').eq('organization_id', organization.id).eq('id', row.client_id).maybeSingle(),
    loadPricing(),
  ])
  const ids = (templates.data ?? []).map((item: { id: string }) => item.id)
  const versions = ids.length
    ? await db.from('terms_template_versions').select('id, template_id, version, status, effective_from, body').eq('organization_id', organization.id).in('template_id', ids).eq('status', 'approved')
    : { data: [] }
  const library: LibraryTemplate[] = (templates.data ?? []).map((item: Record<string, any>) => ({
    id: item.id, targetKind: item.target_kind, targetKey: item.target_key,
    versions: (versions.data ?? []).filter((version: Record<string, any>) => version.template_id === item.id).map((version: Record<string, any>) => ({ id: version.id, version: version.version, status: version.status, effectiveFrom: version.effective_from, body: version.body })),
  }))
  const planName = pricing.pricing?.engagements.find((item) => item.id === agreement.engagementId)?.name ?? ''
  const offered = clausesFromLibrary({
    templates: library,
    engagementId: agreement.engagementId,
    values: agreementPlaceholderValues({ agreement, clientName: client.data?.name ?? '', planName }),
    existing: (existing.data ?? []).map((item: { body: string }) => item.body),
  })
  if (offered.clauses.length === 0) {
    return { added: 0, skipped: offered.skipped, error: offered.skipped ? undefined : 'The library has no approved agreement wording for this partnership yet. Add it in Settings, Terms, or type the clauses here.' }
  }
  const start = await nextPosition(db, organization.id, row.id)
  const { error } = await db.from('agreement_clauses').insert(offered.clauses.map((clause, index) => ({
    organization_id: organization.id, agreement_id: row.id, position: start + index, body: clause.body,
    source_template_id: clause.templateId, source_version_id: clause.versionId, source_version: clause.version,
  })))
  if (error) return { error: plain(error.message) }
  refresh()
  return { added: offered.clauses.length, skipped: offered.skipped }
}

export type ShortcutResult = { error: string; status?: undefined } | { status: AgreementStatus; error?: undefined }

async function moveTo(db: any, organizationId: string, id: string, from: AgreementStatus, to: AgreementStatus): Promise<string | null> {
  const { data, error } = await db.from('agreements').update({ status: to }).eq('organization_id', organizationId).eq('id', id).eq('status', from).select('status')
  if (error) return plain(error.message)
  return data?.length ? null : 'The status changed while you were working. Reload and try again.'
}

/**
 * Draft to Pending Client Signature in one go: submit, record the internal approval, freeze the agreement document, mark it sent.
 * Needs the Approve right. It stops at the first refusal and says where it stopped, so nothing is skipped.
 */
export async function approveAndSendAction(reference: string): Promise<ShortcutResult> {
  const denied = (await rightDenied('agreements', 'edit')) ?? (await rightDenied('agreements', 'approve'))
  if (denied) return { error: denied }
  const found = await findAgreement(reference)
  if (!found) return { error: 'That agreement no longer exists.' }
  const { organization, db, row } = found
  let status = row.status as AgreementStatus
  if (!['Draft', 'Pending Internal Approval', 'Approved'].includes(status)) return { error: `This step is not available while the agreement is ${status}.` }

  const clauses = await db.from('agreement_clauses').select('body').eq('organization_id', organization.id).eq('agreement_id', row.id).order('position')
  const bodies = (clauses.data ?? []).map((item: { body: string }) => item.body)
  const blockers = sendBlockers({ clauseCount: bodies.length })
  if (blockers.length) return { error: blockers[0] }

  const steps: Array<[AgreementStatus, AgreementStatus]> = [['Draft', 'Pending Internal Approval'], ['Pending Internal Approval', 'Approved']]
  for (const [from, to] of steps) {
    if (status !== from) continue
    const failed = await moveTo(db, organization.id, row.id, from, to)
    if (failed) { refresh(); return { error: `Stopped at ${from} to ${to}. ${failed}` } }
    status = to
  }

  const content = await currentAgreementDocument({ db, organization, row })
  const frozen = await db.from('agreement_document_versions').insert({ organization_id: organization.id, agreement_id: row.id, version: 1, content })
  if (frozen.error) { refresh(); return { error: `The agreement is approved but the document was not produced. ${plain(frozen.error.message)}` } }
  const sent = await moveTo(db, organization.id, row.id, 'Approved', 'Pending Client Signature')
  refresh()
  if (sent) return { error: `The agreement is approved and its document produced, but it was not marked as sent. ${sent}` }
  return { status: 'Pending Client Signature' }
}

/** Pending Client Signature to Active in one go: mark it signed, then activate it. */
export async function recordSignedAction(reference: string): Promise<ShortcutResult> {
  const denied = await rightDenied('agreements', 'edit')
  if (denied) return { error: denied }
  const found = await findAgreement(reference)
  if (!found) return { error: 'That agreement no longer exists.' }
  const { organization, db, row } = found
  let status = row.status as AgreementStatus
  if (status !== 'Pending Client Signature' && status !== 'Signed') return { error: `This step is not available while the agreement is ${status}.` }
  if (status === 'Pending Client Signature') {
    const failed = await moveTo(db, organization.id, row.id, 'Pending Client Signature', 'Signed')
    if (failed) { refresh(); return { error: failed } }
    status = 'Signed'
  }
  const activated = await moveTo(db, organization.id, row.id, 'Signed', 'Active')
  refresh()
  if (activated) return { error: `The agreement is marked signed but not yet active. ${activated}` }
  return { status: 'Active' }
}
