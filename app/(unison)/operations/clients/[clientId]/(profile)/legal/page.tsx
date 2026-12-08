import { notFound } from 'next/navigation'
import { isUuid } from '@/lib/utils'
import { RecordTable, type Field, type TableRow } from '@/features/clients/components/record-table'
import { Donut, Identifiers, StatCard } from '@/features/clients/components/profile-bits'
import { archiveComplianceAction, saveComplianceAction } from '@/features/clients/actions/profile-records'
import { listCompliance, listIdentifiers, todayInSouthAfrica } from '@/features/clients/queries/client-profile-records'
import { listClientAssets } from '@/features/clients/queries/client-profile-data'
import { complianceState, complianceStats, daysUntil } from '@/features/clients/profile-models'
import { WorkspaceSection } from '@/features/crm-workspace/components/workspace-section'
import { myRight } from '@/features/rights/server'
import { formatDate } from '@/lib/utils'

const CATEGORIES = ['Corporate', 'Licences', 'Compliance', 'Tax', 'Policies', 'Other']

export default async function Page({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params
  if (!isUuid(clientId)) notFound()
  const today = todayInSouthAfrica()
  const [records, identifiers, assets, canEdit] = await Promise.all([listCompliance(clientId), listIdentifiers(clientId), listClientAssets(clientId), myRight('clients', 'edit')])
  const stats = complianceStats(records, today)
  const fields: Field[] = [
    { name: 'name', label: 'Document or record name', required: true },
    { name: 'category', label: 'Category', type: 'select', options: CATEGORIES },
    { name: 'status', label: 'Verification', type: 'select', options: ['Unverified', 'Verified', 'Non-compliant', 'Not applicable'] },
    { name: 'issued_on', label: 'Issue date', type: 'date' }, { name: 'expires_on', label: 'Expiry date', type: 'date' },
    { name: 'document_id', label: 'Supporting file (from Client Assets)', type: 'select', options: [{ value: '', label: 'No file' }, ...assets.filter((a) => a.kind === 'file').map((a) => ({ value: a.id, label: a.name }))] },
    { name: 'notes', label: 'Notes', type: 'textarea' },
  ]
  const fileName = new Map(assets.map((a) => [a.id, a.name]))
  const rows: TableRow[] = records.map((r) => ({
    id: r.id, state: complianceState(r, today),
    cells: { name: r.name, category: r.category, state: complianceState(r, today), expires_on: r.expires_on ?? '', file: r.document_id ? fileName.get(r.document_id) ?? 'File' : 'No file' },
    values: { name: r.name, category: r.category, status: r.status, issued_on: r.issued_on, expires_on: r.expires_on, document_id: r.document_id ?? '', notes: r.notes },
  }))
  const upcoming = records.filter((r) => r.expires_on && complianceState(r, today) !== 'Not applicable').map((r) => ({ r, left: daysUntil(r.expires_on, today)! })).filter((x) => x.left <= 180).sort((a, b) => a.left - b.left)
  return <>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label="Total records" value={stats.total} /><StatCard label="Compliant (verified, current)" value={stats.compliant} />
      <StatCard label="Expiring (within 90 days)" value={stats.expiring} /><StatCard label="Non-compliant or lapsed" value={stats.nonCompliant} note={stats.unverified ? `${stats.unverified} not yet verified` : undefined} />
    </div>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
      <RecordTable title="Legal and compliance records" description="A file being uploaded does not make a client compliant: a record counts as compliant only once it is marked Verified." noun="record" addLabel="Add record"
        columns={[{ key: 'name', label: 'Record' }, { key: 'category', label: 'Category' }, { key: 'state', label: 'Status' }, { key: 'expires_on', label: 'Expiry' }, { key: 'file', label: 'File' }]}
        rows={rows} fields={fields} save={saveComplianceAction.bind(null, clientId)} archive={archiveComplianceAction} canEdit={canEdit} filterLabel="Status" filterOptions={['Compliant', 'Expiring', 'Non-compliant', 'Unverified', 'Not applicable']} empty="No records yet. Add the first one." />
      <div className="space-y-5">
        <WorkspaceSection title="Compliance status" description="Compliant ÷ records that apply to this client.">
          <Donut centre={stats.percent === null ? '—' : `${stats.percent}%`} segments={[
            { label: 'Compliant', value: stats.compliant, color: 'var(--success)' }, { label: 'Expiring', value: stats.expiring, color: 'var(--warning)' },
            { label: 'Non-compliant', value: stats.nonCompliant, color: 'var(--danger)' }, { label: 'Not verified', value: stats.unverified, color: 'var(--muted-foreground)' }]} />
        </WorkspaceSection>
        <WorkspaceSection title="Key obligations" description="Renewals and expiries in the next six months, and any already past.">
          {upcoming.length ? <ul className="divide-y divide-border">{upcoming.map(({ r, left }) => <li key={r.id} className="flex justify-between gap-3 px-5 py-2.5 text-sm"><span>{r.name}</span><span className="text-xs text-muted-foreground">{formatDate(r.expires_on!)} · {left < 0 ? 'past' : `${left} days`}</span></li>)}</ul> : <p className="px-5 py-4 text-sm text-muted-foreground">No upcoming dates.</p>}
        </WorkspaceSection>
        <WorkspaceSection title="Registrations and identifiers"><Identifiers clientId={clientId} items={identifiers} canEdit={canEdit} /></WorkspaceSection>
      </div>
    </div>
  </>
}
