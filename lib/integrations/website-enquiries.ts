import { z } from 'zod'

import type { Database } from '@/types/database'

import { HIMARK_ORGANIZATION_ID } from './website-leads.ts'

// The rebuilt HIMARK website's contact form. It collects only these fields, so the
// lead lands as New and is reviewed by a person; no qualification data is invented.
// Signing and verification reuse createWebsiteLeadSignature / verifyWebsiteLeadSignature.
export const websiteEnquirySchema = z.strictObject({
  deliveryId: z.string().regex(/^[0-9a-f]{64}$/),
  submittedAt: z.iso.datetime({ offset: true }),
  category: z.string().trim().min(1).max(60),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.email().max(254),
  phone: z.string().trim().max(40),
  organisation: z.string().trim().min(1).max(180),
  objectives: z.string().trim().min(1).max(3000),
  privacyNoticeVersion: z.string().trim().min(1).max(32),
})

export type WebsiteEnquiryPayload = z.infer<typeof websiteEnquirySchema>
export type EnquiryLeadInsert = Database['public']['Tables']['leads']['Insert']

export function mapWebsiteEnquiry(payload: WebsiteEnquiryPayload): EnquiryLeadInsert {
  return {
    organization_id: HIMARK_ORGANIZATION_ID,
    company_name: payload.organisation,
    contact_name: `${payload.firstName} ${payload.lastName}`,
    contact_email: payload.email,
    contact_phone: payload.phone || null,
    source: 'Website',
    status: 'New',
    last_activity_at: payload.submittedAt,
    website_submission_key: payload.deliveryId,
    website_submitted_at: payload.submittedAt,
    primary_challenge: payload.objectives,
    engagement_type: payload.category,
    notes: `Submitted through the rebuilt HIMARK website contact form (category: ${payload.category}; privacy notice ${payload.privacyNoticeVersion}). No qualification data was collected.`,
  }
}
