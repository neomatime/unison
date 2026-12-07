import assert from 'node:assert/strict'
import test from 'node:test'

import { mapWebsiteEnquiry, websiteEnquirySchema } from '../../lib/integrations/website-enquiries.ts'
import { HIMARK_ORGANIZATION_ID } from '../../lib/integrations/website-leads.ts'

const payload = {
  deliveryId: 'b'.repeat(64),
  submittedAt: '2026-12-08T10:00:00.000Z',
  category: 'Growth Partnerships',
  firstName: 'Test',
  lastName: 'Person',
  email: 'test@example.com',
  phone: '',
  organisation: 'Example Pty Ltd',
  objectives: 'We want to discuss growth objectives.',
  privacyNoticeVersion: 'draft-0',
}

test('website enquiry maps to a New website lead without qualification data', () => {
  const row = mapWebsiteEnquiry(websiteEnquirySchema.parse(payload))
  assert.equal(row.organization_id, HIMARK_ORGANIZATION_ID)
  assert.equal(row.source, 'Website')
  assert.equal(row.status, 'New')
  assert.equal(row.contact_phone, null)
  assert.equal(row.website_submission_key, payload.deliveryId)
  assert.equal(row.qualification_outcome, undefined)
  assert.equal(row.qualification_score, undefined)
})

test('website enquiry schema rejects unknown fields and bad delivery ids', () => {
  assert.equal(websiteEnquirySchema.safeParse({ ...payload, extra: 1 }).success, false)
  assert.equal(websiteEnquirySchema.safeParse({ ...payload, deliveryId: 'x' }).success, false)
})
