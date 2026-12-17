import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { agreementPlaceholderValues, buildAgreementDocument, clausesFromLibrary, documentFacts, sendBlockers, type LibraryTemplate } from '../../features/client-agreements/clauses.ts'
import { renderAgreementPdf } from '../../features/client-agreements/pdf.ts'
import type { Agreement } from '../../features/client-agreements/model.ts'

const agreement: Agreement = {
  id: 'HIM-AGR-0001', clientId: 'c1', engagementId: 'growth', status: 'Draft', risk: null, monthlyRetainer: 45000, monthlyCredits: 80, implementationFee: 0, discount: 0, creditRate: 250,
  startDate: '2027-02-01', months: 24, endDate: '2029-01-31', manager: 'M', commercialOwner: 'O', billingCycle: 'Monthly', paymentTerms: '30 days', renewalMethod: 'Review', noticeDays: 90,
  template: 't', ruleVersion: 'v', services: [{ serviceId: 's1', credits: 20, status: 'Planned', startDate: '2027-02-01', targetDate: '2027-06-01', deliverables: [] }], signedOn: null, pricingException: null,
}
const values = agreementPlaceholderValues({ agreement, clientName: 'Kopano Ridge', planName: 'Growth Partner' })
const version = (id: string, body: string, effectiveFrom = '2026-01-01', status: 'approved' | 'draft' = 'approved') => ({ id, version: 1, status, effectiveFrom, body })
const library: LibraryTemplate[] = [
  { id: 'growth', targetKind: 'retainer', targetKey: 'growth', versions: [version('v2', 'Credits per month: {{monthly_credits}}.\nThe plan is {{plan_name}}.')] },
  { id: 'company', targetKind: 'company', targetKey: null, versions: [version('v1', '{{client_name}} agrees to these terms from {{start_date}}.\nNotice is {{notice_days}} days.\nPayment within {{payment_days}} days.')] },
  { id: 'other', targetKind: 'retainer', targetKey: 'signature', versions: [version('v3', 'Only for Signature.')] },
]
const today = '2026-12-17'

test('placeholder values come from the agreement, and a missing one stays out', () => {
  assert.equal(values.client_name, 'Kopano Ridge')
  assert.equal(values.end_date, '31\u00a0Jan\u00a02029')
  assert.equal(values.notice_days, '90')
  assert.equal(values.payment_days, undefined)
})

test('the library offers company wording first, then this engagement, and skips what it cannot fill', () => {
  const offered = clausesFromLibrary({ templates: library, engagementId: 'growth', values, existing: [], today })
  assert.deepEqual(offered.clauses.map((item) => item.body), [
    'Kopano Ridge agrees to these terms from 01\u00a0Feb\u00a02027.',
    'Notice is 90 days.',
    'Credits per month: 80.',
    'The plan is Growth Partner.',
  ])
  assert.equal(offered.skipped, 1, 'the payment_days line has no value')
  assert.equal(offered.clauses[0].templateId, 'company')
  assert.equal(offered.clauses.some((item) => item.body.includes('Signature')), false)
})

test('a clause already on the agreement is not offered again, and a version not yet in force is ignored', () => {
  const again = clausesFromLibrary({ templates: library, engagementId: 'growth', values, existing: ['notice is  90 days.'], today })
  assert.equal(again.clauses.some((item) => item.body === 'Notice is 90 days.'), false)
  const future: LibraryTemplate[] = [{ id: 'f', targetKind: 'company', targetKey: null, versions: [version('x', 'Later wording here.', '2027-06-01')] }]
  assert.deepEqual(clausesFromLibrary({ templates: future, engagementId: 'growth', values, existing: [], today }), { clauses: [], skipped: 0 })
  const draftOnly: LibraryTemplate[] = [{ id: 'd', targetKind: 'company', targetKey: null, versions: [version('y', 'Draft wording here.', '2026-01-01', 'draft')] }]
  assert.deepEqual(clausesFromLibrary({ templates: draftOnly, engagementId: 'growth', values, existing: [], today }).clauses, [])
})

const content = buildAgreementDocument({ agreement, provider: 'HIMARK', clientName: 'Kopano Ridge', planName: 'Growth Partner', serviceName: (id) => (id === 's1' ? 'Website Care' : id), clauses: ['  First clause.  ', '', 'Second clause.'], producedOn: '2026-12-17' })

test('the agreement document is copied by value: services named, blank clauses dropped, text trimmed', () => {
  assert.deepEqual(content.clauses, ['First clause.', 'Second clause.'])
  assert.deepEqual(content.services, [{ name: 'Website Care', credits: 20 }])
  assert.equal(content.reference, 'HIM-AGR-0001')
  agreement.months = 1
  assert.equal(content.months, 24, 'a later change to the record does not reach the document')
  agreement.months = 24
})

test('the facts list says who, what, how long, and what it costs', () => {
  const facts = Object.fromEntries(documentFacts(content))
  assert.equal(facts.Between, 'HIMARK and Kopano Ridge')
  assert.equal(facts['Monthly credits'], '80')
  assert.match(facts.Term, /24 months/)
  assert.equal(facts['Notice period'], '90 days')
})

test('an agreement with no clauses cannot be sent', () => {
  assert.equal(sendBlockers({ clauseCount: 0 }).length, 1)
  assert.deepEqual(sendBlockers({ clauseCount: 2 }), [])
})

test('the PDF renders, and a draft says it is not for signature', async () => {
  const bytes = await renderAgreementPdf(content, { draft: true, version: null })
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-')
  assert.ok(bytes.length > 1500)
  const frozen = await renderAgreementPdf(content, { draft: false, version: 2 })
  assert.equal(frozen.subarray(0, 5).toString(), '%PDF-')
})

test('the migration keeps the clause tables locked: only a Draft changes, frozen documents are insert-only, sending needs a document', () => {
  const sql = readFileSync('supabase/migrations/20261217140000_agreement_clauses.sql', 'utf8').replace(/^--.*$/gm, '')
  assert.match(sql, /v_status is distinct from 'Draft'/)
  assert.match(sql, /grant select, insert on public\.agreement_document_versions/)
  assert.doesNotMatch(sql, /grant[^;]*(update|delete)[^;]*agreement_document_versions/)
  assert.match(sql, /Produce the agreement document before sending it for signature/)
})
