'use server'

import { revalidatePath } from 'next/cache'

import { writeContext } from '@/features/crm-workspace/server-context'
import type { ActionState } from '@/features/crm-workspace/types'
import { rightDenied } from '@/features/rights/server'
import { isUuid } from '@/lib/utils'
import { ALLOWED_ASSET_MIME, isAssetCategory, isWebUrl, MAX_ASSET_BYTES } from '../assets-model'
import { scannerConfigured, scanSignedUrl } from '@/lib/security/clamav'
import { matchesSignature, SIGNATURE_SAMPLE_BYTES } from '../file-signature'

// Rights are checked here and again by the database. Files are added by the browser straight into the private bucket, then
// registered here so the right, the file type and the storage path are checked on the server before a row exists.
const refresh = () => revalidatePath('/(unison)/operations/clients/[clientId]', 'layout')
const fail = (error: string): { error: string } => ({ error })
const text = (value: FormDataEntryValue | null | undefined, max: number) => { const v = String(value ?? '').trim(); return v ? v.slice(0, max) : null }

/** Category and collection together: a collection only makes sense under Custom Assets. */
async function placement(db: any, org: string, clientId: string, categoryRaw: string | null, collectionRaw: string | null): Promise<{ category: string | null; collection_id: string | null } | { error: string }> {
  const category = categoryRaw && isAssetCategory(categoryRaw) ? categoryRaw : null
  if (categoryRaw && !category) return { error: 'Choose one of the listed categories.' }
  if (!collectionRaw) return { category, collection_id: null }
  if (!isUuid(collectionRaw)) return { error: 'That collection is invalid.' }
  const { data } = await db.from('client_asset_collections').select('id').eq('organization_id', org).eq('client_id', clientId).eq('id', collectionRaw).is('archived_at', null).maybeSingle()
  if (!data) return { error: 'That collection no longer exists.' }
  return { category: 'Custom Assets', collection_id: collectionRaw }
}

/** The first bytes of an uploaded object, read through a short-lived link, so its content can be checked against its declared type. */
async function firstBytes(db: any, path: string): Promise<Uint8Array | null> {
  const { data } = await db.storage.from('documents').createSignedUrl(path, 30)
  if (!data?.signedUrl) return null
  const response = await fetch(data.signedUrl, { headers: { Range: `bytes=0-${SIGNATURE_SAMPLE_BYTES - 1}` } })
  if (!response.ok) return null
  return new Uint8Array(await response.arrayBuffer()).slice(0, SIGNATURE_SAMPLE_BYTES)
}

/** Scans one stored file and records the result. Infected files are deleted from storage and archived. A failed scan leaves the file blocked. */
async function scanFile(db: any, org: string, id: string, path: string): Promise<'clean' | 'infected' | 'error'> {
  const { data } = await db.storage.from('documents').createSignedUrl(path, 120)
  const verdict = data?.signedUrl ? await scanSignedUrl(data.signedUrl) : { status: 'error' as const, detail: 'No link could be made for the scan.' }
  const patch: Record<string, unknown> = { scan_status: verdict.status, scan_detail: verdict.detail, scanned_at: new Date().toISOString() }
  if (verdict.status === 'infected') { patch.archived_at = new Date().toISOString(); await db.storage.from('documents').remove([path]) }
  await db.from('documents').update(patch).eq('organization_id', org).eq('id', id)
  return verdict.status
}

/** Tries again for a file whose scan is still pending or failed. */
export async function rescanAssetAction(clientId: string, id: string): Promise<ActionState> {
  const denied = await rightDenied('clients', 'edit')
  if (denied) return fail(denied)
  if (!isUuid(clientId) || !isUuid(id)) return fail('That record is invalid.')
  if (!scannerConfigured()) return fail('The virus scanner is not set up.')
  const { organization, db } = await writeContext()
  const { data } = await db.from('documents').select('storage_path, scan_status').eq('organization_id', organization.id).eq('linked_record_type', 'clients').eq('linked_record_id', clientId).eq('id', id).is('archived_at', null).maybeSingle()
  if (!data || (data.scan_status !== 'pending' && data.scan_status !== 'error')) return fail('That file does not need a scan.')
  const verdict = await scanFile(db, organization.id, id, data.storage_path)
  refresh()
  return verdict === 'clean' ? { success: 'The file is clean.' } : verdict === 'infected' ? { error: 'A virus was found, so the file was removed.' } : { error: 'The scan failed again. Try later.' }
}

export type UploadedFile = { storagePath: string; name: string; mime: string; size: number }

export async function registerUploadsAction(clientId: string, files: UploadedFile[], meta: { category: string | null; collectionId: string | null; description: string | null }): Promise<{ error?: string; success?: string; saved?: number }> {
  const denied = await rightDenied('clients', 'create')
  if (denied) return fail(denied)
  if (!isUuid(clientId) || !Array.isArray(files) || !files.length || files.length > 20) return fail('That upload is invalid.')
  const { organization, db } = await writeContext()
  const place = await placement(db, organization.id, clientId, meta.category, meta.collectionId)
  if ('error' in place) return fail(place.error)
  let saved = 0
  let blocked = 0
  for (const file of files) {
    const validPath = typeof file.storagePath === 'string' && file.storagePath.startsWith(`${organization.id}/`) && !file.storagePath.includes('..')
    const valid = validPath && (ALLOWED_ASSET_MIME as readonly string[]).includes(file.mime) && file.size > 0 && file.size <= MAX_ASSET_BYTES && text(file.name, 200)
    // The content must look like the type it claims; a file that does not is deleted from storage and refused.
    const sample = valid ? await firstBytes(db, file.storagePath) : null
    if (!valid || !sample || !matchesSignature(file.mime, sample)) { if (validPath) await db.storage.from('documents').remove([file.storagePath]); continue }
    const scanning = scannerConfigured()
    const { data: row, error } = await db.from('documents').insert({
      scan_status: scanning ? 'pending' : 'unscanned',
      organization_id: organization.id, display_name: text(file.name, 200), storage_path: file.storagePath, mime_type: file.mime, file_size: file.size,
      description: text(meta.description, 500), linked_record_type: 'clients', linked_record_id: clientId, linked_path: `/operations/clients/${clientId}/assets`,
      asset_category: place.category, collection_id: place.collection_id,
    }).select('id').single()
    if (error) { await db.storage.from('documents').remove([file.storagePath]); continue }
    if (scanning) {
      const verdict = await scanFile(db, organization.id, row.id, file.storagePath)
      if (verdict === 'infected') { blocked++; continue }
    }
    saved++
  }
  if (saved || blocked) refresh()
  const note = blocked ? ` ${blocked} file${blocked === 1 ? ' was' : 's were'} blocked because a virus was found.` : ''
  return saved === files.length ? { success: `${saved} file${saved === 1 ? '' : 's'} added.`, saved } : { error: `${saved} of ${files.length} files were added.${note || ' The rest were refused.'}`, saved }
}

export async function addLinkAction(clientId: string, _previous: ActionState, form: FormData): Promise<ActionState> {
  const denied = await rightDenied('clients', 'create')
  if (denied) return fail(denied)
  if (!isUuid(clientId)) return fail('That record is invalid.')
  const name = text(form.get('name'), 200)
  const url = text(form.get('url'), 2000)
  if (!name) return fail('Give the link a name.')
  if (!url || !isWebUrl(url)) return fail('Enter a web address starting with http:// or https://.')
  const { organization, db } = await writeContext()
  const place = await placement(db, organization.id, clientId, text(form.get('category'), 40), text(form.get('collection_id'), 40))
  if ('error' in place) return fail(place.error)
  const { error } = await db.from('client_asset_links').insert({ organization_id: organization.id, client_id: clientId, name, url, description: text(form.get('description'), 500), asset_category: place.category, collection_id: place.collection_id })
  if (error) return fail('The link could not be saved.')
  refresh()
  return { success: 'Link added.' }
}

export async function updateAssetAction(clientId: string, kind: 'file' | 'link', id: string, _previous: ActionState, form: FormData): Promise<ActionState> {
  const denied = await rightDenied('clients', 'edit')
  if (denied) return fail(denied)
  if (!isUuid(clientId) || !isUuid(id) || (kind !== 'file' && kind !== 'link')) return fail('That record is invalid.')
  const name = text(form.get('name'), 200)
  if (!name) return fail('Give the asset a name.')
  const { organization, db } = await writeContext()
  const place = await placement(db, organization.id, clientId, text(form.get('category'), 40), text(form.get('collection_id'), 40))
  if ('error' in place) return fail(place.error)
  const description = text(form.get('description'), 500)
  let query
  if (kind === 'link') {
    const url = text(form.get('url'), 2000)
    if (!url || !isWebUrl(url)) return fail('Enter a web address starting with http:// or https://.')
    query = db.from('client_asset_links').update({ name, url, description, asset_category: place.category, collection_id: place.collection_id }).eq('client_id', clientId)
  } else {
    query = db.from('documents').update({ display_name: name, description, asset_category: place.category, collection_id: place.collection_id }).eq('linked_record_type', 'clients').eq('linked_record_id', clientId)
  }
  const { error } = await query.eq('organization_id', organization.id).eq('id', id)
  if (error) return fail('It could not be saved.')
  refresh()
  return { success: 'Saved.' }
}

type Item = { kind: 'file' | 'link'; id: string }
const validItems = (items: unknown): items is Item[] => Array.isArray(items) && items.length > 0 && items.length <= 200 && items.every((item) => item && (item.kind === 'file' || item.kind === 'link') && isUuid(item.id))

export async function moveAssetsAction(clientId: string, items: Item[], category: string | null, collectionId: string | null): Promise<ActionState> {
  const denied = await rightDenied('clients', 'edit')
  if (denied) return fail(denied)
  if (!isUuid(clientId) || !validItems(items)) return fail('That selection is invalid.')
  const { organization, db } = await writeContext()
  const place = await placement(db, organization.id, clientId, category, collectionId)
  if ('error' in place) return fail(place.error)
  const patch = { asset_category: place.category, collection_id: place.collection_id }
  const files = items.filter((item) => item.kind === 'file').map((item) => item.id)
  const links = items.filter((item) => item.kind === 'link').map((item) => item.id)
  const results = await Promise.all([
    files.length ? db.from('documents').update(patch).eq('organization_id', organization.id).eq('linked_record_type', 'clients').eq('linked_record_id', clientId).in('id', files) : null,
    links.length ? db.from('client_asset_links').update(patch).eq('organization_id', organization.id).eq('client_id', clientId).in('id', links) : null,
  ])
  if (results.some((result) => result?.error)) return fail('Some assets could not be moved.')
  refresh()
  return { success: 'Moved.' }
}

/** Archiving removes an asset from the list; the stored file is kept. Needs the Delete right. */
export async function archiveAssetsAction(clientId: string, items: Item[]): Promise<ActionState> {
  const denied = await rightDenied('clients', 'delete')
  if (denied) return fail(denied)
  if (!isUuid(clientId) || !validItems(items)) return fail('That selection is invalid.')
  const { organization, db } = await writeContext()
  const now = new Date().toISOString()
  const files = items.filter((item) => item.kind === 'file').map((item) => item.id)
  const links = items.filter((item) => item.kind === 'link').map((item) => item.id)
  const results = await Promise.all([
    files.length ? db.from('documents').update({ archived_at: now }).eq('organization_id', organization.id).eq('linked_record_type', 'clients').eq('linked_record_id', clientId).in('id', files) : null,
    links.length ? db.from('client_asset_links').update({ archived_at: now }).eq('organization_id', organization.id).eq('client_id', clientId).in('id', links) : null,
  ])
  if (results.some((result) => result?.error)) return fail('Some assets could not be archived.')
  refresh()
  return { success: 'Archived.' }
}

export async function createCollectionAction(clientId: string, _previous: ActionState, form: FormData): Promise<ActionState> {
  const denied = await rightDenied('clients', 'create')
  if (denied) return fail(denied)
  if (!isUuid(clientId)) return fail('That record is invalid.')
  const name = text(form.get('name'), 80)
  if (!name) return fail('Give the collection a name.')
  const { organization, db } = await writeContext()
  const { error } = await db.from('client_asset_collections').insert({ organization_id: organization.id, client_id: clientId, name })
  if (error) return fail(error.code === '23505' ? 'A collection with that name already exists.' : 'The collection could not be saved.')
  refresh()
  return { success: 'Collection created.' }
}
