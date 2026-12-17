'use server'

import { revalidatePath } from 'next/cache'

import { listOrganizationMembers } from '@/features/memberships/queries/list-organization-members'
import { writeContext } from '@/features/crm-workspace/server-context'
import { rightDenied } from '@/features/rights/server'
import { isUuid } from '@/lib/utils'
import { durationOptions, noticeOptions, ownerOptions, paymentTermOptions, renewalMethodOptions, templatesFor } from '../data'
import { buildAgreement, lifecycleActions, stepErrors, type Draft, type AgreementStatus } from '../model'
import { clientFromRow, rowFromAgreement, type ClientRow } from '../rows'
import { loadPricing } from './pricing'

// Rights are checked here and again by the database. Prices come from LOGIC ONE, read again here on the server, so the money is
// recomputed from the choices; nothing the browser says about amounts is trusted.
const refresh = () => revalidatePath('/commercial/agreements', 'layout')
const DATE = /^\d{4}-\d{2}-\d{2}$/

export type SaveResult = { error: string; reference?: undefined } | { reference: string; error?: undefined }

export async function createAgreementAction(input: Draft): Promise<SaveResult> {
  const denied = await rightDenied('agreements', 'create')
  if (denied) return { error: denied }

  const { pricing, error: pricingError } = await loadPricing()
  if (!pricing) return { error: pricingError }
  const { engagements, catalogue } = pricing
  const engagement = engagements.find((item) => item.id === input?.engagementId)
  const serviceIds = Array.isArray(input?.serviceIds) ? [...new Set(input.serviceIds.filter((id): id is string => typeof id === 'string'))] : []
  const valid = input && typeof input === 'object' && isUuid(input.clientId) && engagement
    && serviceIds.length > 0 && serviceIds.every((id) => catalogue.some((service) => service.id === id))
    && typeof input.startDate === 'string' && DATE.test(input.startDate)
    && durationOptions.includes(input.months as never) && noticeOptions.includes(input.noticeDays as never)
    && ownerOptions.includes(input.owner as never) && paymentTermOptions.includes(input.paymentTerms as never)
    && renewalMethodOptions.includes(input.renewalMethod as never) && templatesFor(engagement).includes(input.template)
    && typeof input.exceptionNote === 'string' && input.exceptionNote.length <= 500 && input.reviewed === true
  if (!valid) return { error: 'Those agreement details are not valid. Go back through the steps.' }

  const draft: Draft = { ...input, serviceIds, step: 6 }
  for (const step of [1, 2, 3, 4, 5, 6]) {
    const found = stepErrors(draft, step, undefined, pricing)
    if (found.length) return { error: found[0] }
  }

  const { organization, db } = await writeContext()
  const { data: clientRow } = await db.from('clients').select('id, name, industry, status, owner_id').eq('organization_id', organization.id).eq('id', draft.clientId).is('archived_at', null).maybeSingle()
  if (!clientRow || clientRow.status === 'Archived') return { error: 'That client is not available.' }
  const members = await listOrganizationMembers()
  const owner = members.find((member) => member.userId === clientRow.owner_id)?.displayName ?? null
  const client = clientFromRow(clientRow as ClientRow, owner)

  const agreement = buildAgreement(draft, engagement, catalogue, client, 'pending')
  const { data, error } = await db.from('agreements').insert(rowFromAgreement(agreement, organization.id)).select('reference').single()
  if (error || !data) return { error: 'The agreement could not be saved. Try again.' }
  refresh()
  return { reference: data.reference }
}

export type TransitionResult = { error: string; status?: undefined } | { status: AgreementStatus; error?: undefined }

/** Moves an agreement along its lifecycle. Recording an approval needs the Approve right; every other step needs Edit. */
export async function transitionAgreementAction(reference: string, actionId: string): Promise<TransitionResult> {
  if (typeof reference !== 'string' || !/^HIM-AGR-\d{4,}$/.test(reference) || typeof actionId !== 'string') return { error: 'That agreement is invalid.' }
  if (actionId === 'terminate') return { error: 'End an agreement with a request that is approved. Use End agreement.' }
  const denied = await rightDenied('agreements', actionId === 'approve' ? 'approve' : 'edit')
  if (denied) return { error: denied }
  const { organization, db } = await writeContext()
  const { data: row } = await db.from('agreements').select('id, status').eq('organization_id', organization.id).eq('reference', reference).is('archived_at', null).maybeSingle()
  if (!row) return { error: 'That agreement no longer exists.' }
  const action = lifecycleActions(row.status as AgreementStatus).find((item) => item.id === actionId)
  if (!action) return { error: `That step is not available while the agreement is ${row.status}.` }
  // The old status is part of the match, so two people acting at once cannot both move the same agreement.
  const { data, error } = await db.from('agreements').update({ status: action.to }).eq('organization_id', organization.id).eq('id', row.id).eq('status', row.status).select('status')
  if (error || !data?.length) return { error: 'The status could not be changed. Reload and try again.' }
  refresh()
  return { status: action.to }
}
