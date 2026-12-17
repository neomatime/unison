'use server'

import { revalidatePath } from 'next/cache'

import { writeContext } from '@/features/crm-workspace/server-context'
import { myRight, rightDenied } from '@/features/rights/server'

// Invites a client contact into HiVE Room from an onboarding. HiVE decides again, from UNISON's own agreement feed, whether the
// agreement is ready; the check shown here only saves a wasted click. The HiVE key never leaves the server.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const ROLES = ['admin', 'member', 'viewer']

export type RoomAgreement = { reference: string; id: string; status: string; mandatory: number; approved: number; ready: boolean }
export type RoomInviteRow = { email: string; role: string; outcome: string; message: string | null; at: string }
export type RoomAccess = { agreements: RoomAgreement[]; invites: RoomInviteRow[]; canInvite: boolean; configured: boolean }

export async function loadRoomAccessAction(onboardingId: string): Promise<RoomAccess | null> {
  if (typeof onboardingId !== 'string' || !UUID.test(onboardingId)) return null
  const { organization, db } = await writeContext()
  const { data: onboarding } = await db.from('client_onboardings').select('id, client_id').eq('organization_id', organization.id).eq('id', onboardingId).maybeSingle()
  if (!onboarding?.client_id) return { agreements: [], invites: [], canInvite: false, configured: false }
  const { data: agreements } = await db.from('agreements').select('id, reference, status').eq('organization_id', organization.id).eq('client_id', onboarding.client_id).is('archived_at', null).eq('status', 'Active').order('reference')
  const ids = (agreements ?? []).map((row: { id: string }) => row.id)
  const { data: docs } = ids.length ? await db.from('agreement_documents').select('agreement_id, mandatory, status').eq('organization_id', organization.id).in('agreement_id', ids).is('archived_at', null) : { data: [] }
  const { data: invites } = await db.from('onboarding_room_invites').select('email, client_role, outcome, message, created_at').eq('organization_id', organization.id).eq('onboarding_id', onboardingId).order('created_at', { ascending: false }).limit(10)
  return {
    agreements: (agreements ?? []).map((row: { id: string; reference: string; status: string }) => {
      const mine = (docs ?? []).filter((doc: { agreement_id: string; mandatory: boolean }) => doc.agreement_id === row.id && doc.mandatory)
      const approved = mine.filter((doc: { status: string }) => doc.status === 'Approved').length
      return { id: row.id, reference: row.reference, status: row.status, mandatory: mine.length, approved, ready: mine.length > 0 && approved === mine.length }
    }),
    invites: (invites ?? []).map((row: { email: string; client_role: string; outcome: string; message: string | null; created_at: string }) => ({ email: row.email, role: row.client_role, outcome: row.outcome, message: row.message, at: row.created_at })),
    canInvite: await myRight('agreements', 'edit'),
    configured: Boolean(process.env.HIVE_ONBOARDING_URL && process.env.HIVE_ONBOARDING_API_KEY),
  }
}

export async function inviteToRoomAction(input: { onboardingId: string; agreementId: string; firstName: string; lastName: string; email: string; role: string }): Promise<{ error?: string; message?: string }> {
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : ''
  const first = typeof input?.firstName === 'string' ? input.firstName.trim() : '', last = typeof input?.lastName === 'string' ? input.lastName.trim() : ''
  if (![input?.onboardingId, input?.agreementId].every((value) => typeof value === 'string' && UUID.test(value))) return { error: 'That onboarding is invalid.' }
  if (!first || first.length > 80 || last.length > 80) return { error: 'Enter the contact’s first name, and a last name of up to 80 characters.' }
  if (!EMAIL.test(email) || email.length > 254) return { error: 'Enter a valid email address.' }
  if (!ROLES.includes(input.role)) return { error: 'Choose a Room role.' }
  const denied = await rightDenied('agreements', 'edit')
  if (denied) return { error: denied }
  const url = process.env.HIVE_ONBOARDING_URL, key = process.env.HIVE_ONBOARDING_API_KEY
  if (!url || !key) return { error: 'The connection to HiVE is not set up yet.' }

  const { organization, db, user } = await writeContext()
  const meta = (user?.user_metadata ?? {}) as { full_name?: unknown; name?: unknown }
  const askedBy = String(meta.full_name ?? meta.name ?? '').slice(0, 120)
  const { data: onboarding } = await db.from('client_onboardings').select('client_id').eq('organization_id', organization.id).eq('id', input.onboardingId).maybeSingle()
  const { data: agreement } = await db.from('agreements').select('id, reference, client_id, status').eq('organization_id', organization.id).eq('id', input.agreementId).is('archived_at', null).maybeSingle()
  if (!onboarding?.client_id || !agreement || agreement.client_id !== onboarding.client_id) return { error: 'That agreement does not belong to this client.' }
  if (agreement.status !== 'Active') return { error: 'Only an active agreement can start Room onboarding.' }

  let outcome: 'invited' | 'added' | 'email-failed' | 'refused' = 'refused'
  let message = 'HiVE did not answer. Try again.'
  try {
    const response = await fetch(url, {
      method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(25_000),
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ reference: agreement.reference, firstName: first, lastName: last, email, clientRole: input.role, askedBy }),
    })
    const body = (await response.json().catch(() => null)) as { status?: string; message?: string } | null
    if (body?.status && ['invited', 'added', 'email-failed', 'refused'].includes(body.status)) outcome = body.status as typeof outcome
    message = typeof body?.message === 'string' ? body.message.slice(0, 300) : response.ok ? 'Done.' : 'HiVE refused the request.'
  } catch {
    outcome = 'refused'
  }
  await db.from('onboarding_room_invites').insert({ organization_id: organization.id, onboarding_id: input.onboardingId, agreement_id: agreement.id, email, client_role: input.role, outcome, message })
  revalidatePath('/operations/onboarding', 'layout')
  return outcome === 'refused' ? { error: message } : { message }
}
