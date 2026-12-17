// Agreement clauses and the agreement document. Pure: no database, no framework, so it is tested on its own.
// Relative .ts imports so `node --test` can load this file.
import { fillPlaceholders, type PlaceholderValues } from '../terms/placeholders.ts'
import { splitTermsLines } from '../terms/resolve-terms.ts'
import { currentVersion, saToday, type SelectableVersion } from '../terms/selection.ts'
import { formatDate, money, type Agreement } from './model.ts'

/** The values the agreement placeholders take. A value that is missing stays out, so a clause that needs it is skipped and reported. */
export function agreementPlaceholderValues(input: { agreement: Agreement; clientName: string; planName: string }): PlaceholderValues {
  const { agreement } = input
  return {
    client_name: input.clientName || null,
    agreement_reference: agreement.id,
    plan_name: input.planName || null,
    start_date: agreement.startDate ? formatDate(agreement.startDate) : null,
    end_date: agreement.endDate ? formatDate(agreement.endDate) : null,
    term_months: agreement.months ? String(agreement.months) : null,
    notice_days: Number.isFinite(agreement.noticeDays) ? String(agreement.noticeDays) : null,
    monthly_credits: agreement.monthlyCredits === null ? null : String(agreement.monthlyCredits),
    monthly_fee: agreement.monthlyRetainer === null ? null : money(agreement.monthlyRetainer),
  }
}

export type LibraryTemplate = { id: string; targetKind: string; targetKey: string | null; versions: Array<SelectableVersion & { id: string; body: string }> }
export type LibraryClause = { body: string; templateId: string; versionId: string; version: number }

const same = (text: string) => text.replace(/\s+/g, ' ').trim().toLowerCase()

/**
 * The clauses the library offers this agreement: the company wording first, then the wording for its engagement, each from the
 * version in force today. A line that needs a value the agreement does not have is left out and counted; a line already on the
 * agreement (same words) is not offered twice.
 */
export function clausesFromLibrary(input: {
  templates: LibraryTemplate[]
  engagementId: string
  values: PlaceholderValues
  existing: string[]
  today?: string
}): { clauses: LibraryClause[]; skipped: number } {
  const today = input.today ?? saToday()
  const wanted = (template: LibraryTemplate) => template.targetKind === 'company' || (template.targetKind === 'retainer' && template.targetKey === input.engagementId)
  const ordered = input.templates.filter(wanted).sort((a, b) => (a.targetKind === b.targetKind ? 0 : a.targetKind === 'company' ? -1 : 1))
  const seen = new Set(input.existing.map(same))
  const clauses: LibraryClause[] = []
  let skipped = 0
  for (const template of ordered) {
    const version = currentVersion(template.versions, today)
    if (!version) continue
    for (const line of splitTermsLines(version.body)) {
      const filled = fillPlaceholders(line, input.values)
      if (filled.missing.length > 0) { skipped += 1; continue }
      if (seen.has(same(filled.text))) continue
      seen.add(same(filled.text))
      clauses.push({ body: filled.text, templateId: template.id, versionId: version.id, version: version.version })
    }
  }
  return { clauses, skipped }
}

export type AgreementDocumentContent = {
  reference: string
  provider: string
  client: string
  plan: string
  startDate: string
  endDate: string
  months: number
  monthlyCredits: number | null
  monthlyFee: number | null
  paymentTerms: string
  noticeDays: number
  services: Array<{ name: string; credits: number }>
  clauses: string[]
  producedOn: string
}

/** What is frozen when the agreement goes out for signature. Copied by value, so later changes to the record cannot reach it. */
export function buildAgreementDocument(input: {
  agreement: Agreement
  provider: string
  clientName: string
  planName: string
  serviceName: (serviceId: string) => string
  clauses: string[]
  producedOn: string
}): AgreementDocumentContent {
  const { agreement } = input
  return {
    reference: agreement.id,
    provider: input.provider,
    client: input.clientName,
    plan: input.planName,
    startDate: agreement.startDate,
    endDate: agreement.endDate,
    months: agreement.months,
    monthlyCredits: agreement.monthlyCredits,
    monthlyFee: agreement.monthlyRetainer,
    paymentTerms: agreement.paymentTerms,
    noticeDays: agreement.noticeDays,
    services: agreement.services.map((service) => ({ name: input.serviceName(service.serviceId), credits: service.credits })),
    clauses: input.clauses.map((clause) => clause.trim()).filter((clause) => clause !== ''),
    producedOn: input.producedOn,
  }
}

/** The facts the agreement page lists above its clauses, so a reader sees what the document will carry. */
export function documentFacts(content: AgreementDocumentContent): Array<[string, string]> {
  return [
    ['Between', `${content.provider} and ${content.client}`],
    ['Partnership', content.plan],
    ['Term', `${formatDate(content.startDate)} to ${formatDate(content.endDate)} (${content.months} months)`],
    ...(content.monthlyCredits !== null ? [['Monthly credits', String(content.monthlyCredits)] as [string, string]] : []),
    ...(content.monthlyFee !== null ? [['Monthly fee', money(content.monthlyFee)] as [string, string]] : []),
    ['Payment terms', content.paymentTerms],
    ['Notice period', `${content.noticeDays} days`],
  ]
}

/** What the lifecycle shortcuts need before they run, in plain words. Empty when the agreement can go. */
export function sendBlockers(input: { clauseCount: number }): string[] {
  return input.clauseCount === 0 ? ['Add at least one clause to the agreement first.'] : []
}
