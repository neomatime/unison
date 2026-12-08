import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { ALLOWED_ASSET_MIME, ASSET_CATEGORIES, assetStats, assetType, categoryCounts, fileIssue, filterAssets, isWebUrl, paginate, sortAssets, type Asset } from '../../features/clients/assets-model.ts'

const make = (over: Partial<Asset>): Asset => ({ key: 'file:1', kind: 'file', id: '1', name: 'a', description: null, category: null, collectionId: null, mime: 'application/pdf', url: null, size: 10, updatedAt: '2026-12-01T00:00:00Z', owner: null, scanStatus: 'clean', ...over })

test('there are nine categories, with Custom Assets last', () => {
  assert.equal(ASSET_CATEGORIES.length, 9)
  assert.equal(ASSET_CATEGORIES[8], 'Custom Assets')
})

test('assets are typed and counted from what is stored', () => {
  const assets = [make({}), make({ id: '2', mime: 'image/png' }), make({ id: '3', mime: 'video/mp4' }), make({ id: '4', kind: 'link', mime: null }), make({ id: '5', mime: 'audio/mpeg' })]
  assert.equal(assetType(assets[3]!), 'Links')
  assert.deepEqual(assetStats(assets), { total: 5, Documents: 1, Images: 1, Videos: 1, Links: 1, Other: 1 })
  assert.equal(categoryCounts([make({ category: 'Tax' }), make({}), make({})]).get('Uncategorised'), 2)
})

test('search, filter, sort and paging', () => {
  const assets = [make({ id: '1', name: 'Beta logo', mime: 'image/png', category: 'Brand & Identity', size: 5 }), make({ id: '2', name: 'Alpha contract', size: 50 }), make({ id: '3', name: 'Gamma', collectionId: 'c1' })]
  assert.deepEqual(filterAssets(assets, { query: 'logo' }).map((a) => a.id), ['1'])
  assert.deepEqual(filterAssets(assets, { type: 'Images' }).map((a) => a.id), ['1'])
  assert.deepEqual(filterAssets(assets, { category: 'Uncategorised' }).map((a) => a.id), ['2', '3'])
  assert.deepEqual(filterAssets(assets, { collectionId: 'c1' }).map((a) => a.id), ['3'])
  assert.deepEqual(sortAssets(assets, 'name', 1).map((a) => a.id), ['2', '1', '3'])
  assert.deepEqual(sortAssets(assets, 'size', -1).map((a) => a.id), ['2', '3', '1'])
  const page = paginate([1, 2, 3, 4, 5], 9, 2)
  assert.deepEqual([page.pages, page.current, page.items], [3, 2, [5]])
})

test('uploads are checked for type and size, and links must be http or https', () => {
  assert.equal(fileIssue({ type: 'application/pdf', size: 1000 }), null)
  assert.ok(fileIssue({ type: 'application/x-msdownload', size: 1000 }))
  assert.ok(fileIssue({ type: 'application/pdf', size: 60 * 1024 * 1024 }))
  assert.ok(isWebUrl('https://example.com/a') && !isWebUrl('javascript:alert(1)') && !isWebUrl('ftp://x.com'))
})

test('the allowed file types match the bucket in the migration, and no script or archive type is allowed', () => {
  const sql = readFileSync('supabase/migrations/20261202100000_client_assets.sql', 'utf8')
  for (const mime of ALLOWED_ASSET_MIME) assert.ok(sql.includes(`'${mime}'`), `${mime} is in the migration`)
  assert.ok(!ALLOWED_ASSET_MIME.some((mime) => /svg|html|javascript|zip|executable|msdownload/.test(mime)))
})

test('asset writes check the right on the server, keep uploads inside the organisation folder, and scope every change to the client', () => {
  const source = readFileSync('features/clients/actions/profile-assets.ts', 'utf8')
  assert.match(source, /rightDenied\('clients', 'create'\)/)
  assert.match(source, /rightDenied\('clients', 'edit'\)/)
  assert.match(source, /rightDenied\('clients', 'delete'\)/, 'archiving needs the Delete right')
  assert.match(source, /storagePath\.startsWith\(`\$\{organization\.id\}\//)
  assert.match(source, /eq\('linked_record_type', 'clients'\)\.eq\('linked_record_id', clientId\)/, 'a file can only be changed through its own client')
  assert.match(source, /isWebUrl\(url\)/)
  const route = readFileSync('app/api/documents/[documentId]/download/route.ts', 'utf8')
  assert.match(route, /createSignedUrl\([^)]*60/, 'downloads stay on short-lived signed links')
})
