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

/** Scans one stored file and records the result. Infected files are deleted from storage and archived. A failed scan leaves the file blocked. */
export async function scanFile(db: any, org: string, id: string, path: string): Promise<'clean' | 'infected' | 'error'> {
  const { data } = await db.storage.from('documents').createSignedUrl(path, 120)
  const verdict = data?.signedUrl ? await scanSignedUrl(data.signedUrl) : { status: 'error' as const, detail: 'No link could be made for the scan.' }
  const patch: Record<string, unknown> = { scan_status: verdict.status, scan_detail: verdict.detail, scanned_at: new Date().toISOString() }
  if (verdict.status === 'infected') { patch.archived_at = new Date().toISOString(); await db.storage.from('documents').remove([path]) }
  await db.from('documents').update(patch).eq('organization_id', org).eq('id', id)
  return verdict.status
}
