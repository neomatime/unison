'use client'

import { Lock } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { cn } from '@/lib/utils'
import { catalogue } from '../data'
import { VAT_RATE, addDays, commercials, currentDate, daysBetween, formatDate, isExecuted, money, type Agreement } from '../model'
import { useAgreements } from '../store'
import { Badge, DataTable, Empty, Panel, Progress, Rows, Stats, agreementHref, buttonClass, engagementOf, linkClass } from './kit'
import { creditPosition, deliveryProgress } from './tabs-operations'

export type TabProps = { agreement: Agreement; amend: () => void }

const serviceOf = (id: string) => catalogue.find((item) => item.id === id)!
const orDash = (value: number | null, format: (n: number) => string = String) => (value === null ? 'Not applicable' : format(value))
const more = (agreement: Agreement, tab: string, label: string) => <Link href={agreementHref(agreement.id, tab)} className={cn(linkClass, 'text-xs')}>{label}</Link>

// ---- Overview ----

export function OverviewTab({ agreement, amend }: TabProps) {
  const { activity, documents, renewals, clientOf, notify } = useAgreements()
  const client = clientOf(agreement.clientId)
  const totals = commercials(agreement)
  const credits = creditPosition(agreement)
  const delivery = deliveryProgress(agreement.id)
  const renewal = renewals.find((r) => r.agreementId === agreement.id)
  const recent = activity.filter((a) => a.agreementId === agreement.id).slice(0, 3)
  const files = documents.filter((d) => d.agreementId === agreement.id).slice(0, 3)
  const reviewDate = addDays(agreement.endDate, -agreement.noticeDays)
  return (
    <>
      <Stats items={[
        { label: 'Monthly retainer', value: orDash(agreement.monthlyRetainer, money), detail: 'excl. VAT' },
        { label: 'Monthly credits', value: agreement.monthlyCredits ?? 'Not applicable' },
        { label: agreement.months >= 12 ? 'Annual retainer value' : 'Retainer value', value: money(totals.annualRetainer) },
        { label: 'Total contracted', value: money(totals.contractedExcl), detail: 'excl. VAT' },
        { label: 'Term', value: `${agreement.months} months` },
        { label: 'End date', value: formatDate(agreement.endDate), detail: `Started ${formatDate(agreement.startDate)}` },
      ]} />
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Agreement summary" flush>
          <Rows items={[['Client', `${client.name} (${client.reference})`], ['Industry', client.industry], ['Partnership', engagementOf(agreement.engagementId).short], ['Status', agreement.status], ['Relationship manager', agreement.manager], ['Commercial owner', agreement.commercialOwner], ['Renewal type', `${agreement.renewalMethod} (${agreement.noticeDays}-day notice)`]]} />
        </Panel>
        <Panel title="Credit usage" note="Current month" action={more(agreement, 'credits', 'View details')}>
          {agreement.monthlyCredits === null ? <Empty title="No recurring credits">This engagement is project based.</Empty> : (
            <div className="space-y-3">
              <p className="font-brand text-3xl font-light tabular-nums">{credits.utilisation}% <span className="text-sm text-muted-foreground">utilisation</span></p>
              <Progress value={credits.utilisation} label="Credit utilisation" />
              <Rows items={[['Monthly allocation', credits.allocation], ['Consumed', credits.consumed], ['Remaining', credits.remaining], ['Additional purchased', credits.purchased]]} />
            </div>
          )}
        </Panel>
        <Panel title="Actions">
          <div className="flex flex-col gap-2">
            <button type="button" className={buttonClass} onClick={amend}>Create amendment</button>
            <Link href={agreementHref(agreement.id, 'renewals')} className={buttonClass}>Start renewal</Link>
            {['Record credit purchase', 'Log engagement', 'Change relationship manager'].map((label) => (
              <button key={label} type="button" className={buttonClass} onClick={() => notify(`${label} becomes available with backend integration.`)}>{label}</button>
            ))}
          </div>
        </Panel>
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Scope of services" action={more(agreement, 'scope', 'View full scope')} flush>
          <Rows items={agreement.services.map((s) => [serviceOf(s.serviceId).name, <Badge key={s.serviceId}>{s.status}</Badge>])} />
        </Panel>
        <Panel title="Delivery overview" note="Simulated HiVE records" action={more(agreement, 'delivery', 'View delivery')}>
          {delivery.projects === 0 ? <Empty title="No delivery records yet" /> : (
            <div className="space-y-3">
              <p className="font-brand text-3xl font-light tabular-nums">{delivery.percent}% <span className="text-sm text-muted-foreground">of milestones</span></p>
              <Progress value={delivery.percent} label="Delivery progress" />
              <Rows items={[['Projects', delivery.projects], ['In progress', delivery.inProgress], ['Planned', delivery.planned], ['Completed', delivery.completed]]} />
            </div>
          )}
        </Panel>
        <Panel title="Key documents" action={more(agreement, 'documents', 'View all')} flush>
          {files.length ? <Rows items={files.map((d) => [d.name, <Badge key={d.id}>{d.status}</Badge>])} /> : <Empty title="No documents" />}
        </Panel>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Renewal information" action={more(agreement, 'renewals', 'Open renewal')} flush>
          <Rows items={[['Renewal review date', formatDate(reviewDate)], ['Days until review', Math.max(0, daysBetween(currentDate(), reviewDate))], ['Notice period', `${agreement.noticeDays} days`], ['Renewal stage', renewal?.stage ?? 'Not started'], ['Renewal owner', renewal?.owner ?? agreement.manager]]} />
        </Panel>
        <Panel title="Recent activity" action={more(agreement, 'activity', 'View all')} flush>
          {recent.length ? <Rows items={recent.map((a) => [a.event, `${formatDate(a.at)} · ${a.user}`])} /> : <Empty title="No activity yet" />}
        </Panel>
      </div>
    </>
  )
}

// ---- Commercial terms ----

export function TermsTab({ agreement, amend }: TabProps) {
  const totals = commercials(agreement)
  const executed = isExecuted(agreement.status)
  const retainerShare = totals.contractedExcl ? Math.round((totals.retainerTotal / totals.contractedExcl) * 100) : 0
  // Once-off fee in three equal milestones; the last takes the rounding.
  const part = Math.floor(totals.implementation / 3)
  const schedule = [0, 14, 30].map((offset, index) => ({
    name: `Implementation – Milestone ${index + 1}`,
    amount: index === 2 ? totals.implementation - part * 2 : part,
    due: addDays(agreement.startDate, offset),
  }))
  return (
    <>
      <p className="flex flex-wrap items-center gap-2 border border-border bg-card px-4 py-2.5 text-sm">
        <Lock className="size-4 text-muted-foreground" aria-hidden="true" />
        {executed ? 'These terms are signed and read-only. Changes go through an amendment.' : 'Proposed terms, not yet signed.'}
        {agreement.status === 'Active' ? <button type="button" className={linkClass} onClick={amend}>Propose amendment</button> : null}
      </p>
      <Stats items={[
        { label: 'Monthly retainer', value: orDash(agreement.monthlyRetainer, money), detail: 'excl. VAT' },
        { label: 'Implementation fee', value: money(totals.implementation), detail: 'excl. VAT' },
        { label: 'Monthly credits', value: agreement.monthlyCredits ?? 'Not applicable' },
        { label: 'Total contracted value', value: money(totals.contractedExcl), detail: 'excl. VAT' },
      ]} />
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <Panel title="Commercial breakdown" note="The agreed commercial terms." flush>
          <Rows items={[
            ['Monthly retainer', `${orDash(agreement.monthlyRetainer, money)}${agreement.monthlyRetainer === null ? '' : ' · monthly, in advance'}`],
            ['Implementation fee', `${money(agreement.implementationFee)} · once-off`],
            ['Discount', money(agreement.discount)],
            ['Credit rate', `${money(agreement.creditRate)} per credit`],
            ['Monthly credit allocation', agreement.monthlyCredits === null ? 'Not applicable' : `${agreement.monthlyCredits} credits, from month 2`],
            ['Billing', agreement.billingCycle],
            ['VAT', `${VAT_RATE * 100}% on all fees`],
            ['Pricing exception', agreement.pricingException ?? 'None'],
            ['Commercial rule version', agreement.ruleVersion],
          ]} />
        </Panel>
        <Panel title="Agreement value" note="Contracted value over the term." flush>
          <div className="space-y-2 p-4">
            <p className="font-brand text-3xl font-light tabular-nums">{money(totals.contractedExcl)}</p>
            <Progress value={retainerShare} label="Retainer share of contracted value" />
            <p className="text-xs text-muted-foreground">Retainer {retainerShare}% · Implementation {100 - retainerShare}%</p>
          </div>
          <Rows
            items={[[`Retainer (${agreement.months} months)`, money(totals.retainerTotal)], ['Implementation, once-off', money(totals.implementation)], ['VAT', money(totals.contractedExcl * VAT_RATE, true)]]}
            total={['Total incl. VAT', money(totals.contractedExcl * (1 + VAT_RATE), true)]}
          />
        </Panel>
      </div>
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <Panel title="Payment schedule" note="Illustrative. No invoices are raised." flush>
          <DataTable caption="Payment schedule" rows={[...schedule, ...(agreement.monthlyRetainer === null ? [] : [{ name: 'Monthly retainer (recurring)', amount: agreement.monthlyRetainer, due: '' }])]} rowKey={(r) => r.name} columns={[
            { key: 'name', label: 'Milestone', cell: (r) => r.name },
            { key: 'amount', label: 'Amount excl. VAT', cell: (r) => money(r.amount), align: 'right' },
            { key: 'due', label: 'Due', cell: (r) => (r.due ? formatDate(r.due) : '1st of each month') },
          ]} />
        </Panel>
        <Panel title="Contractual terms" flush>
          <Rows items={[['Agreement term', `${agreement.months} months`], ['Commencement', formatDate(agreement.startDate)], ['Expiry', formatDate(agreement.endDate)], ['Renewal', agreement.renewalMethod], ['Notice period', `${agreement.noticeDays} days`], ['Payment terms', `${agreement.paymentTerms} from invoice date`], ['Template', agreement.template], ['Currency', 'ZAR (South African Rand)']]} />
        </Panel>
      </div>
    </>
  )
}

// ---- Scope of services ----

export function ScopeTab({ agreement, amend }: TabProps) {
  const [selected, setSelected] = useState(agreement.services[0]?.serviceId ?? '')
  const service = agreement.services.find((s) => s.serviceId === selected) ?? agreement.services[0]
  const count = (status: string) => agreement.services.filter((s) => s.status === status).length
  return (
    <>
      <Stats items={[
        { label: 'Services', value: agreement.services.length },
        { label: 'In delivery', value: count('In delivery') },
        { label: 'Planned', value: count('Planned') },
        { label: 'On hold', value: count('On hold') },
        { label: 'Implementation credits', value: agreement.services.reduce((sum, s) => sum + s.credits, 0) },
      ]} />
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <Panel title="Included services" note="Catalogue definitions simulated from LOGIC ONE." action={<button type="button" className={cn(buttonClass, 'h-9')} onClick={amend}>Add service by amendment</button>} flush>
          <DataTable caption="Included services" rows={agreement.services} rowKey={(s) => s.serviceId} columns={[
            { key: 'name', label: 'Service', cell: (s) => <button type="button" aria-pressed={service?.serviceId === s.serviceId} onClick={() => setSelected(s.serviceId)} className={cn(linkClass, 'text-left', service?.serviceId === s.serviceId && 'font-medium underline')}>{serviceOf(s.serviceId).name}</button>, sort: (s) => serviceOf(s.serviceId).name },
            { key: 'category', label: 'Category', cell: (s) => serviceOf(s.serviceId).category, sort: (s) => serviceOf(s.serviceId).category },
            { key: 'ref', label: 'Scope ref', cell: (s) => `${agreement.id}/${s.serviceId.toUpperCase()}` },
            { key: 'credits', label: 'Credits', cell: (s) => s.credits, sort: (s) => s.credits, align: 'right' },
            { key: 'status', label: 'Status', cell: (s) => <Badge>{s.status}</Badge> },
          ]} />
        </Panel>
        {service ? (
          <Panel title={serviceOf(service.serviceId).name} note={serviceOf(service.serviceId).description} flush>
            <Rows items={[['Category', serviceOf(service.serviceId).category], ['Delivery owner', serviceOf(service.serviceId).owner], ['Start date', formatDate(service.startDate)], ['Target completion', formatDate(service.targetDate)], ['Allocated credits', service.credits]]} />
            <h3 className="unison-section-title border-t border-border px-4 py-2 text-sm">Deliverables · {service.deliverables.filter((d) => d.done).length} of {service.deliverables.length} completed</h3>
            {service.deliverables.length
              ? <Rows items={service.deliverables.map((d) => [d.name, `${d.done ? 'Completed' : 'Due'} · ${formatDate(d.date)}`])} />
              : <p className="px-4 pb-4 text-sm text-muted-foreground">Deliverables are agreed during onboarding.</p>}
          </Panel>
        ) : <Panel title="Service detail"><Empty title="No services in scope" /></Panel>}
      </div>
    </>
  )
}
