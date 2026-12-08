import { notFound } from 'next/navigation'
import { isUuid } from '@/lib/utils'
import Link from 'next/link'

import { RecordTable, DetailsForm, type Field, type TableRow } from '@/features/clients/components/record-table'
import { Bars, StatCard } from '@/features/clients/components/profile-bits'
import { archiveAgreementAction, saveAgreementAction, saveTermsAction } from '@/features/clients/actions/profile-records'
import { getTerms, listAgreements, listClientOpportunities, listClientPayments, todayInSouthAfrica } from '@/features/clients/queries/client-profile-records'
import { listClientAssets } from '@/features/clients/queries/client-profile-data'
import { commercialStats } from '@/features/clients/profile-models'
import { RevenueRangeForm } from '@/features/clients/components/revenue-range-form'
import { resolveRange, revenueBuckets } from '@/features/clients/revenue-range'
import { WorkspaceSection } from '@/features/crm-workspace/components/workspace-section'
import { myRight } from '@/features/rights/server'
import { formatDate } from '@/lib/utils'

const zar = (value: number) => new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' }).format(value)
const KINDS = ['Growth partnership', 'Retainer', 'Implementation', 'Consulting', 'Service', 'Other']

export default async function Page({ params, searchParams }: { params: Promise<{ clientId: string }>; searchParams: Promise<{ range?: string; from?: string; to?: string }> }) {
  const { clientId } = await params
  if (!isUuid(clientId)) notFound()
  // Commercial figures are money: the Invoices right (and its Financial records restriction) decides who sees them.
  if (!(await myRight('invoices', 'view'))) return <p className="border border-border bg-card px-5 py-8 text-sm text-muted-foreground">You do not have permission to see this client’s commercial information. Ask an Owner or Admin.</p>
  const today = todayInSouthAfrica()
  const range = resolveRange(await searchParams, today)
  const [agreements, opportunities, terms, payments, assets, canEdit] = await Promise.all([listAgreements(clientId), listClientOpportunities(clientId), getTerms(clientId), listClientPayments(clientId, range.from, range.to), listClientAssets(clientId), myRight('invoices', 'edit')])
  const stats = commercialStats(agreements, opportunities, today)
  const buckets = revenueBuckets(payments, range)
  const received = buckets.reduce((sum, bucket) => sum + bucket.total, 0)
  const fields: Field[] = [
    { name: 'name', label: 'Agreement name', required: true }, { name: 'kind', label: 'Type', type: 'select', options: KINDS },
    { name: 'contract_value', label: 'Contract value (ZAR)', type: 'number' }, { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Active', 'Expired', 'Terminated'] },
    { name: 'starts_on', label: 'Start date', type: 'date' }, { name: 'ends_on', label: 'End date', type: 'date' },
    { name: 'document_id', label: 'Signed document (from Client Assets)', type: 'select', options: [{ value: '', label: 'No file' }, ...assets.filter((a) => a.kind === 'file').map((a) => ({ value: a.id, label: a.name }))] },
    { name: 'notes', label: 'Notes', type: 'textarea' },
  ]
  const rows: TableRow[] = agreements.map((a) => ({
    id: a.id, state: a.status,
    cells: { name: a.name, kind: a.kind, value: a.contract_value === null ? '' : zar(Number(a.contract_value)), starts_on: a.starts_on ?? '', ends_on: a.ends_on ?? '', status: a.status },
    values: { name: a.name, kind: a.kind, contract_value: a.contract_value === null ? '' : String(a.contract_value), status: a.status, starts_on: a.starts_on, ends_on: a.ends_on, document_id: a.document_id ?? '', notes: a.notes },
  }))
  const termFields: Field[] = [
    { name: 'engagement_model', label: 'Engagement model' }, { name: 'monthly_retainer', label: 'Monthly retainer (ZAR, excl. VAT)', type: 'number' },
    { name: 'implementation_fee', label: 'Once-off implementation fee (ZAR)', type: 'number' }, { name: 'billing_cycle', label: 'Billing cycle' },
    { name: 'vat_treatment', label: 'VAT treatment' }, { name: 'payment_terms', label: 'Payment terms' },
  ]
  const termValues = Object.fromEntries(Object.entries(terms ?? {}).map(([k, v]) => [k, v === null ? null : String(v)]))
  return <>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label="Contract value (active agreements)" value={stats.contractValueZar === null ? '—' : zar(stats.contractValueZar)} note="A commitment, not revenue" />
      <StatCard label={`Revenue: ${range.label}`} value={payments.length ? zar(received) : '—'} note={payments.length ? 'Payments received' : 'No payments in this period'} />
      <StatCard label="Active agreements" value={stats.activeAgreements} /><StatCard label="Open opportunities" value={stats.activeOpportunities} />
    </div>
    <RecordTable title="Agreements" description="Commercial agreements with this client." noun="agreement" addLabel="Add agreement"
      columns={[{ key: 'name', label: 'Agreement' }, { key: 'kind', label: 'Type' }, { key: 'value', label: 'Value' }, { key: 'starts_on', label: 'Start' }, { key: 'ends_on', label: 'End' }, { key: 'status', label: 'Status' }]}
      rows={rows} fields={fields} save={saveAgreementAction.bind(null, clientId)} archive={archiveAgreementAction} canEdit={canEdit} filterLabel="Status" filterOptions={['Draft', 'Active', 'Expired', 'Terminated']} empty="No agreements recorded yet." />
    <div className="grid gap-5 xl:grid-cols-2">
      <WorkspaceSection title={`Revenue: ${range.label}`} description="Payments received, by month (by year over long periods). Taken from recorded payments on this client’s invoices.">
        <RevenueRangeForm range={range} />
        {payments.length ? <Bars values={buckets.map((bucket) => bucket.total)} labels={buckets.map((bucket) => bucket.label)} titles={buckets.map((bucket) => bucket.key)} format={zar} /> : <p className="px-5 py-8 text-sm text-muted-foreground">No payments were recorded in this period.</p>}
      </WorkspaceSection>
      <WorkspaceSection title="Opportunities" description="From the sales pipeline.">
        {opportunities.length ? <ul className="divide-y divide-border">{opportunities.map((o) => <li key={o.id} className="flex flex-wrap justify-between gap-2 px-5 py-3 text-sm"><Link href={`/commercial/sales/${o.id}`} className="font-medium hover:text-brand">{o.name}</Link><span className="text-xs text-muted-foreground">{o.stage} · {zar(Number(o.expected_value))}{o.expected_close ? ` · ${formatDate(o.expected_close)}` : ''}</span></li>)}</ul> : <p className="px-5 py-4 text-sm text-muted-foreground">No opportunities for this client.</p>}
      </WorkspaceSection>
    </div>
    <DetailsForm title="Pricing and commercial terms" fields={termFields} values={termValues} save={saveTermsAction.bind(null, clientId)} canEdit={canEdit} />
  </>
}
