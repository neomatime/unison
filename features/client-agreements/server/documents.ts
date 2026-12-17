'use server'

import { revalidatePath } from 'next/cache'

import { writeContext } from '@/features/crm-workspace/server-context'
import { myRight, rightDenied } from '@/features/rights/server'
import { DOCUMENT_TYPES } from '../model'

// The required-documents register for a saved agreement. The database enforces the same rules again, including that only someone
// with the Approve right can approve or reject. No files are stored here.
const REFERENCE = /^HIM-AGR-\d{4,}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const refresh = () => revalidatePath('/commercial/agreements', 'layout')
const plain = (message: string | undefined) => (message && message.length < 200 && !/^duplicate key/.test(message) ? message : message?.startsWith('duplicate key') ? 'That document is already on the list.' : 'That could not be saved. Try again.')

export type RequiredDocument = {
  id: string
  title: string
  type: string
  mandatory: boolean
  status: 'Required' | 'Received' | 'Approved' | 'Rejected'
  version: string | null
  locationNote: string | null
  decisionNote: string | null
  receivedOn: string | null
}
export type DocumentRegister = { documents: RequiredDocument[]; canEdit: boolean; canApprove: boolean }

/** Null when the agreement is not saved (the sample agreements), so the page shows no register for them. */
export async function loadRequiredDocumentsAction(reference: string): Promise<DocumentRegister | null> {
  if (typeof reference !== 'string' || !REFERENCE.test(reference)) return null
  const { organization, db } = await writeContext()
  const { data: agreement } = await db.from('agreements').select('id').eq('organization_id', organization.id).eq('reference', reference).is('archived_at', null).maybeSingle()
  if (!agreement) return null
  const { data } = await db.from('agreement_documents')
    .select('id, title, doc_type, mandatory, status, version, location_note, decision_note, received_on')
    .eq('organization_id', organization.id).eq('agreement_id', agreement.id).is('archived_at', null).order('created_at')
  const [canEdit, canApprove] = await Promise.all([myRight('agreements', 'edit'), myRight('agreements', 'approve')])
  return {
    canEdit, canApprove,
    documents: (data ?? []).map((row: Record<string, any>) => ({
      id: row.id, title: row.title, type: row.doc_type, mandatory: row.mandatory, status: row.status,
      version: row.version, locationNote: row.location_note, decisionNote: row.decision_note, receivedOn: row.received_on,
    })),
  }
}

export async function addRequiredDocumentAction(reference: string, input: { title: string; type: string; mandatory: boolean }): Promise<{ error?: string }> {
  if (typeof reference !== 'string' || !REFERENCE.test(reference)) return { error: 'That agreement is invalid.' }
  const title = typeof input?.title === 'string' ? input.title.trim() : ''
  if (title.length < 3 || title.length > 160) return { error: 'Give the document a title of 3 to 160 characters.' }
  if (!DOCUMENT_TYPES.includes(input.type as never)) return { error: 'Choose a document type.' }
  const denied = await rightDenied('agreements', 'edit')
  if (denied) return { error: denied }
  const { organization, db } = await writeContext()
  const { data: agreement } = await db.from('agreements').select('id').eq('organization_id', organization.id).eq('reference', reference).is('archived_at', null).maybeSingle()
  if (!agreement) return { error: 'That agreement no longer exists.' }
  const { error } = await db.from('agreement_documents').insert({ organization_id: organization.id, agreement_id: agreement.id, title, doc_type: input.type, mandatory: input.mandatory !== false })
  if (error) return { error: plain(error.message) }
  refresh()
  return {}
}

export type DocumentChange =
  | { action: 'receive'; version: string; locationNote: string }
  | { action: 'approve'; note: string }
  | { action: 'reject'; note: string }
  | { action: 'reopen' }
  | { action: 'remove' }

export async function changeRequiredDocumentAction(documentId: string, change: DocumentChange): Promise<{ error?: string }> {
  if (typeof documentId !== 'string' || !UUID.test(documentId) || typeof change !== 'object' || !change) return { error: 'That document is invalid.' }
  const denied = await rightDenied('agreements', change.action === 'approve' || change.action === 'reject' ? 'approve' : 'edit')
  if (denied) return { error: denied }
  const { organization, db } = await writeContext()
  const { data: row } = await db.from('agreement_documents').select('id, status').eq('organization_id', organization.id).eq('id', documentId).is('archived_at', null).maybeSingle()
  if (!row) return { error: 'That document no longer exists.' }

  let patch: Record<string, unknown>
  switch (change.action) {
    case 'receive': {
      const version = String(change.version ?? '').trim(), place = String(change.locationNote ?? '').trim()
      if (!version || version.length > 40) return { error: 'Say which version arrived.' }
      if (place.length < 3 || place.length > 300) return { error: 'Say where the signed copy is kept.' }
      patch = { status: 'Received', version, location_note: place }
      break
    }
    case 'approve': patch = { status: 'Approved', decision_note: String(change.note ?? '').trim().slice(0, 500) || null }; break
    case 'reject': {
      const note = String(change.note ?? '').trim()
      if (note.length < 3 || note.length > 500) return { error: 'Give a reason for rejecting.' }
      patch = { status: 'Rejected', decision_note: note }
      break
    }
    case 'reopen': patch = { status: 'Received' }; break
    case 'remove':
      if (row.status === 'Approved') return { error: 'Send an approved document back before removing it.' }
      patch = { archived_at: new Date().toISOString() }
      break
    default: return { error: 'That step is not available.' }
  }
  // The old status is part of the match, so two people acting at once cannot both move the same document.
  const { data, error } = await db.from('agreement_documents').update(patch).eq('organization_id', organization.id).eq('id', documentId).eq('status', row.status).select('id')
  if (error) return { error: plain(error.message) }
  if (!data?.length) return { error: 'The document changed. Reload and try again.' }
  refresh()
  return {}
}
