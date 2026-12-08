import { isUuid } from '@/lib/utils'
import Link from 'next/link'

import { getClient } from '@/features/clients/queries/get-client'
import { getClientOverview, listClientActivities } from '@/features/clients/queries/client-profile-data'
import { clientTabHref } from '@/features/clients/profile-tabs'
import { engagementLabel } from '@/features/clients/engagement'
import { RelationshipSummary } from '@/features/clients/components/relationship-summary'
import { myRight } from '@/features/rights/server'
import { WorkspaceSection } from '@/features/crm-workspace/components/workspace-section'
import { ACTIVITY_LABELS } from '@/features/crm-workspace/vocabulary'
import { StatusDot } from '@/components/ui/status-dot'
import { RelativeTime } from '@/features/crm-overview/components/local-time'
import { formatDate } from '@/lib/utils'
import { notFound } from 'next/navigation'

const money = (value: number, currency: string) => new Intl.NumberFormat('en-ZA', { style: 'currency', currency }).format(value)
const empty = (text: string) => <p className="px-5 py-4 text-sm text-muted-foreground">{text}</p>

// Overview: a summary of the relationship, every figure counted from the client's own records.
export default async function Page({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = await params
  if (!isUuid(clientId)) notFound()
  const client = await getClient(clientId)
  if (!client) notFound()
  const [data, { entries }, canEdit] = await Promise.all([getClientOverview(clientId), listClientActivities(clientId), myRight('clients', 'edit')])
  // These columns are not in the generated database types yet.
  const written = client as unknown as { relationship_summary: string | null; strategic_notes: string | null; key_priorities: string | null }
  const tab = (id: Parameters<typeof clientTabHref>[1]) => clientTabHref(clientId, id)
  const link = 'text-xs font-semibold text-brand hover:underline'
  const stats: Array<[string, React.ReactNode]> = [
    ['Client health', client.health],
    ['Stage', client.status],
    ['Active projects', data.activeProjects],
    ['Assets / documents', data.assetCount],
  ]
  return <>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map(([label, value]) => <div key={label} className="border border-border bg-card px-4 py-3"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-xl font-light text-foreground">{value}</p></div>)}
    </div>

    <div className="grid gap-5 xl:grid-cols-2">
      <RelationshipSummary clientId={clientId} canEdit={canEdit} summary={written.relationship_summary} strategicNotes={written.strategic_notes} keyPriorities={written.key_priorities} generalNotes={client.notes}
        factLine={`${client.name}${client.industry ? ` is a ${client.industry.toLowerCase()} client` : ' is a client'}${engagementLabel(client.engagement_type) ? ` on ${engagementLabel(client.engagement_type)}` : ''}, since ${formatDate(client.created_at)}.`} />

      <WorkspaceSection title="Key contacts" action={<Link href={tab('contacts')} className={link}>View all</Link>}>
        {data.contacts.length ? <ul className="divide-y divide-border">{data.contacts.map((contact) => (
          <li key={contact.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
            <div><p className="text-sm font-medium">{contact.full_name}{contact.is_primary ? <span className="ml-2 text-xs text-brand">Primary</span> : null}</p><p className="text-xs text-muted-foreground">{contact.job_title ?? 'Client contact'}</p></div>
            <div className="flex gap-3 text-xs">{contact.email ? <a className="text-brand hover:underline" href={`mailto:${contact.email}`}>Email</a> : null}{contact.phone ? <a className="text-brand hover:underline" href={`tel:${contact.phone}`}>Call</a> : null}</div>
          </li>))}</ul> : empty('No contacts yet.')}
      </WorkspaceSection>

      <WorkspaceSection title="Active engagements and services">
        {engagementLabel(client.engagement_type) ? <ul className="divide-y divide-border"><li className="flex items-center justify-between gap-3 px-5 py-3 text-sm"><span>{engagementLabel(client.engagement_type)}</span><span className="text-xs text-muted-foreground">Since {formatDate(client.created_at)}</span></li></ul> : empty('No engagement recorded. Set one with Edit.')}
      </WorkspaceSection>

      <WorkspaceSection title="Recent activity" action={<Link href={tab('activity')} className={link}>View all</Link>}>
        {entries.length ? <ul className="divide-y divide-border">{entries.slice(0, 5).map((entry) => <li key={entry.id} className="px-5 py-2.5"><p className="text-sm">{entry.subject}</p><p className="text-xs text-muted-foreground">{ACTIVITY_LABELS[entry.kind] ?? entry.kind} · {entry.system ? 'System' : entry.author ?? 'Former member'} · <RelativeTime iso={entry.occurredAt} /></p></li>)}</ul> : empty('Nothing has happened yet.')}
      </WorkspaceSection>

      <WorkspaceSection title="Client assets snapshot" action={<Link href={tab('assets')} className={link}>Open assets</Link>}>
        <ul className="divide-y divide-border text-sm">
          <li className="flex justify-between px-5 py-3"><Link href={tab('assets')} className="hover:text-brand">Files and documents</Link><span>{data.assetCount}</span></li>
        </ul>
      </WorkspaceSection>

      <WorkspaceSection title="Commercial snapshot" action={<Link href={tab('commercial')} className={link}>Open commercial</Link>}>
        <ul className="divide-y divide-border text-sm">
          <li className="flex justify-between gap-3 px-5 py-3"><span className="text-muted-foreground">Latest proposal</span>{data.latestQuote ? <span>{data.latestQuote.quote_number} · <StatusDot status={data.latestQuote.status} /> · {money(Number(data.latestQuote.total_amount), data.latestQuote.currency)}</span> : <span className="text-muted-foreground">None</span>}</li>
          <li className="flex justify-between gap-3 px-5 py-3"><span className="text-muted-foreground">Billing status</span><span>{data.billing ?? 'No invoices yet'}</span></li>
        </ul>
      </WorkspaceSection>

      <WorkspaceSection title="Next actions" description="Open follow-ups for this client.">
        {data.nextActions.length ? <ul className="divide-y divide-border">{data.nextActions.map((task) => <li key={task.id} className="flex justify-between gap-3 px-5 py-2.5 text-sm"><span>{task.title}</span><span className="text-xs text-muted-foreground">{task.due_at ? formatDate(task.due_at) : 'No date'}</span></li>)}</ul> : empty('No open actions.')}
      </WorkspaceSection>
    </div>
  </>
}
