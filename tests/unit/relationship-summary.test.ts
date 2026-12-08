import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { cleanSummaryField, toLines } from '../../features/clients/relationship-summary.ts'

test('priorities and notes are read one per line, without bullet marks or blanks', () => {
  assert.deepEqual(toLines('- First\n\n* Second\r\n  • Third  \n'), ['First', 'Second', 'Third'])
  assert.deepEqual(toLines(null), [])
})

test('a field is trimmed, empty becomes null, and over-long text is refused', () => {
  assert.deepEqual(cleanSummaryField('  hello  ', 10), { value: 'hello' })
  assert.deepEqual(cleanSummaryField('   ', 10), { value: null })
  assert.deepEqual(cleanSummaryField('x'.repeat(11), 10), { error: true })
})

test('saving needs the Clients edit right, is scoped to the client, and the columns exist in the migration', () => {
  const action = readFileSync('features/clients/actions/relationship-summary.ts', 'utf8')
  assert.match(action, /rightDenied\('clients', 'edit'\)/)
  assert.match(action, /\.eq\('organization_id', organization\.id\)\.eq\('id', clientId\)\.is\('archived_at', null\)/)
  const sql = readFileSync('supabase/migrations/20261204100000_relationship_summary.sql', 'utf8')
  for (const column of ['relationship_summary', 'strategic_notes', 'key_priorities']) assert.match(sql, new RegExp(column))
  assert.match(readFileSync('app/(unison)/operations/clients/[clientId]/(profile)/overview/page.tsx', 'utf8'), /myRight\('clients', 'edit'\)/)
})
