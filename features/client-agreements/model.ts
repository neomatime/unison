// Client Agreements: types and pure rules for the UI prototype. No server, database or live integration.
// Relative .ts imports so `node --test` can load this file.

/** The prototype's "today". Fixed, so days-remaining and renewal figures never drift. */
export const DEMO_TODAY = '2026-12-16'
/** The real current date (UTC), as YYYY-MM-DD. The demo date above only dates the sample records in data.ts. */
export const currentDate = () => new Date().toISOString().slice(0, 10)

export const STATUSES = [
  'Draft', 'Pending Internal Approval', 'Approved', 'Pending Client Signature', 'Signed', 'Active', 'Renewed', 'Expired', 'Terminated',
] as const
export type AgreementStatus = (typeof STATUSES)[number]

/** The plan code from LOGIC ONE (for example 'growth'), or 'project'. */
export type EngagementId = string

export type Engagement = {
  id: EngagementId
  name: string
  short: string
  description: string
  /** Null where the engagement has no recurring commitment. */
  monthlyRetainer: number | null
  monthlyCredits: number | null
  billingCycle: 'Monthly' | 'Milestone based'
  ruleVersion: string
  /** The once-off implementation fee and credits LOGIC ONE sets for this partnership. Null where it sets none. */
  implementationFee: number | null
  implementationCredits: number | null
}

/** What LOGIC ONE currently offers, as the wizard and the server use it. `revision` is LOGIC ONE's own revision of the price list. */
export type Pricing = { revision: string; engagements: Engagement[]; catalogue: CatalogueService[] }

/** `price` is a binding rand price from LOGIC ONE, or null when none is approved (projects are usually credit ranges). */
export type CatalogueService = { id: string; name: string; category: string; credits: number; description: string; owner: string; price?: number | null }

export type Client = { id: string; reference: string; name: string; industry: string; manager: string; status: string }

export type ContractedService = {
  serviceId: string
  credits: number
  status: 'In delivery' | 'Planned' | 'On hold' | 'Completed'
  startDate: string
  targetDate: string
  deliverables: { name: string; done: boolean; date: string }[]
}

export type Agreement = {
  id: string
  clientId: string
  engagementId: EngagementId
  status: AgreementStatus
  /** A separate indicator, never a lifecycle status. */
  risk: string | null
  monthlyRetainer: number | null
  monthlyCredits: number | null
  implementationFee: number
  discount: number
  creditRate: number
  startDate: string
  months: number
  endDate: string
  manager: string
  commercialOwner: string
  billingCycle: string
  paymentTerms: string
  renewalMethod: string
  noticeDays: number
  template: string
  ruleVersion: string
  services: ContractedService[]
  signedOn: string | null
  pricingException: string | null
}

export const RENEWAL_STAGES = ['Assess & prepare', 'Planning', 'Internal review', 'Client discussion', 'Finalising terms'] as const
export type RenewalStage = (typeof RENEWAL_STAGES)[number]

export type Renewal = {
  agreementId: string
  stage: RenewalStage
  owner: string
  nextAction: string
  milestones: { name: string; date: string; owner: string; status: 'Completed' | 'In progress' | 'Planned' }[]
}

export const AMENDMENT_STATUSES = ['In discussion', 'In review', 'Pending approval', 'Approved', 'Active'] as const
export type AmendmentStatus = (typeof AMENDMENT_STATUSES)[number]
export const AMENDMENT_TYPES = ['Scope Change', 'Credit Adjustment', 'Retainer Adjustment', 'Term Extension', 'Partnership Change'] as const

export type Amendment = {
  id: string
  agreementId: string
  type: (typeof AMENDMENT_TYPES)[number]
  summary: string
  requestedOn: string
  effectiveDate: string
  status: AmendmentStatus
  signature: 'Not sent' | 'Awaiting signature' | 'Signed'
  owner: string
  history: { date: string; note: string }[]
}

export const DOCUMENT_TYPES = ['Agreement', 'Schedule', 'Supporting', 'Addendum', 'Renewal'] as const
export type AgreementDocument = {
  id: string
  agreementId: string
  name: string
  type: (typeof DOCUMENT_TYPES)[number]
  version: string
  uploaded: string
  status: 'Executed' | 'Approved' | 'Verified' | 'Draft'
}

export const ACTIVITY_CATEGORIES = ['Lifecycle', 'Commercial', 'Documents', 'Renewals', 'Amendments'] as const
export type Activity = {
  id: string
  agreementId: string
  at: string
  event: string
  category: (typeof ACTIVITY_CATEGORIES)[number]
  user: string
  details: string
}

export type CreditTransaction = { agreementId: string; date: string; type: 'Allocation' | 'Consumption' | 'Purchase'; description: string; credits: number }
export type CreditMonth = { month: string; consumed: number }

export type Workstream = {
  agreementId: string
  name: string
  scope: string
  owner: string
  startDate: string
  targetDate: string
  status: 'In progress' | 'Planned' | 'Completed'
}
export type Milestone = { agreementId: string; name: string; date: string; status: 'Completed' | 'In progress' | 'Planned' }

export type Draft = {
  step: number
  clientId: string
  engagementId: EngagementId | ''
  serviceIds: string[]
  exceptionNote: string
  startDate: string
  months: number
  owner: string
  paymentTerms: string
  renewalMethod: string
  noticeDays: number
  template: string
  reviewed: boolean
}

export const VAT_RATE = 0.15
/** Only the sample agreements in data.ts carry a rate per credit. LOGIC ONE sets implementation fees itself, so new agreements store 0. */
export const CREDIT_RATE = 250
/** How many active client agreements the business is set up to carry. Illustrative. */
export const CLIENT_CAPACITY = 28
export const RENEWAL_WINDOW_DAYS = 120

// ---- money and dates ----

export function money(value: number, cents = false): string {
  const [whole, fraction] = Math.abs(value).toFixed(cents ? 2 : 0).split('.')
  return `${value < 0 ? '-' : ''}R${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${fraction ? `.${fraction}` : ''}`
}

export const vat = (value: number) => Math.round(value * VAT_RATE * 100) / 100
export const inclVat = (value: number) => Math.round((value + vat(value)) * 100) / 100

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export function formatDate(iso: string): string {
  if (!iso) return '—'
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  // Non-breaking spaces: a date never wraps inside a narrow table cell.
  return `${String(d).padStart(2, '0')}\u00a0${MONTHS[m - 1]}\u00a0${y}`
}

const utc = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) }
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

export const addDays = (date: string, days: number) => iso(utc(date) + days * 86_400_000)
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 86_400_000)

/** The last day of a term: the day before the same date `months` later (31 Jan + 1 month ends on the last day of February). */
export function expiryDate(start: string, months: number): string {
  if (!start || months < 1) return ''
  const [y, m, d] = start.split('-').map(Number)
  const lastDay = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate()
  const anniversary = Date.UTC(y, m - 1 + months, Math.min(d, lastDay))
  return iso(anniversary - (d > lastDay ? 0 : 86_400_000))
}

// ---- commercial calculations ----

export type CommercialInput = { monthlyRetainer: number | null; implementationFee: number; discount: number; months: number }

export function commercials(input: CommercialInput) {
  const retainer = input.monthlyRetainer ?? 0
  const implementation = Math.max(0, input.implementationFee - input.discount)
  const initial = retainer + implementation
  return {
    retainer,
    implementation,
    initialExcl: initial,
    initialVat: vat(initial),
    initialIncl: inclVat(initial),
    monthlyVat: vat(retainer),
    monthlyIncl: inclVat(retainer),
    retainerTotal: retainer * input.months,
    annualRetainer: retainer * Math.min(12, input.months),
    contractedExcl: retainer * input.months + implementation,
  }
}

/**
 * The once-off implementation fee, from LOGIC ONE. A partnership has one fee per tier. A project is the sum of the chosen
 * projects' approved prices; `priced` is false when any of them has none, so no price is invented for it.
 */
export function implementationFeeFor(engagement: Engagement, serviceIds: string[], catalogue: CatalogueService[]): { fee: number; priced: boolean } {
  if (engagement.monthlyRetainer !== null) return { fee: engagement.implementationFee ?? 0, priced: engagement.implementationFee !== null }
  const chosen = [...new Set(serviceIds)].map((id) => catalogue.find((service) => service.id === id))
  const priced = chosen.length > 0 && chosen.every((service) => typeof service?.price === 'number')
  return { fee: priced ? chosen.reduce((sum, service) => sum + (service?.price ?? 0), 0) : 0, priced }
}

export const implementationCredits = (serviceIds: string[], catalogue: CatalogueService[]) =>
  [...new Set(serviceIds)].reduce((sum, id) => sum + (catalogue.find((service) => service.id === id)?.credits ?? 0), 0)

// ---- portfolio ----

export const isUpcomingRenewal = (agreement: Agreement, today = currentDate()) => {
  const left = daysBetween(today, agreement.endDate)
  return agreement.status === 'Active' && left >= 0 && left <= RENEWAL_WINDOW_DAYS
}

export const isPending = (status: AgreementStatus) =>
  status === 'Pending Internal Approval' || status === 'Approved' || status === 'Pending Client Signature' || status === 'Signed'

export function portfolioMetrics(agreements: Agreement[], today = currentDate()) {
  const active = agreements.filter((agreement) => agreement.status === 'Active')
  return {
    active: active.length,
    slots: Math.max(0, CLIENT_CAPACITY - active.length),
    monthlyRevenue: active.reduce((sum, agreement) => sum + (agreement.monthlyRetainer ?? 0), 0),
    pending: agreements.filter((agreement) => isPending(agreement.status)).length,
    upcoming: agreements.filter((agreement) => isUpcomingRenewal(agreement, today)).length,
    atRisk: agreements.filter((agreement) => agreement.risk).length,
  }
}

// ---- lifecycle ----

export type LifecycleAction = { id: string; label: string; to: AgreementStatus }

/** What the prototype offers from each state. It is a display rule, not security enforcement. */
export function lifecycleActions(status: AgreementStatus): LifecycleAction[] {
  const terminate: LifecycleAction = { id: 'terminate', label: 'Terminate agreement', to: 'Terminated' }
  switch (status) {
    case 'Draft': return [{ id: 'submit', label: 'Submit for approval', to: 'Pending Internal Approval' }]
    case 'Pending Internal Approval': return [{ id: 'approve', label: 'Record internal approval', to: 'Approved' }, { id: 'return', label: 'Return to draft', to: 'Draft' }]
    case 'Approved': return [{ id: 'send', label: 'Mark as sent for signature', to: 'Pending Client Signature' }]
    case 'Pending Client Signature': return [{ id: 'sign', label: 'Mark as signed', to: 'Signed' }]
    case 'Signed': return [{ id: 'activate', label: 'Activate agreement', to: 'Active' }]
    case 'Active': return [{ id: 'renew', label: 'Mark as renewed', to: 'Renewed' }, { id: 'expire', label: 'Mark as expired', to: 'Expired' }, terminate]
    default: return []
  }
}

export const isExecuted = (status: AgreementStatus) => ['Signed', 'Active', 'Renewed', 'Expired', 'Terminated'].includes(status)

export const nextAmendmentStatus = (status: AmendmentStatus): AmendmentStatus | null =>
  AMENDMENT_STATUSES[AMENDMENT_STATUSES.indexOf(status) + 1] ?? null

// ---- wizard ----

export const WIZARD_STEPS = ['Client', 'Partnership', 'Scope of Services', 'Commercial Terms', 'Agreement Terms', 'Review & Approval'] as const

export const emptyDraft = (): Draft => ({
  step: 1,
  clientId: '',
  engagementId: '',
  serviceIds: [],
  exceptionNote: '',
  startDate: '',
  months: 12,
  owner: 'Account Management',
  paymentTerms: '30 days',
  renewalMethod: 'Review before expiry',
  noticeDays: 90,
  template: '',
  reviewed: false,
})

/** Why this step cannot be left yet. An empty list means it can. */
export function stepErrors(draft: Draft, step: number, today = currentDate(), pricing?: Pricing): string[] {
  const errors: string[] = []
  if (step === 1 && !draft.clientId) errors.push('Select a client.')
  if (step === 2 && !draft.engagementId) errors.push('Select an engagement.')
  if (step === 3 && draft.serviceIds.length === 0) errors.push('Select at least one product or service.')
  if (step === 4 && !draft.engagementId) errors.push('Select an engagement before confirming commercial terms.')
  if (step === 4 && pricing) {
    const engagement = pricing.engagements.find((item) => item.id === draft.engagementId)
    if (engagement && engagement.monthlyRetainer === null && !implementationFeeFor(engagement, draft.serviceIds, pricing.catalogue).priced && !draft.exceptionNote.trim()) {
      errors.push('The chosen projects have no approved price in LOGIC ONE. Request a pricing exception to agree one.')
    }
  }
  if (step === 5) {
    if (!draft.startDate) errors.push('Enter a commencement date.')
    else if (draft.startDate < today) errors.push('The commencement date cannot be in the past.')
    if (!draft.months) errors.push('Choose a duration.')
    if (!draft.owner) errors.push('Choose an agreement owner.')
    if (!draft.template) errors.push('Choose an agreement template.')
  }
  if (step === 6 && !draft.reviewed) errors.push('Confirm that you have reviewed the agreement details.')
  return errors
}

/** The first of steps 1–5 that is incomplete, or 0 when all are complete. */
export const firstIncompleteStep = (draft: Draft, pricing?: Pricing) => [1, 2, 3, 4, 5].find((step) => stepErrors(draft, step, currentDate(), pricing).length > 0) ?? 0

export function buildAgreement(draft: Draft, engagement: Engagement, catalogue: CatalogueService[], client: Client, id: string): Agreement {
  const endDate = expiryDate(draft.startDate, draft.months)
  return {
    id,
    clientId: client.id,
    engagementId: engagement.id,
    status: 'Pending Internal Approval',
    risk: null,
    monthlyRetainer: engagement.monthlyRetainer,
    monthlyCredits: engagement.monthlyCredits,
    implementationFee: implementationFeeFor(engagement, draft.serviceIds, catalogue).fee,
    discount: 0,
    creditRate: 0,
    startDate: draft.startDate,
    months: draft.months,
    endDate,
    manager: client.manager,
    commercialOwner: draft.owner,
    billingCycle: engagement.billingCycle,
    paymentTerms: draft.paymentTerms,
    renewalMethod: draft.renewalMethod,
    noticeDays: draft.noticeDays,
    template: draft.template,
    ruleVersion: engagement.ruleVersion,
    services: [...new Set(draft.serviceIds)].map((serviceId) => ({
      serviceId,
      credits: catalogue.find((service) => service.id === serviceId)?.credits ?? 0,
      status: 'Planned',
      startDate: draft.startDate,
      targetDate: endDate,
      deliverables: [],
    })),
    signedOn: null,
    pricingException: draft.exceptionNote.trim() || null,
  }
}

/** The next reference after the highest one in use, e.g. HIM-AGR-0248. */
export function nextReference(prefix: string, ids: string[]): string {
  const highest = Math.max(0, ...ids.map((id) => Number(id.split('-').at(-1)) || 0))
  return `${prefix}-${String(highest + 1).padStart(4, '0')}`
}

export function toCsv(rows: (string | number)[][]): string {
  // A leading = + - @ would run as a formula in a spreadsheet, so it is quoted as text.
  const cell = (value: string | number) => {
    const text = typeof value === 'string' && /^[=+\-@]/.test(value) ? `'${value}` : String(value)
    return `"${text.replaceAll('"', '""')}"`
  }
  return rows.map((row) => row.map(cell).join(',')).join('\r\n')
}
