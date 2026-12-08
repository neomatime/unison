import { notFound } from 'next/navigation'
import { isUuid } from '@/lib/utils'
import { RecordTable, DetailsForm, type Field, type TableRow } from '@/features/clients/components/record-table'
import { StatCard } from '@/features/clients/components/profile-bits'
import { archiveDomainAction, saveDomainAction, saveInfrastructureAction } from '@/features/clients/actions/profile-records'
import { getInfrastructure, listDomains, todayInSouthAfrica } from '@/features/clients/queries/client-profile-records'
import { daysUntil, domainState, domainStats, EXPIRY_WINDOW_DAYS } from '@/features/clients/profile-models'
import { WorkspaceSection } from '@/features/crm-workspace/components/workspace-section'
import { myRight } from '@/features/rights/server'
import { formatDate } from '@/lib/utils'

const PURPOSES = ['Primary Website', 'Brand Protection', 'Email Infrastructure', 'Campaign Website', 'Future Use', 'Custom Purpose']
const FIELDS: Field[] = [
  { name: 'domain', label: 'Domain name', required: true },
  { name: 'purpose', label: 'Purpose', type: 'select', options: PURPOSES },
  { name: 'registrar', label: 'Registrar' },
  { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] },
  { name: 'expires_on', label: 'Expiry date', type: 'date' },
  { name: 'auto_renew', label: 'Auto-renew is switched on at the registrar', type: 'checkbox' },
  { name: 'notes', label: 'Notes', type: 'textarea' },
]
const INFRA: Field[] = [
  { name: 'dns_provider', label: 'DNS provider' }, { name: 'hosting_provider', label: 'Hosting provider' }, { name: 'hosting_region', label: 'Hosting region' },
  { name: 'ssl_status', label: 'SSL certificate', type: 'select', options: ['', 'Active', 'Expiring', 'Expired', 'None'] }, { name: 'ssl_expires_on', label: 'SSL expiry', type: 'date' },
  { name: 'email_provider', label: 'Email hosting provider' }, { name: 'mx_records', label: 'MX records', type: 'textarea' }, { name: 'dns_notes', label: 'Other DNS records', type: 'textarea' },
  { name: 'dashboard_url', label: 'Provider dashboard link', type: 'url' },
]

export default async function Page({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params
  if (!isUuid(clientId)) notFound()
  const today = todayInSouthAfrica()
  const [domains, infra, canEdit] = await Promise.all([listDomains(clientId), getInfrastructure(clientId), myRight('clients', 'edit')])
  const stats = domainStats(domains, today)
  const rows: TableRow[] = domains.map((d) => ({
    id: d.id, state: domainState(d, today),
    cells: { domain: d.domain, purpose: d.purpose, registrar: d.registrar ?? '', state: domainState(d, today), expires_on: d.expires_on ?? '', renew: d.auto_renew ? 'Recorded as on' : 'Off' },
    values: { domain: d.domain, purpose: d.purpose, registrar: d.registrar, status: d.status, expires_on: d.expires_on, auto_renew: d.auto_renew, notes: d.notes },
  }))
  const reminders = [
    ...domains.filter((d) => d.status === 'Active' && d.expires_on).map((d) => ({ label: `${d.domain}: renewal due`, date: d.expires_on! })),
    ...(infra?.ssl_expires_on ? [{ label: 'SSL certificate: renew', date: infra.ssl_expires_on }] : []),
  ].map((r) => ({ ...r, left: daysUntil(r.date, today)! })).filter((r) => r.left <= EXPIRY_WINDOW_DAYS).sort((a, b) => a.left - b.left)
  const dashboard = infra?.dashboard_url
  return <>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label="Total domains" value={stats.total} /><StatCard label="Active" value={stats.active} />
      <StatCard label={`Expiring (within ${EXPIRY_WINDOW_DAYS} days)`} value={stats.expiring} /><StatCard label="Expired" value={stats.expired} />
    </div>
    <RecordTable title="Domain portfolio" description="Records of the client’s domains. Nothing here buys, renews or changes a domain: renew with the registrar." noun="domain" addLabel="Add domain"
      columns={[{ key: 'domain', label: 'Domain' }, { key: 'purpose', label: 'Purpose' }, { key: 'registrar', label: 'Registrar' }, { key: 'state', label: 'Status' }, { key: 'expires_on', label: 'Expiry' }, { key: 'renew', label: 'Auto-renew' }]}
      rows={rows} fields={FIELDS} save={saveDomainAction.bind(null, clientId)} archive={archiveDomainAction} canEdit={canEdit}
      filterLabel="Status" filterOptions={['Active', 'Expiring', 'Expired', 'Inactive']} empty="No domains recorded yet." />
    <div className="grid gap-5 xl:grid-cols-2">
      <DetailsForm title="DNS and configuration" description="Never enter a registrar or hosting password here." fields={INFRA} values={infra ?? {}} save={saveInfrastructureAction.bind(null, clientId)} canEdit={canEdit} />
      <WorkspaceSection title="Domain reminders" description={`Renewals due within ${EXPIRY_WINDOW_DAYS} days, or already past.`} action={dashboard ? <a href={dashboard} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-brand hover:underline">Open provider dashboard</a> : undefined}>
        {reminders.length ? <ul className="divide-y divide-border">{reminders.map((r) => <li key={r.label} className="flex justify-between gap-3 px-5 py-3 text-sm"><span>{r.label}</span><span className="text-xs text-muted-foreground">{formatDate(r.date)} · {r.left < 0 ? `${-r.left} days overdue` : `${r.left} days`}</span></li>)}</ul> : <p className="px-5 py-4 text-sm text-muted-foreground">Nothing is due soon.</p>}
      </WorkspaceSection>
    </div>
  </>
}
