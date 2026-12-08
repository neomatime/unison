'use server'

import { revalidatePath } from 'next/cache'

import { writeContext } from '@/features/crm-workspace/server-context'
import type { ActionState } from '@/features/crm-workspace/types'
import { rightDenied } from '@/features/rights/server'
import { isUuid } from '@/lib/utils'
import { cleanSummaryField, MAX_PRIORITIES, SUMMARY_LIMITS, toLines } from '../relationship-summary'

export async function saveRelationshipSummaryAction(clientId: string, _previous: ActionState, form: FormData): Promise<ActionState> {
  const denied = await rightDenied('clients', 'edit')
  if (denied) return { error: denied }
  if (!isUuid(clientId)) return { error: 'That record is invalid.' }
  const summary = cleanSummaryField(form.get('relationship_summary'), SUMMARY_LIMITS.relationship_summary)
  const notes = cleanSummaryField(form.get('strategic_notes'), SUMMARY_LIMITS.strategic_notes)
  const priorities = cleanSummaryField(form.get('key_priorities'), SUMMARY_LIMITS.key_priorities)
  if ('error' in summary) return { error: `The summary can be at most ${SUMMARY_LIMITS.relationship_summary} characters.` }
  if ('error' in notes) return { error: `The strategic notes can be at most ${SUMMARY_LIMITS.strategic_notes} characters.` }
  if ('error' in priorities) return { error: `The key priorities can be at most ${SUMMARY_LIMITS.key_priorities} characters.` }
  if (toLines(priorities.value).length > MAX_PRIORITIES) return { error: `Keep the key priorities to ${MAX_PRIORITIES} lines or fewer.` }
  const { organization, db } = await writeContext()
  const { data, error } = await db.from('clients').update({ relationship_summary: summary.value, strategic_notes: notes.value, key_priorities: priorities.value })
    .eq('organization_id', organization.id).eq('id', clientId).is('archived_at', null).select('id')
  if (error) return { error: 'It could not be saved.' }
  if (!data?.length) return { error: 'That client could not be found, or it is archived.' }
  revalidatePath('/(unison)/operations/clients/[clientId]', 'layout')
  return { success: 'Saved.' }
}
