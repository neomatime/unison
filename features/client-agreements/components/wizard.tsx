'use client'

import { ArrowRight, Check, Send } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { useConfirm } from '@/components/shared/confirm-provider'
import { DatePicker } from '@/components/ui/date-picker'
import { Dropdown } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { durationOptions, noticeOptions, ownerOptions, paymentTermOptions, renewalMethodOptions, templatesFor } from '../data'
import {
  VAT_RATE, WIZARD_STEPS, addDays, commercials, currentDate, expiryDate, firstIncompleteStep, formatDate,
  implementationFeeFor, money, stepErrors, type Client, type Draft, type Pricing,
} from '../model'
import { useAgreements } from '../store'
import { BASE, Badge, Breadcrumbs, Dialog, Empty, Filter, Loading, Panel, Rows, SearchBox, agreementHref, buttonClass, inputClass, linkClass, primaryClass } from './kit'

/** Everything the steps and the summaries read, worked out once from the draft. */
function derive(draft: Draft, clients: Client[], pricing: Pricing) {
  const client = clients.find((item) => item.id === draft.clientId)
  const engagement = pricing.engagements.find((item) => item.id === draft.engagementId)
  const services = draft.serviceIds.map((id) => pricing.catalogue.find((item) => item.id === id)!).filter(Boolean)
  // LOGIC ONE sets the implementation fee and its credits: one per partnership tier, or the chosen projects' own prices.
  const { fee, priced } = engagement ? implementationFeeFor(engagement, draft.serviceIds, pricing.catalogue) : { fee: 0, priced: true }
  const credits = engagement && engagement.monthlyRetainer !== null ? (engagement.implementationCredits ?? 0) : services.reduce((sum, service) => sum + service.credits, 0)
  const totals = commercials({ monthlyRetainer: engagement?.monthlyRetainer ?? null, implementationFee: fee, discount: 0, months: draft.months })
  const endDate = expiryDate(draft.startDate, draft.months)
  return { pricing, priced, client, engagement, services, credits, fee, totals, endDate, reviewDate: endDate ? addDays(endDate, -draft.noticeDays) : '' }
}
type Facts = ReturnType<typeof derive>

const retainerText = (value: number | null | undefined) => (value === null || value === undefined ? 'Not applicable' : money(value, true))
const money2 = (value: number) => money(value, true)

export function AgreementWizard() {
  const router = useRouter()
  const confirm = useConfirm()
  const { draft, agreements, clients, pricing, pricingError, ready, setDraft, resetDraft, submitDraft, notify } = useAgreements()
  const [errors, setErrors] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const submitted = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const dirty = Boolean(draft.clientId || draft.engagementId || draft.serviceIds.length || draft.startDate)
  const step = draft.step

  // The draft survives moving around the module; leaving or reloading the site is what could lose it.
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  if (!ready) return <Loading />
  if (!pricing) {
    return (
      <div className="border border-border bg-card">
        <Empty title="LOGIC ONE pricing is unavailable">{pricingError ?? 'Prices could not be loaded.'} Try again shortly.</Empty>
        <p className="pb-6 text-center"><Link href={`${BASE}/register`} className={buttonClass}>Back to Agreements</Link></p>
      </div>
    )
  }
  const facts = derive(draft, clients, pricing)

  function go(to: number) {
    setErrors([])
    setDraft({ step: to })
    requestAnimationFrame(() => heading.current?.focus())
  }

  function next() {
    const found = stepErrors(draft, step, undefined, facts.pricing)
    if (found.length) return setErrors(found)
    go(step + 1)
  }

  async function cancel() {
    if (dirty && !(await confirm({ title: 'Discard this draft?', message: 'Your selections for this new agreement will be cleared.', confirmLabel: 'Discard draft' }))) return
    resetDraft()
    router.push(`${BASE}/register`)
  }

  function submit() {
    if (submitted.current) return
    const incomplete = firstIncompleteStep(draft, facts.pricing)
    if (incomplete) return setErrors([`Complete step ${incomplete}, ${WIZARD_STEPS[incomplete - 1]}, first.`])
    const found = stepErrors(draft, 6, undefined, facts.pricing)
    if (found.length) return setErrors(found)
    submitted.current = true
    setSubmitting(true)
    void submitDraft().then((id) => {
      if (id) router.push(agreementHref(id))
      else { submitted.current = false; setSubmitting(false) }
    })
  }

  const body = [ClientStep, EngagementStep, ScopeStep, CommercialStep, TermsStep, ReviewStep]
  const Step = body[step - 1] ?? ClientStep

  return (
    <>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: 'Commercial' }, { label: 'Agreements', href: BASE }, { label: 'New Agreement' }]} />
          <h1 className="font-brand text-[1.625rem] font-light tracking-tight sm:text-[1.875rem]">Create New Agreement</h1>
          <p className="mt-1 text-sm text-muted-foreground">Drafts last for this browser session. Submitting saves the agreement.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={buttonClass} onClick={() => void cancel()}>Cancel</button>
          <button type="button" className={buttonClass} disabled={!dirty} onClick={() => notify('Draft kept for this browser session only.')}>Save draft</button>
        </div>
      </header>

      <ol className="mb-5 flex gap-1 overflow-x-auto" aria-label="Progress">
        {WIZARD_STEPS.map((label, index) => {
          const number = index + 1
          const done = number < step
          return (
            <li key={label} className="min-w-24 flex-1">
              <button type="button" disabled={!done} aria-current={number === step ? 'step' : undefined} onClick={() => go(number)} className="flex w-full flex-col items-center gap-1.5 text-xs focus-visible:outline-2 focus-visible:outline-brand">
                <span className="flex w-full items-center">
                  <span aria-hidden="true" className={cn('h-px flex-1', index === 0 ? 'invisible' : number <= step ? 'bg-brand' : 'bg-border')} />
                  <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors', number <= step ? 'border-brand bg-brand text-brand-foreground' : 'border-border')}>
                    {done ? <Check className="size-4" aria-hidden="true" /> : number}
                  </span>
                  <span aria-hidden="true" className={cn('h-px flex-1', number === WIZARD_STEPS.length ? 'invisible' : done ? 'bg-brand' : 'bg-border')} />
                </span>
                <span className={cn(number === step ? 'font-medium text-foreground' : 'text-muted-foreground')}>{label}{done ? <span className="sr-only"> (completed)</span> : null}</span>
              </button>
            </li>
          )
        })}
      </ol>

      <h2 ref={heading} tabIndex={-1} className="sr-only">Step {step}: {WIZARD_STEPS[step - 1]}</h2>
      <div key={step} className="unison-view-fade grid items-start gap-4 xl:grid-cols-[2fr_1fr]">
        <Step draft={draft} facts={facts} setDraft={(patch) => { setErrors([]); setDraft(patch) }} go={go} existing={agreements.filter((a) => a.clientId === draft.clientId && a.status === 'Active').length} />
      </div>

      {errors.length ? <ul role="alert" className="mt-3 border border-destructive/40 px-4 py-2 text-sm text-destructive">{errors.map((error) => <li key={error}>{error}</li>)}</ul> : null}

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-sm text-muted-foreground">Step {step} of {WIZARD_STEPS.length}</p>
        <div className="flex gap-2">
          {step > 1 ? <button type="button" className={buttonClass} onClick={() => go(step - 1)}>Back</button> : null}
          {step < 6
            ? <button type="button" className={primaryClass} onClick={next}>Continue to {WIZARD_STEPS[step]} <ArrowRight className="size-4" aria-hidden="true" /></button>
            : <button type="button" className={primaryClass} disabled={submitting} aria-busy={submitting} onClick={submit}>Submit for Approval <Send className="size-4" aria-hidden="true" /></button>}
        </div>
      </footer>
    </>
  )
}

type StepProps = { draft: Draft; facts: Facts; setDraft: (patch: Partial<Draft>) => void; go: (step: number) => void; existing: number }

function ClientCard({ facts }: { facts: Facts }) {
  return facts.client ? (
    <div className="flex items-center gap-3 px-4 py-3">
      <span aria-hidden="true" className="flex size-12 items-center justify-center bg-brand text-base font-medium text-brand-foreground">{facts.client.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
      <span>
        <span className="font-brand block text-base">{facts.client.name}</span>
        <span className="block text-xs text-muted-foreground">Client reference: {facts.client.reference}</span>
      </span>
    </div>
  ) : <Empty title="No client selected" />
}

const choice = (selected: boolean) => cn('flex w-full cursor-pointer items-start gap-3 border px-4 py-3 transition-colors focus-within:ring-2 focus-within:ring-ring', selected ? 'border-brand bg-brand-soft' : 'border-border hover:bg-muted/60')

// ---- 1. Client ----

function ClientStep({ draft, facts, setDraft, existing }: StepProps) {
  const { clients } = useAgreements()
  const [query, setQuery] = useState('')
  const [show, setShow] = useState('Active')
  const rows = clients.filter((c) => c.status !== 'Archived' && (!show || c.status === show) && `${c.name} ${c.industry} ${c.reference}`.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <>
      <Panel title="Select client" note="From UNISON's clients." flush>
        <div className="flex flex-wrap gap-2 border-b border-border p-3">
          <SearchBox label="Search existing clients" value={query} onChange={setQuery} />
          <Filter label="Status" value={show} options={['Active', 'Onboarding']} onChange={setShow} />
        </div>
        <fieldset className="max-h-96 overflow-y-auto">
          <legend className="sr-only">Client</legend>
          {rows.map((c) => (
            <label key={c.id} className={cn(choice(draft.clientId === c.id), 'border-x-0 border-t-0 py-2.5')}>
              <input type="radio" name="client" checked={draft.clientId === c.id} onChange={() => setDraft({ clientId: c.id })} className="mt-1 accent-brand" />
              <span className="grid flex-1 gap-x-3 text-sm sm:grid-cols-[2fr_2fr_2fr_auto]">
                <span>{c.name}</span><span className="text-muted-foreground">{c.industry}</span><span className="text-muted-foreground">{c.manager}</span><span className="justify-self-start"><Badge>{c.status}</Badge></span>
              </span>
            </label>
          ))}
          {rows.length === 0 ? <Empty title="No matching clients" /> : null}
        </fieldset>
      </Panel>
      <Panel title="Selected client" flush>
        <ClientCard facts={facts} />
        {facts.client ? (
          <>
            <Rows items={[['Status', facts.client.status], ['Industry', facts.client.industry], ['Relationship owner', facts.client.manager], ['Existing active agreements', existing]]} />
            <p className="px-4 py-3 text-xs text-muted-foreground">Client information is managed in <Link href="/operations/clients" className={linkClass}>Clients</Link>.</p>
          </>
        ) : null}
      </Panel>
    </>
  )
}

// ---- 2. Engagement ----

function EngagementStep({ draft, facts, setDraft }: StepProps) {
  const engagement = facts.engagement
  return (
    <>
      <Panel title="Select partnership" note="Source: LOGIC ONE price list.">
        <fieldset className="space-y-2">
          <legend className="sr-only">Engagement</legend>
          {facts.pricing.engagements.map((item) => (
            <label key={item.id} className={choice(draft.engagementId === item.id)}>
              <input type="radio" name="engagement" checked={draft.engagementId === item.id} onChange={() => setDraft({ engagementId: item.id, template: templatesFor(item)[0], renewalMethod: item.id === 'project' ? 'No renewal' : 'Review before expiry' })} className="mt-1 accent-brand" />
              <span><span className="font-brand block text-sm font-medium">{item.name}</span><span className="block text-xs text-muted-foreground">{item.description}</span></span>
            </label>
          ))}
        </fieldset>
      </Panel>
      <Panel title="Selected partnership" flush>
        <ClientCard facts={facts} />
        {engagement ? (
          <>
            <Rows items={[
              ['Partnership', engagement.name],
              ...(engagement.monthlyRetainer === null ? [] : [['Monthly retainer', money(engagement.monthlyRetainer)] as [string, ReactNode]]),
              ...(engagement.monthlyCredits === null ? [] : [['Monthly credits', engagement.monthlyCredits] as [string, ReactNode]]),
              ['Billing', engagement.billingCycle], ['Implementation fee', engagement.monthlyRetainer === null ? 'From the chosen projects' : engagement.implementationFee === null ? 'Not set in LOGIC ONE' : money(engagement.implementationFee)], ['Source', engagement.ruleVersion],
            ]} />
            <p className="px-4 py-3 text-xs text-muted-foreground">Final commercial terms are confirmed in step 4.</p>
          </>
        ) : <Empty title="Select an engagement" />}
      </Panel>
    </>
  )
}

// ---- 3. Scope ----

function ScopeStep({ draft, facts, setDraft }: StepProps) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [viewing, setViewing] = useState(false)
  const catalogue = facts.pricing.catalogue
  const rows = catalogue.filter((s) => (!category || s.category === category) && s.name.toLowerCase().includes(query.trim().toLowerCase()))
  const toggle = (id: string) => setDraft({ serviceIds: draft.serviceIds.includes(id) ? draft.serviceIds.filter((item) => item !== id) : [...draft.serviceIds, id] })
  return (
    <>
      <Panel title="Select products and services" note="Source: LOGIC ONE projects." flush>
        <div className="flex flex-wrap gap-2 border-b border-border p-3">
          <SearchBox label="Search catalogue" value={query} onChange={setQuery} />
          <Filter label="Category" value={category} options={[...new Set(catalogue.map((s) => s.category))]} onChange={setCategory} />
        </div>
        <fieldset>
          <legend className="sr-only">Services</legend>
          {rows.map((s) => (
            <label key={s.id} className={cn(choice(draft.serviceIds.includes(s.id)), 'border-x-0 border-t-0 py-2.5')}>
              <input type="checkbox" checked={draft.serviceIds.includes(s.id)} onChange={() => toggle(s.id)} className="mt-1 accent-brand" />
              <span className="grid flex-1 grid-cols-[1fr_auto] gap-x-3 text-sm sm:grid-cols-[3fr_1fr_auto]">
                <span>{s.name}</span><span className="hidden text-muted-foreground sm:block">{s.category}</span><span className="tabular-nums">{s.price == null ? 'No approved price' : money(s.price)}</span>
              </span>
            </label>
          ))}
          {rows.length === 0 ? <Empty title="No matching services">{catalogue.length === 0 ? 'LOGIC ONE has no active projects.' : 'Try a different search.'}</Empty> : null}
        </fieldset>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
          <button type="button" className={buttonClass} onClick={() => setViewing(true)}>View catalogue item</button>
          <span aria-live="polite" className="text-muted-foreground">{draft.serviceIds.length} services selected</span>
        </div>
      </Panel>
      <Panel title="Selected scope" flush>
        <ClientCard facts={facts} />
        {facts.services.length ? (
          <Rows items={facts.services.map((s) => [s.name, s.price == null ? 'No approved price' : money(s.price)])} total={['Implementation credits', facts.credits]} />
        ) : <Empty title="No services selected" />}
        <Rows items={[['Services selected', facts.services.length], ['Monthly credit allocation', facts.engagement?.monthlyCredits ?? 'Not applicable']]} />
        <p className="px-4 py-3 text-xs text-muted-foreground">Implementation pricing is confirmed in Commercial Terms.</p>
      </Panel>
      {viewing ? (
        <Dialog title="Catalogue" onClose={() => setViewing(false)}>
          <ul className="space-y-3">
            {(facts.services.length ? facts.services : catalogue).map((s) => (
              <li key={s.id}><p className="font-medium">{s.name}</p><p className="text-muted-foreground">{s.description}</p><p className="text-xs text-muted-foreground">{s.category} · {s.credits} implementation credits · {s.price == null ? 'no approved price' : money(s.price)}</p></li>
            ))}
          </ul>
        </Dialog>
      ) : null}
    </>
  )
}

// ---- 4. Commercial terms ----

function CommercialStep({ draft, facts, setDraft }: StepProps) {
  const [asking, setAsking] = useState(false)
  const [note, setNote] = useState(draft.exceptionNote)
  const { engagement, totals } = facts
  const recurring = engagement?.monthlyRetainer !== null && engagement !== undefined
  return (
    <>
      <div className="space-y-4">
        <Panel title="Recurring commercial commitments" note="Source: LOGIC ONE price list." flush>
          {recurring ? (
            <Rows items={[['Monthly retainer (excl. VAT)', money2(totals.retainer)], ['Billing cycle', engagement.billingCycle], ['Monthly credits', engagement.monthlyCredits], ['Credit allocation begins', 'Month 2']]} />
          ) : <Empty title="No recurring commitment">A project engagement has no retainer or monthly credits.</Empty>}
        </Panel>
        <Panel title="Once-off implementation" flush>
          <Rows items={[['Implementation credits', facts.credits], ['Implementation fee', facts.priced ? money2(facts.fee) : 'No approved price'], ['Discount', money2(0)]]} />
          {facts.priced ? null : <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">LOGIC ONE has no approved price for this. Request a pricing exception to agree one before continuing.</p>}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3">
            <button type="button" className={buttonClass} onClick={() => setAsking(true)}>Request pricing exception</button>
            <span className="text-xs text-muted-foreground">{draft.exceptionNote ? 'Exception requested. Standard pricing applies until approved.' : 'Pricing exceptions require approval.'}</span>
          </div>
        </Panel>
      </div>
      <Panel title="Commercial summary" flush>
        <ClientCard facts={facts} />
        <h3 className="unison-section-title border-t border-border px-4 py-2 text-sm">Initial invoice estimate</h3>
        <Rows
          items={[['Monthly retainer', money2(totals.retainer)], ['Once-off implementation', money2(totals.implementation)], ['Subtotal excl. VAT', money2(totals.initialExcl)], [`VAT (${VAT_RATE * 100}%)`, money2(totals.initialVat)]]}
          total={['Total incl. VAT', money2(totals.initialIncl)]}
        />
        {recurring ? (
          <>
            <h3 className="unison-section-title border-t border-border px-4 py-2 text-sm">Recurring monthly estimate</h3>
            <Rows items={[['Retainer excl. VAT', money2(totals.retainer)], [`VAT (${VAT_RATE * 100}%)`, money2(totals.monthlyVat)]]} total={['Total incl. VAT', money2(totals.monthlyIncl)]} />
          </>
        ) : null}
      </Panel>
      {asking ? (
        <Dialog title="Request pricing exception" onClose={() => setAsking(false)} footer={<><button type="button" className={buttonClass} onClick={() => setAsking(false)}>Cancel</button><button type="button" className={primaryClass} disabled={note.trim().length < 10} onClick={() => { setDraft({ exceptionNote: note.trim() }); setAsking(false) }}>Record request</button></>}>
          <label className="block">
            <span className="mb-1 block">Reason (at least 10 characters)</span>
            <textarea className={cn(inputClass, 'py-2')} rows={4} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
          </label>
          <p className="mt-2 text-xs text-muted-foreground">Simulated. The request is noted on the agreement; prices do not change.</p>
        </Dialog>
      ) : null}
    </>
  )
}

// ---- 5. Agreement terms ----

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div><p className="mb-1 text-sm">{label}</p>{children}</div>
}

function TemplatePreview({ draft, facts, onClose }: { draft: Draft; facts: Facts; onClose: () => void }) {
  return (
    <Dialog title={draft.template || 'Agreement preview'} onClose={onClose}>
      <p className="mb-3 border border-border p-3 text-xs text-muted-foreground">Demonstration preview. It is not a contract and no document is generated.</p>
      <Rows items={[
        ['Between', `HIMARK and ${facts.client?.name ?? '—'}`], ['Engagement', facts.engagement?.name ?? '—'], ['Services', facts.services.map((s) => s.name).join(', ') || '—'],
        ['Monthly retainer', retainerText(facts.engagement?.monthlyRetainer)], ['Implementation fee', money2(facts.fee)],
        ['Term', draft.startDate ? `${formatDate(draft.startDate)} – ${formatDate(facts.endDate)}` : '—'], ['Payment terms', draft.paymentTerms], ['Renewal', `${draft.renewalMethod}, ${draft.noticeDays} days' notice`],
      ]} />
    </Dialog>
  )
}

function TermsStep({ draft, facts, setDraft }: StepProps) {
  const [preview, setPreview] = useState(false)
  const select = (label: string, value: string, options: (string | number)[], change: (value: string) => void, suffix = '') => (
    <Field label={label}>
      <Dropdown aria-label={label} value={value} onChange={(event) => change(event.target.value)}>
        {options.map((option) => <option key={option} value={String(option)}>{`${option}${suffix}`}</option>)}
      </Dropdown>
    </Field>
  )
  return (
    <>
      <div className="space-y-4">
        <Panel title="Agreement period">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Commencement date"><DatePicker aria-label="Commencement date" min={currentDate()} value={draft.startDate} onChange={(event) => setDraft({ startDate: event.target.value })} /></Field>
            {select('Duration', String(draft.months), durationOptions, (value) => setDraft({ months: Number(value) }), ' months')}
            <Field label="Expiry date"><input readOnly aria-label="Expiry date" className={inputClass} value={facts.endDate ? formatDate(facts.endDate) : 'Set by date and duration'} /></Field>
            {select('Agreement owner', draft.owner, ownerOptions, (value) => setDraft({ owner: value }))}
          </div>
        </Panel>
        <Panel title="Billing and renewal">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Billing cycle"><input readOnly aria-label="Billing cycle" className={inputClass} value={facts.engagement?.billingCycle ?? ''} /></Field>
            {select('Payment terms', draft.paymentTerms, paymentTermOptions, (value) => setDraft({ paymentTerms: value }))}
            {select('Renewal method', draft.renewalMethod, renewalMethodOptions, (value) => setDraft({ renewalMethod: value }))}
            {select('Renewal notice', String(draft.noticeDays), noticeOptions, (value) => setDraft({ noticeDays: Number(value) }), ' days')}
          </div>
        </Panel>
        <Panel title="Agreement template">
          <div className="flex flex-wrap gap-2">
            <div className="min-w-64 flex-1">
              <Dropdown aria-label="Agreement template" value={draft.template} onChange={(event) => setDraft({ template: event.target.value })} placeholder="Choose a template">
                {templatesFor(facts.engagement).map((template) => <option key={template} value={template}>{template}</option>)}
              </Dropdown>
            </div>
            <button type="button" className={buttonClass} disabled={!draft.template} onClick={() => setPreview(true)}>Preview template</button>
          </div>
        </Panel>
      </div>
      <Panel title="Agreement summary" flush>
        <ClientCard facts={facts} />
        <h3 className="unison-section-title border-t border-border px-4 py-2 text-sm">Key dates</h3>
        <Rows items={[['Commencement date', formatDate(draft.startDate)], ['Expiry date', formatDate(facts.endDate)], ['Renewal review', formatDate(facts.reviewDate)]]} />
        <h3 className="unison-section-title border-t border-border px-4 py-2 text-sm">Commercial commitment</h3>
        <Rows
          items={[['Term', `${draft.months} months`], ['Monthly retainer excl. VAT', retainerText(facts.engagement?.monthlyRetainer)], ['Once-off implementation', money2(facts.totals.implementation)]]}
          total={['Total contracted value excl. VAT', money2(facts.totals.contractedExcl)]}
        />
        <p className="px-4 py-3 text-xs text-muted-foreground">Subject to approval and signature.</p>
      </Panel>
      {preview ? <TemplatePreview draft={draft} facts={facts} onClose={() => setPreview(false)} /> : null}
    </>
  )
}

// ---- 6. Review ----

function ReviewStep({ draft, facts, setDraft, go }: StepProps) {
  const [preview, setPreview] = useState(false)
  const edit = (step: number) => <button type="button" className={cn(linkClass, 'text-xs')} onClick={() => go(step)}>Edit (step {step})</button>
  const checks: [string, boolean][] = [
    ['Client selected', stepErrors(draft, 1).length === 0],
    ['Scope complete', stepErrors(draft, 3).length === 0],
    ['Commercial rules validated', Boolean(facts.engagement)],
    ['Agreement terms complete', stepErrors(draft, 5).length === 0],
  ]
  return (
    <>
      <div className="space-y-4">
        <Panel title="Client & partnership" action={edit(1)} flush>
          <Rows items={[['Client', facts.client ? `${facts.client.name} (${facts.client.reference})` : '—'], ['Partnership', <span key="p" className="inline-flex items-center gap-2">{facts.engagement?.name ?? '—'} <button type="button" className={cn(linkClass, 'text-xs')} onClick={() => go(2)}>Edit (step 2)</button></span>]]} />
        </Panel>
        <Panel title="Scope of services" action={edit(3)} flush>
          <Rows items={facts.services.map((s) => [s.name, `${s.credits} credits`])} total={['Total implementation credits', facts.credits]} />
        </Panel>
        <Panel title="Commercial terms" action={edit(4)} flush>
          <Rows
            items={[['Monthly retainer', `${retainerText(facts.engagement?.monthlyRetainer)}${facts.totals.retainer ? ' excl. VAT' : ''}`], ['Recurring monthly credits', facts.engagement?.monthlyCredits ? `${facts.engagement.monthlyCredits} (from month 2)` : 'Not applicable'], ['Once-off implementation', money2(facts.totals.implementation)], ...(draft.exceptionNote ? [['Pricing exception requested', draft.exceptionNote] as [string, ReactNode]] : [])]}
            total={['First invoice estimate incl. VAT', money2(facts.totals.initialIncl)]}
          />
        </Panel>
        <Panel title="Agreement terms" action={edit(5)} flush>
          <Rows items={[['Term', `${formatDate(draft.startDate)} – ${formatDate(facts.endDate)} (${draft.months} months)`], ['Billing', `${facts.engagement?.billingCycle ?? '—'}, ${draft.paymentTerms}`], ['Renewal', `${draft.renewalMethod}, ${draft.noticeDays} days' notice`], ['Renewal review', formatDate(facts.reviewDate)], ['Template', draft.template || '—']]} />
        </Panel>
        <button type="button" className={buttonClass} onClick={() => setPreview(true)}>Preview agreement</button>
      </div>
      <Panel title="Approval summary" flush>
        <ClientCard facts={facts} />
        <Rows items={[]} total={['Total contracted value excl. VAT', money2(facts.totals.contractedExcl)]} />
        <h3 className="unison-section-title border-t border-border px-4 py-2 text-sm">Validation checks</h3>
        <Rows items={checks.map(([label, ok]) => [label, <Badge key={label}>{ok ? 'Completed' : 'On hold'}</Badge>])} />
        <h3 className="unison-section-title border-t border-border px-4 py-2 text-sm">Approval workflow</h3>
        <Rows items={[['1. Internal approval', 'Pending submission'], ['2. Client signature', 'Awaiting approval'], ['3. Activation', 'Subject to commencement']]} />
        <label className="flex cursor-pointer items-center gap-2 border-t border-border px-4 py-3 text-sm">
          <input type="checkbox" checked={draft.reviewed} onChange={(event) => setDraft({ reviewed: event.target.checked })} className="accent-brand" />
          I have reviewed the agreement details.
        </label>
        <p className="px-4 pb-3 text-xs text-muted-foreground">Checks are illustrative only. Submitting saves the agreement as Pending Internal Approval. It is not sent or signed.</p>
      </Panel>
      {preview ? <TemplatePreview draft={draft} facts={facts} onClose={() => setPreview(false)} /> : null}
    </>
  )
}
