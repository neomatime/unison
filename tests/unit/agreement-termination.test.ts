import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { lifecycleActions } from '../../features/client-agreements/model.ts'

const sql = readFileSync('supabase/migrations/20261217110000_agreement_termination.sql', 'utf8')
const actions = readFileSync('features/client-agreements/server/actions.ts', 'utf8')

test('a plain status change to Terminated is refused unless a request was approved', () => {
  assert.match(sql, /new\.status = 'Terminated' and not exists/)
  assert.match(sql, /t\.status = 'approved'/)
})

test('requests are written only by the functions, never directly', () => {
  assert.match(sql, /revoke all on public\.agreement_terminations from anon, authenticated/)
  assert.match(sql, /grant select on public\.agreement_terminations to authenticated/)
  assert.doesNotMatch(sql, /grant (insert|update|delete)[^;]*agreement_terminations/)
})

test('deciding needs the Approve right and a second person after 15 January 2027', () => {
  assert.match(sql, /has_right\(v_req\.organization_id, 'agreements', 'approve'\)/)
  assert.match(sql, /current_date > date '2027-01-15'/)
})

test('the status action no longer ends an agreement', () => {
  assert.match(actions, /actionId === 'terminate'\) return \{ error:/)
  assert.ok(lifecycleActions('Active').some((action) => action.id === 'terminate'), 'the menu still offers it, and opens the request dialog')
})

test('the agreement feed shows only reference, status and dates, and only to a valid key', () => {
  const feed = readFileSync('supabase/migrations/20261217120000_agreements_feed.sql', 'utf8').replace(/^--.*$/gm, '')
  assert.match(feed, /key_hash = encode\(extensions\.digest\(coalesce\(p_key, ''\), 'sha256'\), 'hex'\)/)
  assert.match(feed, /revoked_at is null/)
  assert.doesNotMatch(feed, /monthly_retainer|implementation_fee|services|credit_rate|client_id/)
  assert.match(readFileSync('proxy.ts', 'utf8'), /'\/api\/v1\/agreements'/)
})

test('the document register: approval needs the Approve right in the database, and rows are never deleted', () => {
  const docs = readFileSync('supabase/migrations/20261217115000_agreement_documents.sql', 'utf8')
  assert.match(docs, /not public\.has_right\(new\.organization_id, 'agreements', 'approve'\)/)
  assert.match(docs, /new\.status := 'Required'/)
  assert.doesNotMatch(docs, /grant[^;]*\bdelete\b/)
  const feed = readFileSync('supabase/migrations/20261217120000_agreements_feed.sql', 'utf8')
  assert.match(feed, /'mandatory'/)
  assert.match(feed, /d\.status = 'Approved'/)
})

test('the server file exports only async functions, as a use-server file must', () => {
  for (const file of ['documents', 'termination']) {
    const source = readFileSync(`features/client-agreements/server/${file}.ts`, 'utf8')
    const values = [...source.matchAll(/^export (const|let|var|class|function(?!\*)|async function\*)\b/gm)]
    assert.deepEqual(values.map((m) => m[1]), [], `${file}.ts exports a non-async value`)
  }
})

test('room invites: the HiVE key stays on the server, the action checks the right, and the log table is insert-only', () => {
  const action = readFileSync('features/operations/actions/room-invite.ts', 'utf8')
  assert.match(action, /^'use server'/)
  assert.match(action, /rightDenied\('agreements', 'edit'\)/)
  assert.match(action, /redirect: 'error'/)
  assert.match(action, /agreement\.client_id !== onboarding\.client_id/)
  const ui = readFileSync('features/operations/components/room-access.tsx', 'utf8')
  assert.doesNotMatch(ui, /HIVE_ONBOARDING_API_KEY/)
  const sql = readFileSync('supabase/migrations/20261217125000_onboarding_room_invites.sql', 'utf8')
  assert.match(sql, /grant select, insert on public\.onboarding_room_invites/)
  assert.doesNotMatch(sql, /grant[^;]*\b(update|delete)\b/)
})

test('the feed adds client, engagement and monthly credits, and still carries no prices, discounts or services', () => {
  const sql = readFileSync('supabase/migrations/20261217130000_agreements_feed_engagement.sql', 'utf8').split('\n').filter((line) => !line.trim().startsWith('--')).join('\n')
  for (const field of ["'clientId', s.client_id", "'engagement', s.engagement", "'monthlyCredits', s.monthly_credits", "'documents'", "'terminatedOn'"]) assert.ok(sql.includes(field), field)
  for (const banned of ['monthly_retainer', 'implementation_fee', 'discount', 'credit_rate', 's.services', 'pricing_exception', 'commercial_owner'])
    assert.ok(!sql.includes(banned), `the feed must not expose ${banned}`)
  assert.match(sql, /grant execute on function public\.get_agreements_for_api_key/)
})
