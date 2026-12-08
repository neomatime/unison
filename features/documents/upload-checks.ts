import 'server-only'

import { scanSignedUrl } from '@/lib/security/clamav'
import { createAdminSupabase } from '@/lib/supabase/admin'
import { SIGNATURE_SAMPLE_BYTES } from '@/features/clients/file-signature'

/**
 * The only writer of file records. The database refuses a signed-in browser's insert, and any change to a file's path, type, size,
 * owner or scan result, so a record exists only after the server has checked the file. Use it after rights and content are checked.
 */
export const documentWriter = () => createAdminSupabase() as any

/** The first bytes of an uploaded object, read through a short-lived link, so its content can be checked against its declared type. */
export async function firstBytes(db: any, path: string): Promise<Uint8Array | null> {
  const { data } = await db.storage.from('documents').createSignedUrl(path, 30)
  if (!data?.signedUrl) return null
  const response = await fetch(data.signedUrl, { headers: { Range: `bytes=0-${SIGNATURE_SAMPLE_BYTES - 1}` } })
  if (!response.ok) return null
  return new Uint8Array(await response.arrayBuffer()).slice(0, SIGNATURE_SAMPLE_BYTES)
}

/**
 * Records what a person did to a file in the audit log under their own name. The server writes file records with the service role,
 * which has no user, so the database trigger skips those writes and these events stand in for them. A failure to write one is logged
 * and does not undo an upload that has already been checked.
 */
export async function recordDocumentEvent(writer: any, event: { org: string; actor: string; id: string | null; action: 'upload' | 'scan' | 'upload_refused'; value: Record<string, unknown> }) {
  const { error } = await writer.from('audit_events').insert({ organization_id: event.org, actor_id: event.actor, resource: 'documents', resource_id: event.id, action: event.action, new_value: event.value })
  if (error) console.error('Could not record the document audit event', event.action, error.message)
}

/** Scans one stored file and records the result. Infected files are deleted from storage and archived. A failed scan leaves the file blocked. */
export async function scanFile(db: any, org: string, id: string, path: string, actor: string): Promise<'clean' | 'infected' | 'error'> {
  const { data } = await db.storage.from('documents').createSignedUrl(path, 120)
  const verdict = data?.signedUrl ? await scanSignedUrl(data.signedUrl) : { status: 'error' as const, detail: 'No link could be made for the scan.' }
  const patch: Record<string, unknown> = { scan_status: verdict.status, scan_detail: verdict.detail, scanned_at: new Date().toISOString() }
  if (verdict.status === 'infected') { patch.archived_at = new Date().toISOString(); await db.storage.from('documents').remove([path]) }
  await db.from('documents').update(patch).eq('organization_id', org).eq('id', id)
  await recordDocumentEvent(db, { org, actor, id, action: 'scan', value: { status: verdict.status, detail: verdict.detail } })
  return verdict.status
}
