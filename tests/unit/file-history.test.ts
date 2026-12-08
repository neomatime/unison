import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { describeFileEvent, type AuditRow } from '../../features/clients/file-history.ts'

const row = (over: Partial<AuditRow>): AuditRow => ({ id: 'e1', action: 'upload', actor_id: 'u1', resource_id: 'f1', old_value: null, new_value: null, created_at: '2026-12-08T10:00:00Z', ...over })
const describe_ = (r: AuditRow) => describeFileEvent(r, (id) => (id === 'f1' ? 'Brief.pdf' : null), (id) => (id === 'u1' ? 'Neo' : null))

test('upload, refusal and scan events read as sentences with the right tone', () => {
  assert.deepEqual([describe_(row({ new_value: { name: 'Brief.pdf' } })).what, describe_(row({ new_value: { name: 'Brief.pdf' } })).who], ['Uploaded', 'Neo'])
  const refused = describe_(row({ action: 'upload_refused', resource_id: null, new_value: { name: 'bad.pdf' } }))
  assert.equal(refused.what, 'Refused'); assert.equal(refused.tone, 'warning'); assert.equal(refused.file, 'bad.pdf')
  assert.equal(describe_(row({ action: 'scan', new_value: { status: 'clean' } })).what, 'Scanned: clean')
  assert.equal(describe_(row({ action: 'scan', new_value: { status: 'infected' } })).tone, 'warning')
  assert.equal(describe_(row({ action: 'scan', new_value: { status: 'error' } })).what, 'Scan failed')
})

test('edits made by a member are told apart: archived, renamed, moved, described', () => {
  const update = (old_value: any, new_value: any) => describe_(row({ action: 'update', old_value, new_value }))
  assert.equal(update({ archived_at: null }, { archived_at: '2026-12-08' }).what, 'Archived')
  assert.equal(update({ archived_at: '2026-12-08' }, { archived_at: null }).what, 'Restored')
  assert.deepEqual([update({ display_name: 'A.pdf' }, { display_name: 'B.pdf' }).what, update({ display_name: 'A.pdf' }, { display_name: 'B.pdf' }).detail], ['Renamed', 'From A.pdf.'])
  assert.equal(update({ asset_category: null }, { asset_category: 'Corporate & Legal' }).what, 'Moved')
  assert.equal(update({ description: 'a' }, { description: 'b' }).what, 'Description changed')
  assert.equal(describe_(row({ action: 'update', old_value: {}, new_value: {}, actor_id: null })).who, null)
})

test('the history is read only for owners and admins, and only for this client', () => {
  const page = readFileSync('app/(unison)/operations/clients/[clientId]/(profile)/assets/page.tsx', 'utf8')
  assert.match(page, /role === 'owner' \|\| role === 'admin'/)
  const query = readFileSync('features/clients/queries/client-profile-data.ts', 'utf8')
  assert.match(query, /eq\('linked_record_id', clientId\)/)
  assert.match(query, /in\('resource_id', ids\)/)
})
