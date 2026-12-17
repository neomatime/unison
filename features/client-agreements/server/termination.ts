'use server'

import { revalidatePath } from 'next/cache'

import { writeContext } from '@/features/crm-workspace/server-context'
import { myRight, rightDenied } from '@/features/rights/server'

// Ending an agreement is a request with a reason and a date, then a separate approval. The database enforces the rights and the
// rules again; these actions check the input and report the database's refusal as plain text.
const REFERENCE = /^HIM-AGR-\d{4,}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DATE = /^\d{4}-\d{2}-\d{2}$/
const refresh = () => revalidatePath('/commercial/agreements', 'layout')
const plain = (message: string | undefined) => (message && message.length < 200 ? message : 'That could not be saved. Try again.')

export type TerminationView = {
  id: string
  status: 'pending' | 'applied' | 'rejected' | 'cancelled'
  reason: string
  effectiveDate: string
  requestedAt: string
  decisionNote: string | null
  canDecide: boolean
  canWithdraw: boolean
}

export async function requestTerminationAction(reference: string, reason: string, effectiveDate: string): Promise<{ error?: string }> {
  if (typeof reference !== 'string' || !REFERENCE.test(reference)) return { error: 'That agreement is invalid.' }
  if (typeof reason !== 'string' || reason.trim().length < 3 || reason.length > 500) return { error: 'Give a reason of 3 to 500 characters.' }
  if (typeof effectiveDate !== 'string' || !DATE.test(effectiveDate)) return { error: 'Choose the date the agreement ends.' }
  const denied = await rightDenied('agreements', 'edit')
  if (denied) return { error: denied }
  const { organization, db } = await writeContext()
  const { data: row } = await db.from('agreements').select('id').eq('organization_id', organization.id).eq('reference', reference).is('archived_at', null).maybeSingle()
  if (!row) return { error: 'That agreement no longer exists.' }
  const { error } = await db.rpc('request_agreement_termination', { p_agreement_id: row.id, p_reason: reason.trim(), p_effective_date: effectiveDate })
  if (error) return { error: plain(error.message) }
  refresh()
  return {}
}

export async function decideTerminationAction(terminationId: string, approve: boolean, note: string): Promise<{ error?: string }> {
  if (typeof terminationId !== 'string' || !UUID.test(terminationId)) return { error: 'That request is invalid.' }
  if (typeof note !== 'string' || note.length > 500) return { error: 'Keep the note under 500 characters.' }
  if (!approve && note.trim().length < 3) return { error: 'Give a reason for rejecting.' }
  const denied = await rightDenied('agreements', 'approve')
  if (denied) return { error: denied }
  const { db } = await writeContext()
  const { error } = await db.rpc('decide_agreement_termination', { p_termination_id: terminationId, p_approve: approve === true, p_note: note.trim() || null })
  if (error) return { error: plain(error.message) }
  refresh()
  return {}
}

export async function cancelTerminationAction(terminationId: string): Promise<{ error?: string }> {
  if (typeof terminationId !== 'string' || !UUID.test(terminationId)) return { error: 'That request is invalid.' }
  const denied = await rightDenied('agreements', 'edit')
  if (denied) return { error: denied }
  const { db } = await writeContext()
  const { error } = await db.rpc('cancel_agreement_termination', { p_termination_id: terminationId })
  if (error) return { error: plain(error.message) }
  refresh()
  return {}
}

/** The newest request for an agreement, for the banner on its page. Null when there has never been one. */
export async function loadTerminationAction(reference: string): Promise<TerminationView | null> {
  if (typeof reference !== 'string' || !REFERENCE.test(reference)) return null
  const { organization, user, db } = await writeContext()
  const { data: agreement } = await db.from('agreements').select('id').eq('organization_id', organization.id).eq('reference', reference).maybeSingle()
  if (!agreement) return null
  const { data } = await db.from('agreement_terminations')
    .select('id, status, reason, effective_date, requested_at, requested_by, decision_note')
    .eq('organization_id', organization.id).eq('agreement_id', agreement.id).neq('status', 'approved')
    .order('requested_at', { ascending: false }).limit(1).maybeSingle()
  if (!data) return null
  const [mayApprove, mayEdit] = await Promise.all([myRight('agreements', 'approve'), myRight('agreements', 'edit')])
  return {
    id: data.id, status: data.status, reason: data.reason, effectiveDate: data.effective_date, requestedAt: data.requested_at,
    decisionNote: data.decision_note, canDecide: data.status === 'pending' && mayApprove, canWithdraw: data.status === 'pending' && mayEdit && data.requested_by === user.id,
  }
}
