import Link from 'next/link'
import { notFound } from 'next/navigation'

import { AssetsWorkspace } from '@/features/clients/components/assets-workspace'
import { Donut } from '@/features/clients/components/profile-bits'
import { assetStats } from '@/features/clients/assets-model'
import { clientTabHref } from '@/features/clients/profile-tabs'
import { daysUntil, EXPIRY_WINDOW_DAYS } from '@/features/clients/profile-models'
import { listClientAssets, listCollections, listFileHistory } from '@/features/clients/queries/client-profile-data'
import { listCompliance, listDomains, listIdentifiers, todayInSouthAfrica } from '@/features/clients/queries/client-profile-records'
import { WorkspaceSection } from '@/features/crm-workspace/components/workspace-section'
import { getSessionContext } from '@/lib/auth/get-session-context'
import { FileHistory } from '@/features/clients/components/file-history'
import { myRight } from '@/features/rights/server'
import { scannerConfigured } from '@/lib/security/clamav'
import { formatDate, isUuid } from '@/lib/utils'

// Client Assets: the central repository for this client's files and links. Legal records and agreements point at these files.
export default async function Page({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params
  if (!isUuid(clientId)) notFound()
  const today = todayInSouthAfrica()
  // The audit log is readable only by owners and admins, so the history is shown to them only.
  const { role } = await getSessionContext()
  const history = role === 'owner' || role === 'admin' ? await listFileHistory(clientId).catch((error) => { console.error('File history could not be loaded', error); return [] }) : null
  const [assets, collections, domains, records, identifiers, canCreate, canEdit, canDelete] = await Promise.all([
    listClientAssets(clientId), listCollections(clientId), listDomains(clientId), listCompliance(clientId), listIdentifiers(clientId),
    myRight('clients', 'create'), myRight('clients', 'edit'), myRight('clients', 'delete'),
  ])
  const stats = assetStats(assets)
  const scanning = scannerConfigured()
  const primary = domains.find((d) => d.purpose === 'Primary Website') ?? domains[0]
  const cipc = identifiers.find((i) => i.kind === 'CIPC registration')
  const annual = records.find((r) => /annual return/i.test(r.name) && r.expires_on)
  const bbbee = records.find((r) => /b-?bbee/i.test(r.name))
  const keyRecords: Array<[string, string | null]> = [
    ['Primary domain', primary?.domain ?? null], ['CIPC registration', cipc?.value ?? null],
    ['Annual return due', annual?.expires_on ? formatDate(annual.expires_on) : null],
    ['B-BBEE certificate', bbbee ? `${bbbee.status}${bbbee.expires_on ? `, valid until ${formatDate(bbbee.expires_on)}` : ''}` : null],
  ]
  const reminders = [
    ...domains.filter((d) => d.status === 'Active' && d.expires_on).map((d) => ({ label: `${d.domain}: domain renewal`, date: d.expires_on! })),
    ...records.filter((r) => r.expires_on && r.status !== 'Not applicable').map((r) => ({ label: `${r.name}: expires`, date: r.expires_on! })),
  ].map((r) => ({ ...r, left: daysUntil(r.date, today)! })).filter((r) => r.left <= EXPIRY_WINDOW_DAYS).sort((a, b) => a.left - b.left)
  return (
    <>
    {!scanning && canEdit ? <p role="status" className="mb-5 border border-warning/40 bg-warning/5 px-4 py-3 text-sm text-foreground">New uploads are not being virus-scanned: the scanner is not set up yet. Files are checked for type and content only.</p> : null}
    <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_20rem] 2xl:items-start">
      <AssetsWorkspace clientId={clientId} assets={assets} collections={collections} canCreate={canCreate} canEdit={canEdit} canDelete={canDelete} />
      <div className="space-y-5">
        <WorkspaceSection title="Asset insights">
          <Donut centre={String(stats.total)} segments={[
            { label: 'Documents', value: stats.Documents, color: 'var(--brand)' }, { label: 'Images', value: stats.Images, color: 'var(--info)' },
            { label: 'Videos', value: stats.Videos, color: 'var(--warning)' }, { label: 'Links', value: stats.Links, color: 'var(--success)' }, { label: 'Other', value: stats.Other, color: 'var(--muted-foreground)' }]} />
        </WorkspaceSection>
        <WorkspaceSection title="Key records">
          <dl className="divide-y divide-border text-sm">{keyRecords.map(([label, value]) => <div key={label} className="flex justify-between gap-3 px-5 py-2.5"><dt className="text-muted-foreground">{label}</dt><dd className="text-right">{value ?? <span className="text-muted-foreground">Not recorded</span>}</dd></div>)}</dl>
          <p className="border-t border-border px-5 py-2.5 text-xs text-muted-foreground">Taken from <Link href={clientTabHref(clientId, 'domains')} className="text-brand hover:underline">Domains</Link> and <Link href={clientTabHref(clientId, 'legal')} className="text-brand hover:underline">Legal &amp; Compliance</Link>.</p>
        </WorkspaceSection>
        <WorkspaceSection title="Reminders" description={`Due within ${EXPIRY_WINDOW_DAYS} days, or already past.`}>
          {reminders.length ? <ul className="divide-y divide-border">{reminders.slice(0, 6).map((r) => <li key={r.label} className="flex justify-between gap-3 px-5 py-2.5 text-sm"><span>{r.label}</span><span className="shrink-0 text-xs text-muted-foreground">{formatDate(r.date)} · {r.left < 0 ? 'past' : `${r.left}d`}</span></li>)}</ul> : <p className="px-5 py-4 text-sm text-muted-foreground">Nothing is due soon.</p>}
        </WorkspaceSection>
      </div>
    </div>
    {history ? <div className="mt-5"><FileHistory entries={history} /></div> : null}
    </>
  )
}
