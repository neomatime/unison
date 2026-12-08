import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const profile = 'app/(unison)/operations/clients/[clientId]/(profile)'

test('tab counts come from the client\'s own active records, and Commercial only for people who may see it', () => {
  const query = readFileSync('features/clients/queries/client-profile-data.ts', 'utf8')
  for (const table of ['contacts', 'documents', 'client_asset_links', 'client_domains', 'compliance_records', 'client_agreements', 'activities']) assert.match(query, new RegExp(`count\\('${table}'`))
  assert.match(query, /canSeeCommercial \? count\('client_agreements'/)
  assert.match(query, /is\('archived_at', null\)/)
  const layout = readFileSync(`${profile}/layout.tsx`, 'utf8')
  assert.match(layout, /myRight\('invoices', 'view'\)/)
  assert.match(layout, /getClientTabCounts\(clientId, canSeeCommercial\)\.catch\(/)
  assert.match(readFileSync('features/clients/components/client-profile-frame.tsx', 'utf8'), /<ClientTabNav clientId=\{client\.id\} counts=\{counts\} \/>/)
})

test('a tab shows a skeleton while it loads, inside the profile so the header and tab bar stay', () => {
  assert.ok(existsSync(`${profile}/loading.tsx`))
  const loading = readFileSync(`${profile}/loading.tsx`, 'utf8')
  assert.match(loading, /role="status"/)
  assert.match(loading, /motion-safe:animate-pulse/)
})
