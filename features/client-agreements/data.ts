// Illustrative demonstration data only. Stands in for UNISON's client register, LOGIC ONE's definitions and HiVE's
// delivery records until backend integration. Nothing here is a real client, price or person's record.
import {
  expiryDate,
  type Activity, type Agreement, type AgreementDocument, type AgreementStatus, type Amendment, type CatalogueService, type Client,
  type ContractedService, type CreditMonth, type CreditTransaction, type Engagement, type EngagementId, type Milestone,
  type Renewal, type Workstream,
} from './model.ts'

// ---- simulated LOGIC ONE ----

export const engagements: Engagement[] = [
  { id: 'signature', name: 'Signature Partnership', short: 'Signature', description: 'A comprehensive strategic engagement.', monthlyRetainer: 60000, monthlyCredits: 240, billingCycle: 'Monthly', ruleVersion: 'LOGIC ONE demo v2', implementationFee: null, implementationCredits: null },
  { id: 'growth', name: 'Growth Partnership', short: 'Growth', description: 'An ongoing growth and operational improvement engagement.', monthlyRetainer: 25000, monthlyCredits: 100, billingCycle: 'Monthly', ruleVersion: 'LOGIC ONE demo v2', implementationFee: null, implementationCredits: null },
  { id: 'private', name: 'Private Partnership', short: 'Private', description: 'A tailored specialist engagement.', monthlyRetainer: 15000, monthlyCredits: 50, billingCycle: 'Monthly', ruleVersion: 'LOGIC ONE demo v2', implementationFee: null, implementationCredits: null },
  { id: 'reserve', name: 'Prestige Partner', short: 'Prestige', description: 'A selective access arrangement.', monthlyRetainer: 100000, monthlyCredits: 400, billingCycle: 'Monthly', ruleVersion: 'LOGIC ONE demo v2', implementationFee: null, implementationCredits: null },
  { id: 'project', name: 'Project', short: 'Project', description: 'A standalone project-based engagement.', monthlyRetainer: null, monthlyCredits: null, billingCycle: 'Milestone based', ruleVersion: 'LOGIC ONE demo v2', implementationFee: null, implementationCredits: null },
]

export const catalogue: CatalogueService[] = [
  { id: 'bpi', name: 'Business Process Improvement', category: 'Operations', credits: 30, description: 'Assess, redesign and optimise key operational processes.', owner: 'Delivery' },
  { id: 'dt', name: 'Digital Transformation', category: 'Technology', credits: 40, description: 'Business and technology modernisation initiatives.', owner: 'Delivery' },
  { id: 'bi', name: 'Business Intelligence & Reporting', category: 'Data & AI', credits: 20, description: 'Reporting, dashboards and performance analytics.', owner: 'Data & AI' },
  { id: 'cic', name: 'Corporate Identity & Communications', category: 'Marketing', credits: 15, description: 'Identity, messaging and communication assets.', owner: 'Marketing' },
  { id: 'sea', name: 'Supplier Ecosystem Assessment', category: 'Advisory', credits: 25, description: 'Review supplier capability, risk and fit.', owner: 'Advisory' },
  { id: 'wa', name: 'Workflow Automation', category: 'Technology', credits: 35, description: 'Automate and integrate critical business workflows.', owner: 'Solutions' },
  { id: 'ai', name: 'AI & Intelligence Capabilities', category: 'Data & AI', credits: 45, description: 'Enable AI-led insights and operational intelligence.', owner: 'Data & AI' },
]

export const paymentTermOptions = ['7 days', '14 days', '30 days', '60 days']
export const durationOptions = [6, 12, 24, 36]
export const noticeOptions = [30, 60, 90, 120]
export const renewalMethodOptions = ['Review before expiry', 'Mutual renewal', 'Automatic renewal', 'No renewal']
export const ownerOptions = ['Account Management', 'Commercial', 'Neo Matime', 'Lerato Maseko', 'Thando Ndlovu']
export const templatesFor = (engagement: Engagement | undefined) => {
  return engagement ? [`${engagement.name} Agreement v1.0`, 'Master Services Agreement v1.0'] : []
}

// ---- simulated client register ----

const client = (id: string, number: number, name: string, industry: string, manager = 'Account Management', status: Client['status'] = 'Active'): Client =>
  ({ id, reference: `HIM-CL-${String(number).padStart(4, '0')}`, name, industry, manager, status })

export const clients: Client[] = [
  client('kalahari', 12, 'Kalahari Industrial', 'Mining & Resources', 'Lerato Maseko'),
  client('meridian', 13, 'Meridian Resources', 'Mining & Resources'),
  client('aster', 14, 'Aster Financial', 'Financial Services'),
  client('horizon', 15, 'Horizon Logistics', 'Logistics'),
  client('greyford', 16, 'Greyford Holdings', 'Diversified', 'Neo Matime'),
  client('orion', 17, 'Orion Minerals', 'Mining & Resources', 'Thando Ndlovu'),
  client('sentinel', 18, 'Sentinel Resources', 'Mining & Resources', 'Lerato Maseko'),
  client('mapstone', 19, 'Mapstone Resources', 'Mining & Resources', 'Sibusiso Khumalo'),
  client('riverside', 20, 'Riverside Logistics', 'Logistics', 'Aphiwe Dlamini'),
  client('amanzi', 21, 'Amanzi Metals', 'Manufacturing', 'Neo Matime'),
  client('northcrest', 22, 'Northcrest Mining', 'Mining & Resources', 'Thando Ndlovu'),
  client('terravant', 23, 'Terravant Energy', 'Energy'),
  client('bluecrane', 24, 'Bluecrane Foods', 'Agriculture'),
  client('ironvale', 25, 'Ironvale Engineering', 'Manufacturing'),
  client('highveld', 26, 'Highveld Properties', 'Property'),
  client('saltpan', 27, 'Saltpan Chemicals', 'Manufacturing'),
]

// ---- agreements ----

const service = (serviceId: string, status: ContractedService['status'], startDate: string, targetDate: string): ContractedService =>
  ({ serviceId, credits: catalogue.find((item) => item.id === serviceId)!.credits, status, startDate, targetDate, deliverables: [] })

function agreement(number: number, clientId: string, engagementId: EngagementId, retainer: number, credits: number, startDate: string, months: number,
  status: AgreementStatus = 'Active', extra: Partial<Agreement> = {}): Agreement {
  const engagement = engagements.find((item) => item.id === engagementId)!
  const manager = clients.find((item) => item.id === clientId)!.manager
  const endDate = expiryDate(startDate, months)
  return {
    id: `HIM-AGR-${String(number).padStart(4, '0')}`,
    clientId, engagementId, status, risk: null,
    monthlyRetainer: retainer, monthlyCredits: credits,
    implementationFee: retainer * 3, discount: 0, creditRate: 1000,
    startDate, months, endDate, manager, commercialOwner: 'Neo Matime',
    billingCycle: 'Monthly', paymentTerms: '30 days', renewalMethod: 'Mutual renewal', noticeDays: 90,
    template: `${engagement.name} Agreement v1.0`, ruleVersion: 'LOGIC ONE demo v1',
    services: [service('bpi', 'In delivery', startDate, endDate), service('bi', 'Planned', startDate, endDate)],
    signedOn: status === 'Active' ? startDate : null, pricingException: null,
    ...extra,
  }
}

const kalahariServices: ContractedService[] = [
  { ...service('bpi', 'In delivery', '2025-12-01', '2027-04-30'), deliverables: [
    { name: 'Current state assessment', done: true, date: '2025-12-15' },
    { name: 'Process redesign (future state)', done: true, date: '2026-01-10' },
    { name: 'Implementation plan', done: true, date: '2026-01-28' },
    { name: 'Execution and change enablement', done: false, date: '2027-03-15' },
    { name: 'Benefits realisation and handover', done: false, date: '2027-04-30' },
  ] },
  service('dt', 'In delivery', '2025-12-01', '2026-11-30'),
  service('wa', 'Planned', '2027-01-10', '2027-06-30'),
  service('bi', 'Planned', '2027-01-15', '2027-03-15'),
  service('ai', 'In delivery', '2026-02-01', '2027-08-31'),
]

export const agreements: Agreement[] = [
  agreement(245, 'kalahari', 'growth', 95000, 150, '2025-12-01', 24, 'Active', { services: kalahariServices }),
  agreement(244, 'greyford', 'private', 45000, 75, '2025-11-15', 24),
  agreement(243, 'orion', 'growth', 95000, 150, '2025-03-01', 24),
  agreement(242, 'sentinel', 'signature', 180000, 300, '2024-11-01', 36),
  agreement(239, 'mapstone', 'signature', 180000, 300, '2025-04-01', 24),
  agreement(238, 'riverside', 'private', 45000, 75, '2025-04-16', 24),
  agreement(234, 'amanzi', 'growth', 95000, 150, '2024-10-01', 36, 'Active', { risk: 'Credit utilisation above 90%' }),
  agreement(229, 'northcrest', 'signature', 180000, 300, '2025-02-01', 36, 'Active', { risk: 'Delivery review overdue' }),
  agreement(226, 'terravant', 'private', 45000, 75, '2025-09-01', 24, 'Active', { risk: 'Invoice 30 days outstanding' }),
  agreement(221, 'bluecrane', 'growth', 25000, 100, '2026-02-01', 24),
  agreement(218, 'ironvale', 'growth', 25000, 100, '2026-05-01', 24),
  agreement(215, 'highveld', 'private', 15000, 50, '2026-07-01', 24),
  agreement(246, 'saltpan', 'growth', 25000, 100, '2027-02-01', 12, 'Pending Internal Approval'),
  agreement(247, 'meridian', 'private', 15000, 50, '2027-01-01', 12, 'Pending Client Signature'),
]

// ---- renewals ----

const milestones = (owner: string): Renewal['milestones'] => [
  { name: 'Internal assessment', date: '2026-12-31', owner, status: 'In progress' },
  { name: 'Client discussion', date: '2027-01-30', owner, status: 'Planned' },
  { name: 'Commercial review', date: '2027-02-28', owner: 'Commercial', status: 'Planned' },
  { name: 'Approval & signature', date: '2027-03-31', owner: 'Commercial', status: 'Planned' },
  { name: 'Renewal effective', date: '2027-05-01', owner, status: 'Planned' },
]

export const renewals: Renewal[] = [
  { agreementId: 'HIM-AGR-0243', stage: 'Client discussion', owner: 'Thando Ndlovu', nextAction: 'Confirm proposed terms', milestones: milestones('Thando Ndlovu') },
  { agreementId: 'HIM-AGR-0239', stage: 'Planning', owner: 'Sibusiso Khumalo', nextAction: 'Schedule renewal meeting', milestones: milestones('Sibusiso Khumalo') },
  { agreementId: 'HIM-AGR-0238', stage: 'Internal review', owner: 'Aphiwe Dlamini', nextAction: 'Prepare renewal proposal', milestones: milestones('Aphiwe Dlamini') },
]

// ---- amendments ----

function amendment(number: number, agreementNumber: number, type: Amendment['type'], summary: string, requestedOn: string, effectiveDate: string,
  status: Amendment['status'], signature: Amendment['signature'], owner: string): Amendment {
  return {
    id: `HIM-AMN-${String(number).padStart(4, '0')}`, agreementId: `HIM-AGR-${String(agreementNumber).padStart(4, '0')}`,
    type, summary, requestedOn, effectiveDate, status, signature, owner,
    history: [{ date: requestedOn, note: 'Amendment requested' }],
  }
}

export const amendments: Amendment[] = [
  amendment(12, 234, 'Scope Change', 'Add BI & Reporting to scope', '2026-11-02', '2027-02-01', 'Active', 'Signed', 'Neo Matime'),
  amendment(11, 243, 'Credit Adjustment', 'Increase monthly credits from 150 to 250', '2026-11-20', '2027-01-15', 'Pending approval', 'Not sent', 'Thando Ndlovu'),
  amendment(10, 238, 'Retainer Adjustment', 'Revise monthly retainer from R45,000 to R55,000', '2026-10-12', '2027-01-01', 'Active', 'Signed', 'Aphiwe Dlamini'),
  amendment(9, 244, 'Term Extension', 'Extend agreement by 12 months', '2026-10-01', '2027-11-14', 'In review', 'Not sent', 'Lerato Maseko'),
  amendment(8, 242, 'Partnership Change', 'Upgrade from Private to Signature', '2026-09-18', '2027-01-01', 'In discussion', 'Not sent', 'Sibusiso Khumalo'),
]

// ---- documents and activity ----

const document = (agreementId: string, id: string, name: string, type: AgreementDocument['type'], version: string, uploaded: string, status: AgreementDocument['status']): AgreementDocument =>
  ({ id, agreementId, name, type, version, uploaded, status })

export const documents: AgreementDocument[] = [
  document('HIM-AGR-0245', 'd1', 'Growth Partnership Agreement.pdf', 'Agreement', 'v1.0', '2025-11-28', 'Executed'),
  document('HIM-AGR-0245', 'd2', 'Schedule of Services.pdf', 'Schedule', 'v1.0', '2025-11-28', 'Approved'),
  document('HIM-AGR-0245', 'd3', 'Commercial Terms.pdf', 'Schedule', 'v1.0', '2025-11-28', 'Approved'),
  document('HIM-AGR-0245', 'd4', 'Client Onboarding Checklist.pdf', 'Supporting', 'v1.0', '2025-12-04', 'Verified'),
  document('HIM-AGR-0245', 'd5', 'Renewal Proposal.docx', 'Renewal', 'v0.1', '2026-12-15', 'Draft'),
]

const event = (n: number, at: string, text: string, category: Activity['category'], user: string, details: string, agreementId = 'HIM-AGR-0245'): Activity =>
  ({ id: `a${n}`, agreementId, at, event: text, category, user, details })

export const activity: Activity[] = [
  event(1, '2026-12-15T14:20', 'Renewal proposal uploaded', 'Documents', 'Account Management', 'Renewal Proposal.docx v0.1'),
  event(2, '2026-12-15T10:05', 'Internal assessment started', 'Renewals', 'Account Management', 'Renewal plan'),
  event(3, '2026-12-12T09:30', 'Renewal stage updated', 'Renewals', 'Account Management', 'Planning → Internal review'),
  event(4, '2026-12-01T11:00', 'Renewal plan created', 'Renewals', 'Account Management', 'Initial plan'),
  event(5, '2025-12-04T09:15', 'Onboarding checklist verified', 'Documents', 'Operations', 'Checklist v1.0'),
  event(6, '2025-12-02T10:30', 'Delivery projects linked', 'Lifecycle', 'Lerato Maseko', 'Simulated HiVE records'),
  event(7, '2025-12-01T08:00', 'Agreement activated', 'Lifecycle', 'System', 'Signed → Active'),
  event(8, '2025-11-28T14:40', 'Agreement executed', 'Lifecycle', 'Commercial', 'Version 1.0'),
  event(9, '2025-11-21T10:20', 'Draft updated', 'Commercial', 'Commercial', 'Version 0.2'),
]

// ---- simulated HiVE: credit consumption and delivery ----

export const creditTransactions: CreditTransaction[] = [
  { agreementId: 'HIM-AGR-0245', date: '2026-12-01', type: 'Allocation', description: 'Monthly credit allocation (Dec 2026)', credits: 150 },
  { agreementId: 'HIM-AGR-0245', date: '2026-12-05', type: 'Consumption', description: 'Process automation – Sprint 3', credits: -40 },
  { agreementId: 'HIM-AGR-0245', date: '2026-12-09', type: 'Consumption', description: 'Reporting & dashboard configuration', credits: -28 },
  { agreementId: 'HIM-AGR-0245', date: '2026-12-14', type: 'Consumption', description: 'Workflow integration', credits: -30 },
]

/** Earlier months' recurring consumption. The current month comes from the transactions. */
export const creditHistory: Record<string, CreditMonth[]> = {
  'HIM-AGR-0245': [{ month: 'Jul', consumed: 82 }, { month: 'Aug', consumed: 105 }, { month: 'Sep', consumed: 114 }, { month: 'Oct', consumed: 96 }, { month: 'Nov', consumed: 121 }],
}

export const workstreams: Workstream[] = [
  { agreementId: 'HIM-AGR-0245', name: 'BPI – Operations Review', scope: 'Process optimisation', owner: 'Delivery', startDate: '2025-12-01', targetDate: '2027-01-20', status: 'In progress' },
  { agreementId: 'HIM-AGR-0245', name: 'Automation – Phase 1', scope: 'Workflow automation', owner: 'Solutions', startDate: '2025-12-05', targetDate: '2027-02-28', status: 'In progress' },
  { agreementId: 'HIM-AGR-0245', name: 'Reporting & BI Setup', scope: 'Dashboards & reporting', owner: 'Data & AI', startDate: '2027-01-10', targetDate: '2027-03-15', status: 'Planned' },
  { agreementId: 'HIM-AGR-0245', name: 'Digital Transformation', scope: 'Platform modernisation', owner: 'Delivery', startDate: '2025-12-01', targetDate: '2026-11-30', status: 'Completed' },
]

export const deliveryMilestones: Milestone[] = [
  { agreementId: 'HIM-AGR-0245', name: 'Project Initiation & Mobilisation', date: '2025-12-01', status: 'Completed' },
  { agreementId: 'HIM-AGR-0245', name: 'Current State Assessment', date: '2026-01-15', status: 'Completed' },
  { agreementId: 'HIM-AGR-0245', name: 'Solution Design & Configuration', date: '2027-02-28', status: 'In progress' },
  { agreementId: 'HIM-AGR-0245', name: 'Pilot & User Acceptance', date: '2027-03-15', status: 'Planned' },
  { agreementId: 'HIM-AGR-0245', name: 'Full Deployment', date: '2027-04-30', status: 'Planned' },
]
