import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

test('the Activity tab adds and completes follow-ups through the shared follow-up actions', () => {
  const workspace = readFileSync('features/clients/components/activity-workspace.tsx', 'utf8')
  assert.match(workspace, /<FollowUpsSection parent=\{\{ kind: 'client', id: clientId \}\}/)
  assert.doesNotMatch(workspace, /Add or complete them on the Timeline/)
  const section = readFileSync('features/crm-workspace/components/follow-ups-section.tsx', 'utf8')
  assert.match(section, /addFollowUpAction/)
  assert.match(section, /setFollowUpDoneAction/)
  const page = readFileSync('app/(unison)/operations/clients/[clientId]/(profile)/activity/page.tsx', 'utf8')
  assert.match(page, /isUuid\(clientId\)/)
  assert.match(page, /teamMembers=\{workspace\.teamMembers\}/)
})
