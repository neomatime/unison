import 'server-only'

import { currentDate } from '../model'
import { agreementFromRow, type AgreementRow } from '../rows'
import { buildAgreementDocument, type AgreementDocumentContent } from '../clauses'
import { loadPricing } from './pricing'

/** The agreement document as it reads right now: the saved record, the company's name and the clauses in order. */
export async function currentAgreementDocument(input: { db: any; organization: { id: string; name: string }; row: AgreementRow & { id: string } }): Promise<AgreementDocumentContent> {
  const { db, organization, row } = input
  const [clauses, company, client, pricing] = await Promise.all([
    db.from('agreement_clauses').select('body').eq('organization_id', organization.id).eq('agreement_id', row.id).order('position'),
    db.from('organization_settings').select('legal_name').eq('organization_id', organization.id).maybeSingle(),
    db.from('clients').select('name').eq('organization_id', organization.id).eq('id', row.client_id).maybeSingle(),
    loadPricing(),
  ])
  const agreement = agreementFromRow(row)
  return buildAgreementDocument({
    agreement,
    provider: company.data?.legal_name || organization.name,
    clientName: client.data?.name ?? '',
    planName: pricing.pricing?.engagements.find((item) => item.id === agreement.engagementId)?.name ?? agreement.engagementId,
    serviceName: (serviceId) => pricing.pricing?.catalogue.find((item) => item.id === serviceId)?.name ?? serviceId,
    clauses: (clauses.data ?? []).map((item: { body: string }) => item.body),
    producedOn: currentDate(),
  })
}
