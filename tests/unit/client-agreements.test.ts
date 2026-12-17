import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { modules } from '../../config/modules.ts'
import { agreements, catalogue, clients, engagements, renewals, amendments, documents } from '../../features/client-agreements/data.ts'
import { pricingFromOfferings } from '../../features/client-agreements/logic-one.ts'
import { agreementFromRow, clientFromRow, rowFromAgreement } from '../../features/client-agreements/rows.ts'
import {
  DEMO_TODAY, buildAgreement, commercials, daysBetween, emptyDraft, expiryDate, firstIncompleteStep, implementationCredits,
  implementationFeeFor, isUpcomingRenewal, lifecycleActions, money, nextReference, portfolioMetrics, stepErrors, toCsv,
} from '../../features/client-agreements/model.ts'

const growth = engagements.find((item) => item.id === 'growth')!

// A LOGIC ONE price list, in the shape of its offerings feed. Values are test figures, not real prices.
const offer = (key: string, kind: string, name: string, amount: number | null, credits: Record<string, unknown> | null, status = 'active') => ({
  key, kind, name, status, description: null,
  price: { model: amount === null ? 'credit_range' : 'fixed', currency: amount === null ? null : 'ZAR', amount, billingPeriod: kind === 'retainer' ? 'month' : amount === null ? null : 'once', binding: amount !== null },
  credits,
})
const feed = [
  offer('retainer:growth', 'retainer', 'Growth', 30000, { amount: 120, unit: 'month' }),
  offer('retainer_implementation:growth', 'retainer_implementation', 'Growth implementation', 18000, { amount: 60, unit: 'once' }),
  offer('retainer:signature', 'retainer', 'Signature', 70000, { amount: 280, unit: 'month' }),
  offer('retainer:legacy', 'retainer', 'Legacy', 5000, { amount: 10, unit: 'month' }, 'archived'),
  offer('project:digital-presence', 'project', 'Digital Presence', null, { minimum: 15, maximum: 150, unit: 'project' }),
  offer('project:brand-refresh', 'project', 'Brand Refresh', 12000, { minimum: 20, maximum: 20, unit: 'project' }),
]
const priced = pricingFromOfferings(feed as never, 'rev1')

test('LOGIC ONE supplies the partnerships, their implementation fee and the project catalogue', () => {
  assert.deepEqual(priced.engagements.map((item) => item.id), ['signature', 'growth', 'project'], 'tiers in order, archived ones left out, Project last')
  const tier = priced.engagements.find((item) => item.id === 'growth')!
  assert.equal(tier.monthlyRetainer, 30000)
  assert.equal(tier.monthlyCredits, 120)
  assert.equal(tier.implementationFee, 18000)
  assert.equal(tier.implementationCredits, 60)
  assert.equal(tier.ruleVersion, 'LOGIC ONE rev1')
  assert.equal(priced.engagements.find((item) => item.id === 'signature')!.implementationFee, null, 'no implementation offering means no fee is invented')
  assert.deepEqual(priced.catalogue.map((item) => [item.id, item.price]), [['project:digital-presence', null], ['project:brand-refresh', 12000]])
})

test('an implementation fee is never worked out from credits', () => {
  const tier = priced.engagements.find((item) => item.id === 'growth')!
  assert.deepEqual(implementationFeeFor(tier, ['project:brand-refresh'], priced.catalogue), { fee: 18000, priced: true }, 'a partnership has one LOGIC ONE fee')
  const project = priced.engagements.find((item) => item.id === 'project')!
  assert.deepEqual(implementationFeeFor(project, ['project:brand-refresh'], priced.catalogue), { fee: 12000, priced: true })
  assert.deepEqual(implementationFeeFor(project, ['project:brand-refresh', 'project:digital-presence'], priced.catalogue), { fee: 0, priced: false }, 'one unpriced project leaves the whole fee unpriced')
  const draft = { ...emptyDraft(), clientId: 'c', engagementId: 'project', serviceIds: ['project:digital-presence'], startDate: '2027-01-01', template: 'x', owner: 'Account Management', paymentTerms: '30 days', renewalMethod: 'No renewal' }
  assert.match(stepErrors(draft, 4, DEMO_TODAY, priced).join(' '), /no approved price/)
  assert.equal(stepErrors({ ...draft, exceptionNote: 'Agreed with the client' }, 4, DEMO_TODAY, priced).length, 0, 'a recorded pricing exception lets it proceed')
})

test('the standard partnership flow matches the agreed commercial structure', () => {
  const credits = implementationCredits(['bpi', 'dt', 'bi', 'bi'], catalogue)
  assert.equal(credits, 90, 'a service picked twice counts once')
  const totals = commercials({ monthlyRetainer: growth.monthlyRetainer, implementationFee: 22500, discount: 0, months: 12 })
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
  assert.match(stepErrors(draft, 5, DEMO_TODAY).join(' '), /past/)
  draft.startDate = '2027-01-01'
  assert.equal(firstIncompleteStep(draft), 0)
  assert.equal(stepErrors(draft, 6).length, 1, 'review must be confirmed')
})

test('submitting creates a pending agreement, never an active or signed one', () => {
  const tier = priced.engagements.find((item) => item.id === 'growth')!
  const draft = { ...emptyDraft(), clientId: 'kalahari', engagementId: 'growth', serviceIds: ['project:brand-refresh'], startDate: '2027-01-01', template: 'x' }
  const id = nextReference('HIM-AGR', agreements.map((item) => item.id))
  const created = buildAgreement(draft, tier, priced.catalogue, clients[0], id)
  assert.equal(id, 'HIM-AGR-0248')
  assert.equal(created.status, 'Pending Internal Approval')
  assert.equal(created.signedOn, null)
  assert.equal(created.implementationFee, 18000)
  assert.equal(created.monthlyRetainer, 30000)
  assert.equal(created.endDate, '2027-12-31')
})

test('lifecycle actions follow the proposed order and closed agreements offer none', () => {
  const path = ['Draft', 'Pending Internal Approval', 'Approved', 'Pending Client Signature', 'Signed'] as const
  assert.deepEqual(path.map((status) => lifecycleActions(status)[0].to), ['Pending Internal Approval', 'Approved', 'Pending Client Signature', 'Signed', 'Active'])
  for (const status of ['Renewed', 'Expired', 'Terminated'] as const) assert.deepEqual(lifecycleActions(status), [])
})

test('portfolio figures come from the records', () => {
  const metrics = portfolioMetrics(agreements, DEMO_TODAY)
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
  for (const renewal of renewals) assert.ok(isUpcomingRenewal(agreements.find((item) => item.id === renewal.agreementId)!, DEMO_TODAY), renewal.agreementId)
})

test('a CSV export cannot smuggle a spreadsheet formula', () => {
  assert.equal(toCsv([['=1+1', 'a"b', -5]]), '"\'=1+1","a""b","-5"')
})

test('Agreements sits directly below Sales in the Commercial menu', () => {
  const commercial = modules.filter((item) => item.category === 'commercial').map((item) => item.id)
  assert.deepEqual(commercial, ['leads', 'acquisition', 'quotes', 'sales', 'agreements'])
})

test('an agreement survives the trip to and from a database row', () => {
  const original = agreements.find((item) => item.id === 'HIM-AGR-0245')!
  const row = { ...rowFromAgreement(original, 'org-1'), reference: original.id, monthly_retainer: '95000.00', implementation_fee: '285000.00', discount: '0.00', credit_rate: String(original.creditRate), signed_on: original.signedOn }
  assert.deepEqual(agreementFromRow(row as never), { ...original, risk: null })
  const project = agreements.find((item) => item.engagementId === 'project') ?? { ...original, engagementId: 'project' as const, monthlyRetainer: null, monthlyCredits: null }
  const back = agreementFromRow({ ...rowFromAgreement(project, 'org-1'), reference: 'HIM-AGR-0001' } as never)
  assert.equal(back.monthlyRetainer, null, 'a project keeps no retainer')
  assert.equal(back.monthlyCredits, null)
})

test('a real client is shown without a made-up number or manager', () => {
  const client = clientFromRow({ id: 'a1b2c3d4-0000-0000-0000-000000000000', name: 'Acme', industry: null, status: 'Active', owner_id: null }, null)
  assert.equal(client.reference, 'CL-A1B2C3D4')
  assert.equal(client.industry, 'Not recorded')
  assert.equal(client.manager, 'Unassigned')
})

test('the agreements table is tenant-isolated, rights-gated, audited and cannot be created as signed', () => {
  const sql = readFileSync('supabase/migrations/20261217100000_agreements.sql', 'utf8')
  assert.match(sql, /alter table public\.agreements enable row level security/)
  for (const action of ['view', 'create']) assert.match(sql, new RegExp(`has_right\\(organization_id, 'agreements', '${action}'\\)`))
  assert.match(sql, /foreign key \(client_id, organization_id\) references public\.clients/)
  assert.match(sql, /revoke all on public\.agreements from anon/)
  assert.doesNotMatch(sql, /grant [^;]*delete[^;]* on public\.agreements/)
  assert.match(sql, /record_audit_event/)
  assert.match(sql, /A signed agreement cannot be edited/)
  assert.match(sql, /Recording an approval needs the Approve right/)
  assert.match(sql, /starts as Draft or Pending Internal Approval/)
})

test('saving and status changes check the right on the server and never trust browser amounts', () => {
  const actions = readFileSync('features/client-agreements/server/actions.ts', 'utf8')
  assert.match(actions, /rightDenied\('agreements', 'create'\)/)
  assert.match(actions, /rightDenied\('agreements', actionId === 'approve' \? 'approve' : 'edit'\)/)
  assert.match(actions, /buildAgreement\(draft, engagement, catalogue/)
  assert.match(actions, /loadPricing\(\)/, 'prices are read from LOGIC ONE on the server')
  assert.doesNotMatch(actions, /from '\.\.\/data'.*\b(engagements|catalogue)\b/, 'no prices from the app')
  assert.doesNotMatch(actions, /input\.(implementationFee|monthlyRetainer|discount|status)/)
  assert.match(readFileSync('app/(unison)/commercial/agreements/layout.tsx', 'utf8'), /requireViewOrRedirect\('agreements'\)/)
})
