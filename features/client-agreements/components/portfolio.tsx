'use client'

import { MoreHorizontal, Plus } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type ReactNode } from 'react'

import { cn } from '@/lib/utils'
import {
  AMENDMENT_STATUSES, AMENDMENT_TYPES, RENEWAL_STAGES, STATUSES, currentDate, daysBetween, formatDate, isExecuted, isPending,
  isUpcomingRenewal, money, portfolioMetrics, type Agreement, type Amendment, type Renewal, type Client, type Engagement,
} from '../model'
import { useAgreements } from '../store'
import { AmendmentDetail, NewAmendmentDialog } from './amendment-dialogs'
import {
  AgreementStatus, BASE, Badge, Breadcrumbs, DataTable, Dialog, Empty, ExportButton, Filter, Loading, Menu, Panel, SearchBox, Stats, Tabs,
  agreementHref, buttonClass, linkClass, primaryClass, type Column,
} from './kit'

const TABS = [
  { label: 'Overview', href: BASE },
  { label: 'Agreements', href: `${BASE}/register` },
  { label: 'Renewals', href: `${BASE}/renewals` },
  { label: 'Amendments', href: `${BASE}/amendments` },
]

function Frame({ tab, children }: { tab: string; children: ReactNode }) {
  const { ready } = useAgreements()
  return (
    <>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: 'Commercial' }, { label: 'Agreements' }]} />
          <h1 className="font-brand text-[1.625rem] font-light tracking-tight sm:text-[1.875rem]">Agreements</h1>
          <p className="mt-1 text-sm text-muted-foreground">Client relationships, commercial commitments, renewals and amendments. <span className="text-foreground">Agreements are saved; renewals, amendments, documents, credits and delivery are still simulated.</span></p>
        </div>
        <Link href={`${BASE}/new`} className={primaryClass}><Plus className="size-4" aria-hidden="true" /> New Agreement</Link>
      </header>
      <Tabs label="Agreements" items={TABS} current={tab} />
      {ready ? <div className="space-y-4">{children}</div> : <Loading />}
    </>
  )
}

const idLink = (id: string, tab = '') => <Link href={agreementHref(id, tab)} className={cn(linkClass, 'whitespace-nowrap')}>{id}</Link>
const daysLeft = (agreement: Agreement) => daysBetween(currentDate(), agreement.endDate)
const summaryRows = (list: Agreement[], clientOf: (id: string) => Client, engagementOf: (id: string) => Engagement) => [
  ['Agreement', 'Client', 'Engagement', 'Monthly retainer', 'Monthly credits', 'Start', 'End', 'Relationship manager', 'Status', 'Risk'],
  ...list.map((a) => [a.id, clientOf(a.clientId).name, engagementOf(a.engagementId).name, a.monthlyRetainer ?? '', a.monthlyCredits ?? '', a.startDate, a.endDate, a.manager, a.status, a.risk ?? '']),
]

function useRowMenu() {
  const router = useRouter()
  const { notify } = useAgreements()
  const [amending, setAmending] = useState<string | null>(null)
  const menu = (a: Agreement) => (
    <Menu
      label={`Actions for ${a.id}`}
      trigger={<MoreHorizontal className="size-4" aria-hidden="true" />}
      items={[
        { label: 'Open agreement', onSelect: () => router.push(agreementHref(a.id)) },
        { label: 'Commercial terms', onSelect: () => router.push(agreementHref(a.id, 'terms')) },
        { label: 'Documents', onSelect: () => router.push(agreementHref(a.id, 'documents')) },
        a.status === 'Active'
          ? { label: 'Propose amendment', onSelect: () => setAmending(a.id) }
          : { label: 'Amendments (active agreements only)', onSelect: () => notify(isExecuted(a.status) ? 'This agreement is closed.' : 'Amendments apply once an agreement is active.') },
      ]}
    />
  )
  const dialog = amending ? <NewAmendmentDialog agreementId={amending} onClose={() => setAmending(null)} /> : null
  return { menu, dialog }
}

function agreementColumns(menu: (a: Agreement) => ReactNode, full: boolean, clientOf: (id: string) => Client, engagementOf: (id: string) => Engagement): Column<Agreement>[] {
  const columns: (Column<Agreement> | false)[] = [
    { key: 'id', label: 'Agreement ID', cell: (a) => idLink(a.id), sort: (a) => a.id },
    { key: 'client', label: 'Client', cell: (a) => clientOf(a.clientId).name, sort: (a) => clientOf(a.clientId).name },
    { key: 'engagement', label: 'Partnership', cell: (a) => engagementOf(a.engagementId).short, sort: (a) => engagementOf(a.engagementId).short },
    { key: 'retainer', label: 'Monthly retainer', cell: (a) => (a.monthlyRetainer === null ? '—' : money(a.monthlyRetainer)), sort: (a) => a.monthlyRetainer ?? 0 },
    { key: 'credits', label: 'Monthly credits', cell: (a) => a.monthlyCredits ?? '—', sort: (a) => a.monthlyCredits ?? 0 },
    full && { key: 'start', label: 'Start date', cell: (a) => formatDate(a.startDate), sort: (a) => a.startDate },
    { key: 'end', label: 'End date', cell: (a) => formatDate(a.endDate), sort: (a) => a.endDate },
    full && { key: 'manager', label: 'Relationship manager', cell: (a) => a.manager, sort: (a) => a.manager },
    { key: 'status', label: 'Status', cell: (a) => <AgreementStatus agreement={a} />, sort: (a) => a.status },
    { key: 'actions', label: 'Actions', cell: menu, align: 'right' },
  ]
  return columns.filter((column): column is Column<Agreement> => Boolean(column))
}

// ---- Overview ----

export function OverviewScreen() {
  const { agreements, clientOf, engagementOf } = useAgreements()
  const { menu, dialog } = useRowMenu()
  const metrics = portfolioMetrics(agreements)
  const upcoming = agreements.filter((a) => isUpcomingRenewal(a)).sort((a, b) => a.endDate.localeCompare(b.endDate))
  const attention = agreements.filter((a) => a.risk || isPending(a.status))
  const recent = [...agreements].sort((a, b) => b.id.localeCompare(a.id))
  const viewAll = (href: string) => <Link href={href} className={cn(linkClass, 'text-xs')}>View all</Link>
  return (
    <Frame tab={BASE}>
      <Stats items={[
        { label: 'Active agreements', value: metrics.active },
        { label: 'Available client slots', value: metrics.slots },
        { label: 'Monthly contracted revenue', value: money(metrics.monthlyRevenue), detail: 'Retainers, excl. VAT' },
        { label: 'Pending agreements', value: metrics.pending },
        { label: 'Upcoming renewals', value: metrics.upcoming, detail: 'Next 120 days' },
        { label: 'Agreements at risk', value: metrics.atRisk },
      ]} />
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Upcoming renewals" action={viewAll(`${BASE}/renewals`)} flush>
          <DataTable caption="Upcoming renewals" rows={upcoming} rowKey={(a) => a.id} pageSize={5} empty="No renewals in the next 120 days" columns={[
            { key: 'id', label: 'Agreement ID', cell: (a) => idLink(a.id, 'renewals') },
            { key: 'client', label: 'Client', cell: (a) => clientOf(a.clientId).name },
            { key: 'engagement', label: 'Partnership', cell: (a) => engagementOf(a.engagementId).short },
            { key: 'end', label: 'End date', cell: (a) => formatDate(a.endDate) },
            { key: 'left', label: 'Days left', cell: daysLeft, align: 'right' },
          ]} />
        </Panel>
        <Panel title="Agreements requiring attention" action={viewAll(`${BASE}/register`)} flush>
          <DataTable caption="Agreements requiring attention" rows={attention} rowKey={(a) => a.id} pageSize={5} empty="Nothing needs attention" columns={[
            { key: 'id', label: 'Agreement ID', cell: (a) => idLink(a.id) },
            { key: 'client', label: 'Client', cell: (a) => clientOf(a.clientId).name },
            { key: 'issue', label: 'Issue', cell: (a) => a.risk ?? a.status },
            { key: 'status', label: 'Status', cell: (a) => <Badge>{a.risk ? 'At risk' : 'Pending approval'}</Badge> },
          ]} />
        </Panel>
      </div>
      <Panel title="Recent agreements" action={viewAll(`${BASE}/register`)} flush>
        <DataTable caption="Recent agreements" rows={recent} rowKey={(a) => a.id} columns={agreementColumns(menu, false, clientOf, engagementOf)} />
      </Panel>
      {dialog}
    </Frame>
  )
}

// ---- Agreements register ----

const EXPIRY = ['Within 120 days', 'Within 12 months', 'Later']

export function RegisterScreen() {
  const { agreements, clientOf, engagementOf, pricing, notify } = useAgreements()
  const { menu, dialog } = useRowMenu()
  const [query, setQuery] = useState('')
  const [engagement, setEngagement] = useState('')
  const [status, setStatus] = useState('')
  const [client, setClient] = useState('')
  const [expiry, setExpiry] = useState('')
  const needle = query.trim().toLowerCase()
  const rows = agreements.filter((a) => {
    const name = clientOf(a.clientId).name
    const left = daysLeft(a)
    return (!needle || `${a.id} ${name} ${a.manager}`.toLowerCase().includes(needle))
      && (!engagement || engagementOf(a.engagementId).name === engagement)
      && (!status || a.status === status)
      && (!client || name === client)
      && (!expiry || (expiry === 'Within 120 days' ? left <= 120 : expiry === 'Within 12 months' ? left <= 365 : left > 365))
  })
  return (
    <Frame tab={`${BASE}/register`}>
      <Panel title="Agreement register" note="All client agreements with status, commercial terms and key dates." flush action={<ExportButton filename="agreements.csv" rows={() => summaryRows(rows, clientOf, engagementOf)} onDone={notify} />}>
        <div className="flex flex-wrap gap-2 border-b border-border p-3">
          <SearchBox label="Search agreements" value={query} onChange={setQuery} />
          <Filter label="Partnership" value={engagement} options={(pricing?.engagements ?? []).map((e) => e.name)} onChange={setEngagement} />
          <Filter label="Status" value={status} options={STATUSES} onChange={setStatus} />
          <Filter label="Client" value={client} options={[...new Set(agreements.map((a) => clientOf(a.clientId).name))].sort()} onChange={setClient} />
          <Filter label="Expiry" value={expiry} options={EXPIRY} onChange={setExpiry} />
        </div>
        <DataTable caption="Agreement register" rows={rows} rowKey={(a) => a.id} columns={agreementColumns(menu, true, clientOf, engagementOf)} />
      </Panel>
      {dialog}
    </Frame>
  )
}

// ---- shared portfolio pieces ----

function Strip({ title, note, steps }: { title: string; note: string; steps: { label: string; detail: string }[] }) {
  return (
    <Panel title={title} note={note}>
      <ol className="flex gap-2 overflow-x-auto">
        {steps.map((step, index) => (
          <li key={step.label} className="unison-step-rise min-w-32 flex-1 border-t-2 border-brand/50 pt-2 text-center" style={{ animationDelay: `${index * 60}ms` }}>
            <p className="text-sm font-medium">{step.label}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{step.detail}</p>
          </li>
        ))}
      </ol>
    </Panel>
  )
}

function ViewToggle({ view, onChange }: { view: 'Table' | 'Timeline'; onChange: (view: 'Table' | 'Timeline') => void }) {
  return (
    <div role="group" aria-label="View" className="flex">
      {(['Table', 'Timeline'] as const).map((option) => (
        <button key={option} type="button" aria-pressed={view === option} onClick={() => onChange(option)} className={cn(buttonClass, 'h-9', view === option && 'border-brand bg-brand-soft')}>{option}</button>
      ))}
    </div>
  )
}

function Timeline({ items }: { items: { key: string; date: string; title: ReactNode; detail: string }[] }) {
  if (!items.length) return <Empty title="No matching records" />
  return (
    <ol className="space-y-3 p-4">
      {[...items].sort((a, b) => a.date.localeCompare(b.date)).map((item) => (
        <li key={item.key} className="flex gap-4 border-l-2 border-brand/50 pl-4 text-sm">
          <span className="w-28 shrink-0 text-muted-foreground">{formatDate(item.date)}</span>
          <span><span className="block">{item.title}</span><span className="text-xs text-muted-foreground">{item.detail}</span></span>
        </li>
      ))}
    </ol>
  )
}

// ---- Renewals ----

export function RenewalsScreen() {
  const router = useRouter()
  const { agreements, clientOf, engagementOf, renewals, startRenewal, notify } = useAgreements()
  const [view, setView] = useState<'Table' | 'Timeline'>('Table')
  const [query, setQuery] = useState('')
  const [stage, setStage] = useState('')
  const [starting, setStarting] = useState(false)
  const find = (id: string) => agreements.find((a) => a.id === id)!
  const all = renewals.filter((r) => find(r.agreementId))
  const rows = all.filter((r) => {
    const a = find(r.agreementId)
    return (!stage || r.stage === stage) && (!query.trim() || `${a.id} ${clientOf(a.clientId).name} ${r.owner}`.toLowerCase().includes(query.trim().toLowerCase()))
  })
  const active = agreements.filter((a) => a.status === 'Active')
  const due = (days: number) => active.filter((a) => daysLeft(a) >= 0 && daysLeft(a) <= days).length
  const unplanned = active.filter((a) => !renewals.some((r) => r.agreementId === a.id)).sort((a, b) => a.endDate.localeCompare(b.endDate))

  const columns: Column<Renewal>[] = [
    { key: 'id', label: 'Agreement ID', cell: (r) => idLink(r.agreementId, 'renewals'), sort: (r) => r.agreementId },
    { key: 'client', label: 'Client', cell: (r) => clientOf(find(r.agreementId).clientId).name, sort: (r) => clientOf(find(r.agreementId).clientId).name },
    { key: 'engagement', label: 'Partnership', cell: (r) => engagementOf(find(r.agreementId).engagementId).short },
    { key: 'end', label: 'End date', cell: (r) => formatDate(find(r.agreementId).endDate), sort: (r) => find(r.agreementId).endDate },
    { key: 'left', label: 'Days left', cell: (r) => daysLeft(find(r.agreementId)), sort: (r) => daysLeft(find(r.agreementId)), align: 'right' },
    { key: 'stage', label: 'Renewal stage', cell: (r) => <Badge>{r.stage}</Badge>, sort: (r) => r.stage },
    { key: 'next', label: 'Next action', cell: (r) => r.nextAction },
    { key: 'owner', label: 'Relationship manager', cell: (r) => r.owner, sort: (r) => r.owner },
    { key: 'actions', label: 'Actions', align: 'right', cell: (r) => <Menu label={`Actions for ${r.agreementId} renewal`} trigger={<MoreHorizontal className="size-4" aria-hidden="true" />} items={[{ label: 'Open renewal', onSelect: () => router.push(agreementHref(r.agreementId, 'renewals')) }]} /> },
  ]

  return (
    <Frame tab={`${BASE}/renewals`}>
      <Stats items={[
        { label: 'Upcoming renewals', value: active.filter((a) => isUpcomingRenewal(a)).length, detail: 'Next 120 days' },
        { label: 'In client discussion', value: all.filter((r) => r.stage === 'Client discussion').length },
        { label: 'Due in 90 days', value: due(90) },
        { label: 'Due in 60 days', value: due(60) },
        { label: 'Overdue renewals', value: active.filter((a) => daysLeft(a) < 0).length },
      ]} />
      <Strip title="Renewal pipeline" note="Standard renewal timeline and key activities." steps={[
        { label: '120 days', detail: 'Assess & prepare' }, { label: '90 days', detail: 'Plan renewal' }, { label: '60 days', detail: 'Client discussions' },
        { label: '30 days', detail: 'Finalise terms' }, { label: '7 days', detail: 'Escalate if required' }, { label: 'Expiry', detail: 'Apply terms' },
      ]} />
      <Panel title="Renewal register" note="Agreements with a renewal plan." flush action={<div className="flex flex-wrap gap-2"><ViewToggle view={view} onChange={setView} /><button type="button" className={cn(primaryClass, 'h-9')} onClick={() => setStarting(true)}>Initiate renewal</button></div>}>
        <div className="flex flex-wrap gap-2 border-b border-border p-3">
          <SearchBox label="Search renewals" value={query} onChange={setQuery} />
          <Filter label="Stage" value={stage} options={RENEWAL_STAGES} onChange={setStage} />
          <ExportButton filename="renewals-demo.csv" onDone={notify} rows={() => [['Agreement', 'Client', 'End date', 'Stage', 'Next action', 'Owner'], ...rows.map((r) => [r.agreementId, clientOf(find(r.agreementId).clientId).name, find(r.agreementId).endDate, r.stage, r.nextAction, r.owner])]} />
        </div>
        {view === 'Table'
          ? <DataTable caption="Renewal register" rows={rows} rowKey={(r) => r.agreementId} columns={columns} />
          : <Timeline items={rows.map((r) => ({ key: r.agreementId, date: find(r.agreementId).endDate, title: <>{idLink(r.agreementId, 'renewals')} · {clientOf(find(r.agreementId).clientId).name}</>, detail: `${r.stage} · ${r.nextAction}` }))} />}
      </Panel>
      {starting ? (
        <Dialog title="Initiate renewal" onClose={() => setStarting(false)}>
          {unplanned.length ? (
            <ul className="divide-y divide-border">
              {unplanned.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-2">
                  <span>{a.id} · {clientOf(a.clientId).name}<span className="block text-xs text-muted-foreground">Ends {formatDate(a.endDate)}</span></span>
                  <button type="button" className={cn(buttonClass, 'h-8')} onClick={() => { startRenewal(a.id); setStarting(false) }}>Prepare</button>
                </li>
              ))}
            </ul>
          ) : <Empty title="Every active agreement has a renewal plan" />}
        </Dialog>
      ) : null}
    </Frame>
  )
}

// ---- Amendments ----

export function AmendmentsScreen() {
  const router = useRouter()
  const { agreements, clientOf, amendments, notify } = useAgreements()
  const [view, setView] = useState<'Table' | 'Timeline'>('Table')
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const nameOf = (amendment: Amendment) => {
    const agreement = agreements.find((a) => a.id === amendment.agreementId)
    return agreement ? clientOf(agreement.clientId).name : '—'
  }
  const rows = amendments.filter((m) => (!type || m.type === type) && (!status || m.status === status)
    && (!query.trim() || `${m.id} ${m.agreementId} ${nameOf(m)} ${m.summary}`.toLowerCase().includes(query.trim().toLowerCase())))
  const columns: Column<Amendment>[] = [
    { key: 'id', label: 'Amendment ID', cell: (m) => <button type="button" className={cn(linkClass, 'whitespace-nowrap')} onClick={() => setOpen(m.id)}>{m.id}</button>, sort: (m) => m.id },
    { key: 'client', label: 'Client', cell: nameOf, sort: nameOf },
    { key: 'agreement', label: 'Agreement ID', cell: (m) => idLink(m.agreementId), sort: (m) => m.agreementId },
    { key: 'type', label: 'Type', cell: (m) => m.type, sort: (m) => m.type },
    { key: 'requested', label: 'Requested', cell: (m) => formatDate(m.requestedOn), sort: (m) => m.requestedOn },
    { key: 'effective', label: 'Effective date', cell: (m) => formatDate(m.effectiveDate), sort: (m) => m.effectiveDate },
    { key: 'status', label: 'Approval', cell: (m) => <Badge>{m.status}</Badge>, sort: (m) => m.status },
    { key: 'signature', label: 'Signature', cell: (m) => m.signature, sort: (m) => m.signature },
    { key: 'actions', label: 'Actions', align: 'right', cell: (m) => <Menu label={`Actions for ${m.id}`} trigger={<MoreHorizontal className="size-4" aria-hidden="true" />} items={[{ label: 'Review and history', onSelect: () => setOpen(m.id) }, { label: 'Open agreement', onSelect: () => router.push(agreementHref(m.agreementId)) }]} /> },
  ]
  return (
    <Frame tab={`${BASE}/amendments`}>
      <Stats items={[
        { label: 'Total amendments', value: amendments.length, detail: 'All time' },
        { label: 'Active amendments', value: amendments.filter((m) => m.status === 'Active').length, detail: 'Currently in effect' },
        { label: 'Pending approval', value: amendments.filter((m) => m.status === 'Pending approval').length },
        { label: 'Effective this month', value: amendments.filter((m) => m.effectiveDate.startsWith(currentDate().slice(0, 7))).length },
        { label: 'In progress', value: amendments.filter((m) => m.status !== 'Active').length },
      ]} />
      <Strip title="Amendment lifecycle" note="The standard process for changing an existing client agreement." steps={[
        { label: 'Request', detail: 'Initiate change' }, { label: 'Assess', detail: 'Impact & commercial review' }, { label: 'Approve', detail: 'Internal / client approval' },
        { label: 'Document', detail: 'Update agreement & sign' }, { label: 'Activate', detail: 'Apply changes' },
      ]} />
      <Panel title="Amendment register" flush action={<div className="flex flex-wrap gap-2"><ViewToggle view={view} onChange={setView} /><button type="button" className={cn(primaryClass, 'h-9')} onClick={() => setCreating(true)}>New amendment</button></div>}>
        <div className="flex flex-wrap gap-2 border-b border-border p-3">
          <SearchBox label="Search amendments" value={query} onChange={setQuery} />
          <Filter label="Type" value={type} options={AMENDMENT_TYPES} onChange={setType} />
          <Filter label="Status" value={status} options={AMENDMENT_STATUSES} onChange={setStatus} />
          <ExportButton filename="amendments-demo.csv" onDone={notify} rows={() => [['Amendment', 'Agreement', 'Client', 'Type', 'Summary', 'Requested', 'Effective', 'Status', 'Signature'], ...rows.map((m) => [m.id, m.agreementId, nameOf(m), m.type, m.summary, m.requestedOn, m.effectiveDate, m.status, m.signature])]} />
        </div>
        {view === 'Table'
          ? <DataTable caption="Amendment register" rows={rows} rowKey={(m) => m.id} columns={columns} />
          : <Timeline items={rows.map((m) => ({ key: m.id, date: m.effectiveDate, title: <button type="button" className={linkClass} onClick={() => setOpen(m.id)}>{m.id} · {nameOf(m)}</button>, detail: m.summary }))} />}
      </Panel>
      {open ? <AmendmentDetail amendmentId={open} onClose={() => setOpen(null)} /> : null}
      {creating ? <NewAmendmentDialog onClose={() => setCreating(false)} /> : null}
    </Frame>
  )
}
