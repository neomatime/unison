'use client'

import { Download, Eye, Lock, Upload } from 'lucide-react'
import { useState } from 'react'

import { DatePicker } from '@/components/ui/date-picker'
import { Dropdown } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { creditHistory, creditTransactions, deliveryMilestones, workstreams } from '../data'
import {
  ACTIVITY_CATEGORIES, DEMO_TODAY, DOCUMENT_TYPES, currentDate, daysBetween, formatDate, isExecuted, money,
  type Activity, type Agreement, type AgreementDocument,
} from '../model'
import { useAgreements } from '../store'
import { Badge, DataTable, Dialog, Empty, ExportButton, Filter, Panel, Progress, Rows, SearchBox, Stats, buttonClass, downloadText, linkClass, primaryClass } from './kit'
import { AgreementClauses } from './agreement-clauses'
import { DocumentRegister } from './document-register'
import type { TabProps } from './tabs-commercial'

// ---- derived figures, shared with the Overview tab ----

export function creditPosition(agreement: Agreement) {
  const month = creditTransactions.filter((t) => t.agreementId === agreement.id && t.date.startsWith(DEMO_TODAY.slice(0, 7)))
  const sum = (type: string) => month.filter((t) => t.type === type).reduce((total, t) => total + Math.abs(t.credits), 0)
  const allocation = agreement.monthlyCredits ?? 0
  const consumed = sum('Consumption')
  const purchased = sum('Purchase')
  const available = allocation + purchased
  return { allocation, consumed, purchased, available, remaining: available - consumed, utilisation: available ? Math.round((consumed / available) * 100) : 0 }
}

export function deliveryProgress(agreementId: string) {
  const projects = workstreams.filter((w) => w.agreementId === agreementId)
  const milestones = deliveryMilestones.filter((m) => m.agreementId === agreementId)
  const done = milestones.reduce((sum, m) => sum + (m.status === 'Completed' ? 1 : m.status === 'In progress' ? 0.5 : 0), 0)
  const count = (status: string) => projects.filter((p) => p.status === status).length
  return { projects: projects.length, inProgress: count('In progress'), planned: count('Planned'), completed: count('Completed'), percent: milestones.length ? Math.round((done / milestones.length) * 100) : 0 }
}

// ---- Credits ----

export function CreditsTab({ agreement }: TabProps) {
  const { notify } = useAgreements()
  const [period, setPeriod] = useState('This month')
  const credits = creditPosition(agreement)
  if (agreement.monthlyCredits === null) return <Panel title="Credits"><Empty title="No recurring credits">Project engagements carry implementation credits only.</Empty></Panel>
  const all = creditTransactions.filter((t) => t.agreementId === agreement.id)
  let balance = 0
  const ledger = all.map((t) => ({ ...t, balance: (balance += t.credits) })).filter((t) => period === 'All' || t.date.startsWith(DEMO_TODAY.slice(0, 7)))
  const trend = [...(creditHistory[agreement.id] ?? []), { month: 'Dec', consumed: credits.consumed }]
  const top = Math.max(agreement.monthlyCredits, ...trend.map((t) => t.consumed)) || 1
  return (
    <>
      <Stats items={[
        { label: 'Monthly allocation', value: credits.allocation, detail: 'credits' },
        { label: 'Credits consumed', value: credits.consumed, detail: 'this month' },
        { label: 'Available balance', value: credits.remaining, detail: 'credits' },
        { label: 'Additional purchased', value: credits.purchased, detail: 'credits' },
        { label: 'Utilisation', value: `${credits.utilisation}%` },
      ]} />
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <Panel title="Monthly credit usage" note={`Recurring credits consumed against an allocation of ${credits.allocation}. Simulated from HiVE.`}>
          <ul className="flex h-48 items-end gap-3">
            {trend.map((t, index) => (
              <li key={t.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs tabular-nums text-muted-foreground">{t.consumed}</span>
                <span aria-hidden="true" className="relative flex w-full max-w-14 flex-1 items-end border border-border">
                  <span className="unison-bar-grow w-full bg-brand" style={{ height: `${(t.consumed / top) * 100}%`, animationDelay: `${index * 60}ms` }} />
                </span>
                <span className="text-xs text-muted-foreground">{t.month}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Credit details" flush>
          <Rows items={[['Monthly allocation', `${credits.allocation} credits`], ['Consumed this month', `${credits.consumed} credits`], ['Additional purchased', `${credits.purchased} credits`], ['Available balance', `${credits.remaining} credits`]]} total={['Total available this month', `${credits.available} credits`]} />
          <h3 className="unison-section-title border-t border-border px-4 py-2 text-sm">Implementation credits (once-off)</h3>
          <Rows items={[['Allocated to scope', `${agreement.services.reduce((sum, s) => sum + s.credits, 0)} credits`], ['Included in', 'Implementation fee, not the monthly allocation']]} />
        </Panel>
      </div>
      <Panel title="Credit transactions" flush action={
        <div className="flex gap-2">
          <div className="w-36"><Dropdown aria-label="Period" value={period} onChange={(event) => setPeriod(event.target.value)}><option value="This month">This month</option><option value="All">All</option></Dropdown></div>
          <ExportButton filename={`${agreement.id}-credits-demo.csv`} onDone={notify} rows={() => [['Date', 'Type', 'Description', 'Credits', 'Balance'], ...ledger.map((t) => [t.date, t.type, t.description, t.credits, t.balance])]} />
        </div>
      }>
        <DataTable caption="Credit transactions" rows={ledger} rowKey={(t) => `${t.date}${t.description}`} empty="No credit transactions" columns={[
          { key: 'date', label: 'Date', cell: (t) => formatDate(t.date), sort: (t) => t.date },
          { key: 'type', label: 'Type', cell: (t) => t.type, sort: (t) => t.type },
          { key: 'description', label: 'Description', cell: (t) => t.description },
          { key: 'credits', label: 'Credits', align: 'right', cell: (t) => <span className={t.credits > 0 ? 'text-success' : 'text-danger'}>{t.credits > 0 ? '+' : ''}{t.credits}</span>, sort: (t) => t.credits },
          { key: 'balance', label: 'Balance', align: 'right', cell: (t) => t.balance },
        ]} />
      </Panel>
    </>
  )
}

// ---- Delivery ----

export function DeliveryTab({ agreement }: TabProps) {
  const { activity, notify } = useAgreements()
  const progress = deliveryProgress(agreement.id)
  const projects = workstreams.filter((w) => w.agreementId === agreement.id)
  const milestones = deliveryMilestones.filter((m) => m.agreementId === agreement.id)
  const recent = activity.filter((a) => a.agreementId === agreement.id && a.category === 'Lifecycle').slice(0, 4)
  if (!projects.length) return <Panel title="Delivery"><Empty title="No delivery records yet">Projects appear here once HiVE is connected and work starts.</Empty></Panel>
  return (
    <>
      <Stats items={[
        { label: 'Delivery progress', value: <>{progress.percent}%<span className="mt-1 block"><Progress value={progress.percent} label="Delivery progress" /></span></> },
        { label: 'Projects', value: progress.projects },
        { label: 'In progress', value: progress.inProgress },
        { label: 'Planned', value: progress.planned },
        { label: 'Completed', value: progress.completed },
      ]} />
      <Panel title="Delivery plan" note="Commercial view of HiVE workstreams. Tasks are managed in HiVE." action={<button type="button" className={cn(buttonClass, 'h-9')} onClick={() => notify('Workstreams are created in HiVE. The link is added during backend integration.')}>Add workstream</button>} flush>
        <DataTable caption="Delivery plan" rows={projects} rowKey={(w) => w.name} columns={[
          { key: 'name', label: 'Workstream / project', cell: (w) => w.name, sort: (w) => w.name },
          { key: 'scope', label: 'Scope', cell: (w) => w.scope },
          { key: 'owner', label: 'Owner', cell: (w) => w.owner },
          { key: 'start', label: 'Start', cell: (w) => formatDate(w.startDate), sort: (w) => w.startDate },
          { key: 'target', label: 'Target', cell: (w) => formatDate(w.targetDate), sort: (w) => w.targetDate },
          { key: 'status', label: 'Status', cell: (w) => <Badge>{w.status}</Badge>, sort: (w) => w.status },
        ]} />
      </Panel>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Key milestones" flush>
          <Rows items={milestones.map((m) => [m.name, <span key={m.name} className="inline-flex items-center gap-3">{formatDate(m.date)} <Badge>{m.status}</Badge></span>])} />
        </Panel>
        <Panel title="Recent delivery activity" flush>
          {recent.length ? <Rows items={recent.map((a) => [a.event, `${formatDate(a.at)} · ${a.user}`])} /> : <Empty title="No activity yet" />}
        </Panel>
      </div>
    </>
  )
}

// ---- Renewals ----

export function RenewalsTab({ agreement }: TabProps) {
  const { renewals, documents, activity, engagementOf, startRenewal, addDocument, notify } = useAgreements()
  const renewal = renewals.find((r) => r.agreementId === agreement.id)
  const left = daysBetween(currentDate(), agreement.endDate)
  const recent = activity.filter((a) => a.agreementId === agreement.id && a.category === 'Renewals').slice(0, 4)
  const proposal = documents.find((d) => d.agreementId === agreement.id && d.type === 'Renewal')

  function prepare() {
    if (agreement.status !== 'Active') return notify('Only an active agreement can be renewed.')
    if (!renewal) return startRenewal(agreement.id)
    if (proposal) return notify(`${proposal.name} is already on the Documents tab.`)
    addDocument(agreement.id, 'Renewal Proposal.docx', 'Renewal')
  }

  return (
    <>
      <Stats items={[
        { label: 'Expiry date', value: formatDate(agreement.endDate) },
        { label: 'Days remaining', value: Math.max(0, left), detail: left < 0 ? 'Past expiry' : undefined },
        { label: 'Renewal stage', value: renewal?.stage ?? 'Not started' },
        { label: 'Relationship manager', value: renewal?.owner ?? agreement.manager },
      ]} />
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <Panel title="Renewal plan" note="Milestones and dates for this renewal." flush>
          {renewal ? (
            <DataTable caption="Renewal milestones" rows={renewal.milestones} rowKey={(m) => m.name} columns={[
              { key: 'name', label: 'Milestone', cell: (m) => m.name },
              { key: 'date', label: 'Target date', cell: (m) => formatDate(m.date) },
              { key: 'owner', label: 'Owner', cell: (m) => m.owner },
              { key: 'status', label: 'Status', cell: (m) => <Badge>{m.status}</Badge> },
            ]} />
          ) : <Empty title="No renewal plan yet">Use Prepare Renewal to create one.</Empty>}
        </Panel>
        <Panel title="Renewal terms" note="Current agreement compared with the proposed renewal." flush>
          <DataTable caption="Current and proposed terms" rows={[
            ['Partnership', engagementOf(agreement.engagementId).short, engagementOf(agreement.engagementId).short],
            ['Monthly retainer', agreement.monthlyRetainer === null ? '—' : money(agreement.monthlyRetainer), 'Pending review'],
            ['Monthly credits', String(agreement.monthlyCredits ?? '—'), 'Pending review'],
            ['Term', `${agreement.months} months`, 'Pending review'],
          ]} rowKey={(r) => r[0]} columns={[
            { key: 'term', label: 'Term', cell: (r) => r[0] },
            { key: 'now', label: 'Current', cell: (r) => r[1] },
            { key: 'next', label: 'Proposed', cell: (r) => (r[2] === 'Pending review' ? <Badge>{r[2]}</Badge> : r[2]) },
          ]} />
          <div className="border-t border-border p-3 text-right"><button type="button" className={primaryClass} onClick={prepare}>Prepare Renewal</button></div>
        </Panel>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Renewal history"><Empty title="No prior renewals recorded" /></Panel>
        <Panel title="Recent renewal activity" flush>
          {recent.length ? <Rows items={recent.map((a) => [a.event, `${formatDate(a.at)} · ${a.user}`])} /> : <Empty title="No renewal activity" />}
        </Panel>
      </div>
    </>
  )
}

// ---- Documents ----

const fixture = (agreement: Agreement, doc: AgreementDocument, clientName: string) => [
  'DEMONSTRATION DOCUMENT — NOT A CONTRACT',
  '', doc.name, `Agreement: ${agreement.id}`, `Client: ${clientName}`, `Version: ${doc.version}`, `Status: ${doc.status}`,
  '', 'This placeholder stands in for the stored file until document storage is connected. It has no legal effect and carries no signature.',
].join('\n')

export function DocumentsTab({ agreement }: TabProps) {
  const { documents, activity, clientOf, addDocument, recordActivity, notify } = useAgreements()
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const [preview, setPreview] = useState<AgreementDocument | null>(null)
  const [uploading, setUploading] = useState(false)
  const [file, setFile] = useState('')
  const [uploadType, setUploadType] = useState<AgreementDocument['type']>('Supporting')
  const mine = documents.filter((d) => d.agreementId === agreement.id)
  const rows = mine.filter((d) => (!type || d.type === type) && d.name.toLowerCase().includes(query.trim().toLowerCase()))
  const executed = mine.find((d) => d.status === 'Executed')
  const recent = activity.filter((a) => a.agreementId === agreement.id && a.category === 'Documents').slice(0, 4)

  function download(doc: AgreementDocument) {
    downloadText(`${doc.name}.demo.txt`, fixture(agreement, doc, clientOf(agreement.clientId).name))
    recordActivity(agreement.id, `${doc.name} downloaded`, 'Documents', 'Demonstration placeholder')
    notify('Downloaded a demonstration placeholder, not the real document.')
  }
  const actions = (doc: AgreementDocument) => (
    <span className="inline-flex gap-1">
      <button type="button" aria-label={`Preview ${doc.name}`} className={cn(buttonClass, 'h-8 px-2')} onClick={() => setPreview(doc)}><Eye className="size-4" /></button>
      <button type="button" aria-label={`Download ${doc.name}`} className={cn(buttonClass, 'h-8 px-2')} onClick={() => download(doc)}><Download className="size-4" /></button>
    </span>
  )

  return (
    <>
      <div className="mb-4"><AgreementClauses reference={agreement.id} /></div>
      <div className="mb-4"><DocumentRegister reference={agreement.id} /></div>
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Panel title="Executed agreement">
          {executed ? (
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <div>
                <p className="font-medium">{executed.name}</p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-muted-foreground">
                  <Lock className="size-3.5" aria-hidden="true" /> Read-only · {executed.version} · dated {formatDate(executed.uploaded)} <Badge>Executed</Badge>
                </p>
              </div>
              {actions(executed)}
            </div>
          ) : <Empty title="Not yet executed">{isExecuted(agreement.status) ? 'No executed copy is on file in the demo data.' : 'The agreement has not been signed.'}</Empty>}
        </Panel>
        <Stats items={[{ label: 'Documents', value: mine.length }, { label: 'Executed', value: mine.filter((d) => d.status === 'Executed').length }, { label: 'Draft', value: mine.filter((d) => d.status === 'Draft').length }]} />
      </div>
      <Panel title="Agreement documents" action={<button type="button" className={cn(primaryClass, 'h-9')} onClick={() => { setFile(''); setUploading(true) }}><Upload className="size-4" aria-hidden="true" /> Upload document</button>} flush>
        <div className="flex flex-wrap gap-2 border-b border-border p-3">
          <SearchBox label="Search documents" value={query} onChange={setQuery} />
          <Filter label="Type" value={type} options={DOCUMENT_TYPES} onChange={setType} />
        </div>
        <DataTable caption="Agreement documents" rows={rows} rowKey={(d) => d.id} empty="No matching documents" columns={[
          { key: 'name', label: 'Document name', cell: (d) => <button type="button" className={cn(linkClass, 'text-left')} onClick={() => setPreview(d)}>{d.name}</button>, sort: (d) => d.name },
          { key: 'type', label: 'Type', cell: (d) => d.type, sort: (d) => d.type },
          { key: 'version', label: 'Version', cell: (d) => d.version },
          { key: 'uploaded', label: 'Uploaded', cell: (d) => formatDate(d.uploaded), sort: (d) => d.uploaded },
          { key: 'status', label: 'Status', cell: (d) => <Badge>{d.status}</Badge>, sort: (d) => d.status },
          { key: 'actions', label: 'Actions', cell: actions, align: 'right' },
        ]} />
      </Panel>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Version history" flush>
          {mine.length ? <Rows items={[...mine].sort((a, b) => b.uploaded.localeCompare(a.uploaded)).map((d) => [`${d.version} – ${d.name}`, formatDate(d.uploaded)])} /> : <Empty title="No versions" />}
        </Panel>
        <Panel title="Recent document activity" flush>
          {recent.length ? <Rows items={recent.map((a) => [a.event, `${formatDate(a.at)} · ${a.user}`])} /> : <Empty title="No document activity" />}
        </Panel>
      </div>
      {preview ? (
        <Dialog title={preview.name} onClose={() => setPreview(null)} footer={<button type="button" className={buttonClass} onClick={() => download(preview)}>Download placeholder</button>}>
          <pre className="whitespace-pre-wrap font-sans">{fixture(agreement, preview, clientOf(agreement.clientId).name)}</pre>
        </Dialog>
      ) : null}
      {uploading ? (
        <Dialog title="Upload document" onClose={() => setUploading(false)} footer={<><button type="button" className={buttonClass} onClick={() => setUploading(false)}>Cancel</button><button type="button" className={primaryClass} disabled={!file} onClick={() => { addDocument(agreement.id, file, uploadType); setUploading(false) }}>Add to demo list</button></>}>
          <p className="mb-3 text-muted-foreground">Simulation: only the file name is listed. The file is not read, uploaded or stored.</p>
          <input type="file" accept=".pdf,.doc,.docx" aria-label="Choose a file" onChange={(event) => setFile(event.target.files?.[0]?.name ?? '')} className="mb-3 block w-full text-sm" />
          <Dropdown aria-label="Document type" value={uploadType} onChange={(event) => setUploadType(event.target.value as AgreementDocument['type'])}>
            {DOCUMENT_TYPES.map((item) => <option key={item} value={item}>{item}</option>)}
          </Dropdown>
        </Dialog>
      ) : null}
    </>
  )
}

// ---- Activity ----

export function ActivityTab({ agreement }: TabProps) {
  const { activity, amendments, notify } = useAgreements()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [user, setUser] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [detail, setDetail] = useState<Activity | null>(null)
  const mine = activity.filter((a) => a.agreementId === agreement.id)
  const rows = mine.filter((a) => (!category || a.category === category) && (!user || a.user === user)
    && (!from || a.at.slice(0, 10) >= from) && (!to || a.at.slice(0, 10) <= to)
    && `${a.event} ${a.details} ${a.user}`.toLowerCase().includes(query.trim().toLowerCase()))
  const when = (a: Activity) => `${formatDate(a.at)} ${a.at.slice(11, 16)}`
  return (
    <>
      <Stats items={[
        { label: 'Total events', value: mine.length },
        { label: 'Amendments', value: amendments.filter((m) => m.agreementId === agreement.id).length },
        { label: 'Document events', value: mine.filter((a) => a.category === 'Documents').length },
        { label: 'Last activity', value: mine.length ? formatDate([...mine].sort((a, b) => b.at.localeCompare(a.at))[0].at) : '—' },
      ]} />
      <Panel title="Agreement activity" flush action={<ExportButton label="Export log" filename={`${agreement.id}-activity-demo.csv`} onDone={notify} rows={() => [['Date and time', 'Event', 'Category', 'Performed by', 'Details'], ...rows.map((a) => [a.at, a.event, a.category, a.user, a.details])]} />}>
        <div className="flex flex-wrap gap-2 border-b border-border p-3">
          <SearchBox label="Search activity" value={query} onChange={setQuery} />
          <Filter label="Category" value={category} options={ACTIVITY_CATEGORIES} onChange={setCategory} />
          <Filter label="User" value={user} options={[...new Set(mine.map((a) => a.user))]} onChange={setUser} />
          <div className="w-44"><DatePicker aria-label="From date" placeholder="From date" value={from} onChange={(event) => setFrom(event.target.value)} /></div>
          <div className="w-44"><DatePicker aria-label="To date" placeholder="To date" value={to} onChange={(event) => setTo(event.target.value)} /></div>
          {from || to ? <button type="button" className={buttonClass} onClick={() => { setFrom(''); setTo('') }}>Clear dates</button> : null}
        </div>
        <DataTable caption="Agreement activity" rows={rows} rowKey={(a) => a.id} empty="No matching activity" columns={[
          { key: 'at', label: 'Date & time', cell: when, sort: (a) => a.at },
          { key: 'event', label: 'Event', cell: (a) => <button type="button" className={cn(linkClass, 'text-left')} onClick={() => setDetail(a)}>{a.event}</button>, sort: (a) => a.event },
          { key: 'category', label: 'Category', cell: (a) => <Badge>{a.category}</Badge>, sort: (a) => a.category },
          { key: 'user', label: 'Performed by', cell: (a) => a.user, sort: (a) => a.user },
          { key: 'details', label: 'Details', cell: (a) => a.details },
        ]} />
        <p className="flex items-center justify-center gap-2 border-t border-border px-4 py-2.5 text-xs text-muted-foreground"><Lock className="size-3.5" aria-hidden="true" /> Read-only demonstration history. It is not an audit log.</p>
      </Panel>
      {detail ? (
        <Dialog title={detail.event} onClose={() => setDetail(null)}>
          <Rows items={[['Date and time', when(detail)], ['Category', detail.category], ['Performed by', detail.user], ['Change', detail.details], ['Agreement', detail.agreementId]]} />
        </Dialog>
      ) : null}
    </>
  )
}
