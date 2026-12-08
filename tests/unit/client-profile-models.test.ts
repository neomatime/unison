import assert from 'node:assert/strict'
import test from 'node:test'

import { activityCounts, activityGroup, filterActivities, groupByDay } from '../../features/clients/activity-model.ts'
import { activeClientTab, CLIENT_TABS } from '../../features/clients/profile-tabs.ts'
import { commercialStats, complianceState, complianceStats, domainState, domainStats, revenueByMonth } from '../../features/clients/profile-models.ts'

const TODAY = '2026-12-08'

test('the client profile has exactly the eight approved tabs, in order, and none of the removed ones', () => {
  assert.deepEqual(CLIENT_TABS.map((tab) => tab.label), ['Timeline', 'Overview', 'Contacts', 'Client Assets', 'Domains', 'Legal & Compliance', 'Commercial', 'Activity'])
  const id = '11111111-1111-1111-1111-111111111111'
  assert.equal(activeClientTab(`/operations/clients/${id}`, id), 'timeline')
  assert.equal(activeClientTab(`/operations/clients/${id}/legal`, id), 'legal')
  assert.equal(activeClientTab(`/operations/clients/${id}/edit`, id), null)
})

test('domain states and counts come from the stored dates', () => {
  assert.equal(domainState({ status: 'Active', expires_on: '2026-12-07' }, TODAY), 'Expired')
  assert.equal(domainState({ status: 'Active', expires_on: '2027-03-08' }, TODAY), 'Expiring')
  assert.equal(domainState({ status: 'Active', expires_on: '2027-03-09' }, TODAY), 'Active')
  assert.equal(domainState({ status: 'Inactive', expires_on: null }, TODAY), 'Inactive')
  assert.deepEqual(domainStats([{ status: 'Active', expires_on: '2027-01-01' }, { status: 'Active', expires_on: '2025-01-01' }, { status: 'Active', expires_on: null }], TODAY), { total: 3, active: 2, expiring: 1, expired: 1 })
})

test('an unverified or lapsed record is never counted as compliant', () => {
  assert.equal(complianceState({ status: 'Unverified', expires_on: null }, TODAY), 'Unverified')
  assert.equal(complianceState({ status: 'Verified', expires_on: '2026-01-01' }, TODAY), 'Non-compliant')
  assert.equal(complianceState({ status: 'Verified', expires_on: '2027-01-01' }, TODAY), 'Expiring')
  assert.equal(complianceState({ status: 'Verified', expires_on: null }, TODAY), 'Compliant')
  const stats = complianceStats([{ status: 'Verified', expires_on: null }, { status: 'Unverified', expires_on: null }, { status: 'Not applicable', expires_on: null }], TODAY)
  assert.equal(stats.percent, 50, 'not-applicable records are left out of the percentage')
  assert.equal(complianceStats([], TODAY).percent, null)
})

test('commercial figures: contract value is not revenue, and nothing is invented', () => {
  const agreements = [
    { status: 'Active', starts_on: '2026-01-01', ends_on: null, contract_value: 1000, currency: 'ZAR' },
    { status: 'Active', starts_on: '2027-01-01', ends_on: null, contract_value: 500, currency: 'ZAR' },
    { status: 'Draft', starts_on: null, ends_on: null, contract_value: 900, currency: 'ZAR' },
  ]
  assert.deepEqual(commercialStats(agreements, [{ stage: 'Proposal' }, { stage: 'Won' }], TODAY), { activeAgreements: 1, contractValueZar: 1000, activeOpportunities: 1 })
  assert.equal(commercialStats([], [], TODAY).contractValueZar, null)
  assert.equal(revenueByMonth([{ paid_on: '2026-03-02', amount: 10 }, { paid_on: '2025-03-02', amount: 99 }], 2026)[2]!.total, 10)
})

test('activity is grouped for the filters and by South African day, with the same rows the Timeline reads', () => {
  assert.equal(activityGroup('quote.emailed'), 'emails')
  assert.equal(activityGroup('quote.sent'), 'documents')
  assert.equal(activityGroup('opportunity.stage_changed'), 'system')
  const rows = [{ kind: 'call', occurredAt: '2026-12-01T10:00:00Z' }, { kind: 'meeting', occurredAt: '2026-12-01T09:00:00Z' }, { kind: 'quote.emailed', occurredAt: '2026-10-01T09:00:00Z' }]
  assert.equal(activityCounts(rows).meetingsAndCalls, 2)
  assert.equal(filterActivities(rows, 'emails').length, 1)
  assert.equal(filterActivities(rows, 'all', { sinceDays: 30, now: Date.parse('2026-12-08T00:00:00Z') }).length, 2)
  assert.equal(groupByDay(rows).length, 2)
  assert.equal(groupByDay([{ kind: 'note', occurredAt: '2026-12-01T22:30:00Z' }])[0]!.day, '2026-12-02', 'an evening entry belongs to the next South African day')
})
