import { NextResponse } from 'next/server'

import { currentAgreementDocument } from '@/features/client-agreements/server/agreement-document'
import { renderAgreementPdf } from '@/features/client-agreements/pdf'
import type { AgreementDocumentContent } from '@/features/client-agreements/clauses'
import type { AgreementRow } from '@/features/client-agreements/rows'
import { writeContext } from '@/features/crm-workspace/server-context'
import { myRight } from '@/features/rights/server'
import { NotAuthenticatedError } from '@/lib/auth/errors'

export const runtime = 'nodejs'

const REFERENCE = /^HIM-AGR-\d{4,}$/
const COLUMNS = 'id, status, reference, client_id, engagement, monthly_retainer, monthly_credits, implementation_fee, discount, credit_rate, start_date, months, end_date, manager, commercial_owner, billing_cycle, payment_terms, renewal_method, notice_days, template, rule_version, services, pricing_exception, signed_on'

/** The agreement document: the frozen copy once it has gone out for signature, otherwise a draft marked not for signature. */
export async function GET(_request: Request, { params }: { params: Promise<{ agreementId: string }> }) {
  const { agreementId } = await params
  if (!REFERENCE.test(agreementId)) return NextResponse.json({ message: 'That agreement was not found.' }, { status: 404 })
  let context: Awaited<ReturnType<typeof writeContext>>
  try {
    context = await writeContext()
  } catch (error) {
    if (error instanceof NotAuthenticatedError) return NextResponse.json({ message: 'Sign in to download this document.' }, { status: 401 })
    throw error
  }
  if (!(await myRight('agreements', 'view'))) return NextResponse.json({ message: 'That agreement was not found.' }, { status: 404 })
  const { organization, db } = context
  const { data: row } = await db.from('agreements').select(COLUMNS).eq('organization_id', organization.id).eq('reference', agreementId).is('archived_at', null).maybeSingle()
  if (!row) return NextResponse.json({ message: 'That agreement was not found.' }, { status: 404 })
  const { data: frozen } = await db.from('agreement_document_versions').select('version, content').eq('organization_id', organization.id).eq('agreement_id', row.id).order('version', { ascending: false }).limit(1)
  const latest = frozen?.[0] as { version: number; content: AgreementDocumentContent } | undefined
  const content = latest?.content ?? (await currentAgreementDocument({ db, organization, row: row as AgreementRow & { id: string } }))
  if (!content.clauses.length) return NextResponse.json({ message: 'Add at least one clause before making the document.' }, { status: 409 })
  const bytes = await renderAgreementPdf(content, { draft: !latest, version: latest?.version ?? null })
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${agreementId}${latest ? `-v${latest.version}` : '-draft'}.pdf"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
