import assert from 'node:assert/strict'
import test from 'node:test'

import { modules } from '../../config/modules.ts'
import { agreements, catalogue, clients, engagements, renewals, amendments, documents } from '../../features/client-agreements/data.ts'
import {
  DEMO_TODAY, buildAgreement, commercials, daysBetween, emptyDraft, expiryDate, firstIncompleteStep, implementationCredits,
  isUpcomingRenewal, lifecycleActions, money, nextReference, portfolioMetrics, stepErrors, toCsv,
} from '../../features/client-agreements/model.ts'

const growth = engagements.find((item) => item.id === 'growth')!

test('the standard partnership flow matches the agreed commercial structure', () => {
  const credits = implementationCredits(['bpi', 'dt', 'bi', 'bi'], catalogue)
  assert.equal(credits, 90, 'a service picked twice counts once')
  const totals = commercials({ monthlyRetainer: growth.monthlyRetainer, implementationFee: credits * 250, discount: 0, months: 12 })
  assert.equal(totals.implementation, 22500)
  assert.equal(totals.initialExcl, 47500)
  assert.equal(totals.initialVat, 7125)
  assert.equal(totals.initialIncl, 54625)
  assert.equal(totals.monthlyIncl, 28750)
  assert.equal(totals.contractedExcl, 322500)
  assert.equal(money(totals.initialIncl, true), 'R54,625.00')
})

test('a project has no recurring commitment', () => {
  const project = engagements.find((item) => item.id === 'project')!
  assert.equal(project.monthlyRetainer, null)
  assert.equal(project.monthlyCredits, null)
  assert.equal(commercials({ monthlyRetainer: null, implementationFee: 10000, discount: 0, months: 12 }).contractedExcl, 10000)
  assert.deepEqual(engagements.map((item) => item.id), ['signature', 'growth', 'private', 'reserve', 'project'], 'Project sits below HIMARK Reserve')
})

test('a term ends the day before its anniversary, including month ends', () => {
  assert.equal(expiryDate('2027-01-01', 12), '2027-12-31')
  assert.equal(expiryDate('2025-12-01', 24), '2027-11-30')
  assert.equal(expiryDate('2027-01-31', 1), '2027-02-28')
  assert.equal(expiryDate('', 12), '')
  assert.equal(daysBetween(DEMO_TODAY, '2027-02-28'), 74)
})

test('the wizard will not progress with missing or invalid information', () => {
  const draft = emptyDraft()
  assert.equal(firstIncompleteStep(draft), 1)
  Object.assign(draft, { clientId: 'kalahari', engagementId: 'growth', serviceIds: ['bpi'], startDate: '2026-01-01', template: 'x' })
  assert.match(stepErrors(draft, 5).join(' '), /past/)
  draft.startDate = '2027-01-01'
  assert.equal(firstIncompleteStep(draft), 0)
  assert.equal(stepErrors(draft, 6).length, 1, 'review must be confirmed')
})

test('submitting creates a pending agreement, never an active or signed one', () => {
  const draft = { ...emptyDraft(), clientId: 'kalahari', engagementId: 'growth' as const, serviceIds: ['bpi', 'dt', 'bi'], startDate: '2027-01-01', template: 'x' }
  const id = nextReference('HIM-AGR', agreements.map((item) => item.id))
  const created = buildAgreement(draft, growth, catalogue, clients[0], id)
  assert.equal(id, 'HIM-AGR-0248')
  assert.equal(created.status, 'Pending Internal Approval')
  assert.equal(created.signedOn, null)
  assert.equal(created.implementationFee, 22500)
  assert.equal(created.endDate, '2027-12-31')
})

test('lifecycle actions follow the proposed order and closed agreements offer none', () => {
  const path = ['Draft', 'Pending Internal Approval', 'Approved', 'Pending Client Signature', 'Signed'] as const
  assert.deepEqual(path.map((status) => lifecycleActions(status)[0].to), ['Pending Internal Approval', 'Approved', 'Pending Client Signature', 'Signed', 'Active'])
  for (const status of ['Renewed', 'Expired', 'Terminated'] as const) assert.deepEqual(lifecycleActions(status), [])
})

test('portfolio figures come from the records', () => {
  const metrics = portfolioMetrics(agreements)
  const active = agreements.filter((item) => item.status === 'Active')
  assert.equal(metrics.active, 12)
  assert.equal(metrics.slots, 16)
  assert.equal(metrics.monthlyRevenue, active.reduce((sum, item) => sum + item.monthlyRetainer!, 0))
  assert.equal(metrics.upcoming, 3)
  assert.equal(metrics.pending, 2)
})

test('the shared records agree with each other', () => {
  const ids = new Set(agreements.map((item) => item.id))
  assert.equal(ids.size, agreements.length)
  for (const item of agreements) assert.ok(clients.some((client) => client.id === item.clientId), item.id)
  for (const record of [...renewals, ...amendments, ...documents]) assert.ok(ids.has(record.agreementId), record.agreementId)
  for (const renewal of renewals) assert.ok(isUpcomingRenewal(agreements.find((item) => item.id === renewal.agreementId)!), renewal.agreementId)
})

test('a CSV export cannot smuggle a spreadsheet formula', () => {
  assert.equal(toCsv([['=1+1', 'a"b', -5]]), '"\'=1+1","a""b","-5"')
})

test('Client Agreements sits directly below Sales in the Commercial menu', () => {
  const commercial = modules.filter((item) => item.category === 'commercial').map((item) => item.id)
  assert.deepEqual(commercial, ['leads', 'acquisition', 'quotes', 'sales', 'agreements'])
})
