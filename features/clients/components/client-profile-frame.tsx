import Link from 'next/link'
import { ArrowLeft, Pencil } from 'lucide-react'

import { ArchiveTrigger } from '@/components/shared/archive-confirmation'
import { WorkspaceHeader } from '@/components/shared/workspace-header'
import { StatusDot } from '@/components/ui/status-dot'
import { formatDate } from '@/lib/utils'
import { clientBase } from '../profile-tabs'
import { engagementLabel } from '../engagement'
import type { ClientRecord } from '../queries/get-client'
import { ClientTabNav } from './client-tab-nav'

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]!.toUpperCase()).join('') || '?'

/**
 * The header, details panel and tab bar every client tab shares. One component, used once by the profile layout, so no tab
 * carries its own copy. Everything shown comes from the selected client's record.
 */
export function ClientProfileFrame({ client, ownerName, canEdit, children }: { client: ClientRecord; ownerName: string | null; canEdit: boolean; children: React.ReactNode }) {
  const base = clientBase(client.id)
  const archived = Boolean(client.archived_at)
  const nextReview = (client as { next_review_on?: string | null }).next_review_on ?? null
  const facts = ([
    ['Client health', client.health],
    ['Industry', client.industry],
    ['Website', client.website],
    ['Primary contact', client.contact_name],
    ['Contact email', client.contact_email],
    ['Contact phone', client.contact_phone],
    ['Primary engagement', engagementLabel(client.engagement_type)],
    ['Billing email', client.billing_email],
    ['Last activity', formatDate(client.updated_at)],
    ['Created', formatDate(client.created_at)],
    ['Archived', client.archived_at ? formatDate(client.archived_at) : null],
  ] as Array<[string, string | null | undefined]>).filter((fact): fact is [string, string] => Boolean(fact[1]) && fact[1] !== '—')

  return <>
    <WorkspaceHeader
      category="Operations"
      parent={{ label: 'Clients', href: '/operations/clients' }}
      title={client.name}
      actions={!archived && canEdit ? <>
        <Link href={`${base}/edit`} className="inline-flex h-10 items-center gap-2 border border-border px-4 text-sm font-medium"><Pencil className="size-4" />Edit</Link>
        <ArchiveTrigger detailHref={`${base}/archive`} label="Archive Client" />
      </> : null}
    />
    <Link href="/operations/clients" className="-mt-3 mb-4 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Back to Clients</Link>

    <section aria-label="Client summary" className="grid gap-4 border border-border bg-card px-5 py-4 md:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] md:items-center">
      <div className="flex min-w-0 items-center gap-4">
        <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center bg-brand text-base font-semibold text-white">{initials(client.name)}</span>
        <div className="min-w-0">
          <p className="truncate text-base font-medium text-foreground">{client.name}</p>
          <p className="truncate text-xs text-muted-foreground">{[client.industry, `Client since ${formatDate(client.created_at)}`].filter(Boolean).join(' · ')}</p>
          <div className="mt-1"><StatusDot status={client.status} /></div>
        </div>
      </div>
      <div><p className="text-xs text-muted-foreground">Account owner</p><p className="mt-1 text-sm text-foreground">{ownerName ?? 'Not assigned'}</p></div>
      <div><p className="text-xs text-muted-foreground">Engagement</p><p className="mt-1 text-sm text-foreground">{engagementLabel(client.engagement_type) ?? 'Not set'}</p></div>
      <div><p className="text-xs text-muted-foreground">Next review</p><p className="mt-1 text-sm text-foreground">{nextReview ? formatDate(nextReview) : 'Not scheduled'}</p></div>
    </section>

    <div className="mt-5 grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-start">
      <aside aria-label="Client details" className="border border-border bg-card p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-foreground">Details</h2>
          <StatusDot status={client.status} />
        </div>
        <dl className="mt-4 space-y-5">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-sm break-words whitespace-pre-wrap text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      </aside>
      <div className="min-w-0">
        <ClientTabNav clientId={client.id} />
        <div className="mt-5 space-y-5">{children}</div>
      </div>
    </div>
  </>
}
