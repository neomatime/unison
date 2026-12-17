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
