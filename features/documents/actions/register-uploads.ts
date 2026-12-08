'use server'

import { revalidatePath } from 'next/cache'

import { ALLOWED_ASSET_MIME, MAX_ASSET_BYTES } from '@/features/clients/assets-model'
import { matchesSignature } from '@/features/clients/file-signature'
import { writeContext } from '@/features/crm-workspace/server-context'
import { scannerConfigured } from '@/lib/security/clamav'
import { FILE_TYPES, FILE_VISIBILITY } from '../file-categories'
import { documentWriter, firstBytes, recordDocumentEvent, scanFile } from '../upload-checks'

type Uploaded = { storagePath: string; name: string; mime: string; size: number }
const text = (value: unknown, max: number) => { const v = String(value ?? '').trim(); return v ? v.slice(0, max) : null }

/**
 * Registers files the browser has already put into the private bucket (the "Add client files" page). Each file's path, type,
 * size and content are checked here, and it is scanned for viruses when a scanner is set up, before a row exists for it.
 */
export async function registerDocumentUploadsAction(
  files: Uploaded[],
  meta: { classification: string; confidentiality: string; description: string | null; linkedType: string | null; linkedId: string | null; linkedPath: string },
): Promise<{ results: Array<'saved' | 'refused' | 'blocked'>; error?: string }> {
  if (!Array.isArray(files) || !files.length || files.length > 20) return { results: [], error: 'That upload is invalid.' }
  if (!FILE_TYPES.some((item) => item.value === meta.classification) || !FILE_VISIBILITY.some((item) => item.value === meta.confidentiality)) return { results: [], error: 'Choose what the files are and who should see them.' }
  const { organization, user, db } = await writeContext()
  const writer = documentWriter()
  const results: Array<'saved' | 'refused' | 'blocked'> = []
  let kept = 0
  for (const file of files) {
    const validPath = typeof file.storagePath === 'string' && file.storagePath.startsWith(`${organization.id}/`) && !file.storagePath.includes('..')
    const valid = validPath && (ALLOWED_ASSET_MIME as readonly string[]).includes(file.mime) && file.size > 0 && file.size <= MAX_ASSET_BYTES && text(file.name, 200)
    const sample = valid ? await firstBytes(db, file.storagePath) : null
    if (!valid || !sample || !matchesSignature(file.mime, sample)) { if (validPath) await db.storage.from('documents').remove([file.storagePath]); await recordDocumentEvent(writer, { org: organization.id, actor: user.id, id: null, action: 'upload_refused', value: { name: text(file.name, 200), mime: file.mime, size: file.size, linked_path: meta.linkedPath } }); results.push('refused'); continue }
    const scanning = scannerConfigured()
    const { data: row, error } = await writer.from('documents').insert({
      organization_id: organization.id, uploaded_by: user.id, display_name: text(file.name, 200), storage_path: file.storagePath, mime_type: file.mime, file_size: file.size,
      classification: meta.classification, confidentiality: meta.confidentiality, description: text(meta.description, 500),
      linked_record_type: text(meta.linkedType, 60), linked_record_id: typeof meta.linkedId === 'string' && /^[0-9a-f-]{36}$/i.test(meta.linkedId) ? meta.linkedId : null,
      linked_path: meta.linkedPath.startsWith('/') && !meta.linkedPath.startsWith('//') ? meta.linkedPath.slice(0, 300) : null,
      scan_status: scanning ? 'pending' : 'unscanned',
    }).select('id').single()
    if (error) { await db.storage.from('documents').remove([file.storagePath]); results.push('refused'); continue }
    await recordDocumentEvent(writer, { org: organization.id, actor: user.id, id: row.id, action: 'upload', value: { name: text(file.name, 200), mime: file.mime, size: file.size, path: file.storagePath, linked_record_type: text(meta.linkedType, 60), classification: meta.classification, confidentiality: meta.confidentiality } })
    if (scanning && (await scanFile(writer, organization.id, row.id, file.storagePath, user.id)) === 'infected') { results.push('blocked'); continue }
    kept++
    results.push('saved')
  }
  if (kept) revalidatePath('/', 'layout')
  return { results }
}
