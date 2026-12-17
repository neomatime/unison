'use client'

import { ArrowLeft, ChevronDown, Pencil } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { useConfirm } from '@/components/shared/confirm-provider'
import { lifecycleActions, money, toCsv, type Agreement } from '../model'
import { useAgreements } from '../store'
import { NewAmendmentDialog } from './amendment-dialogs'
import { EndAgreementDialog, TerminationBanner } from './termination'
import { AgreementStatus, BASE, Breadcrumbs, Empty, Loading, Menu, Tabs, agreementHref, buttonClass, downloadText, primaryClass } from './kit'
import { ActivityTab, CreditsTab, DeliveryTab, DocumentsTab, RenewalsTab } from './tabs-operations'
import { OverviewTab, ScopeTab, TermsTab } from './tabs-commercial'

export const WORKSPACE_TABS = [
  { slug: '', label: 'Overview', Body: OverviewTab },
  { slug: 'terms', label: 'Commercial Terms', Body: TermsTab },
  { slug: 'scope', label: 'Scope of Services', Body: ScopeTab },
  { slug: 'credits', label: 'Credits', Body: CreditsTab },
  { slug: 'delivery', label: 'Delivery', Body: DeliveryTab },
  { slug: 'renewals', label: 'Renewals', Body: RenewalsTab },
  { slug: 'documents', label: 'Documents', Body: DocumentsTab },
  { slug: 'activity', label: 'Activity', Body: ActivityTab },
] as const

export function AgreementWorkspace({ agreementId, tab }: { agreementId: string; tab: string }) {
  const { agreements, clientOf, engagementOf, ready, transition, shortcut, notify } = useAgreements()
  const confirm = useConfirm()
  const [amending, setAmending] = useState(false)
  const [ending, setEnding] = useState(false)
  const [endingKey, setEndingKey] = useState(0)
  const agreement = agreements.find((item) => item.id === agreementId)
  const current = WORKSPACE_TABS.find((item) => item.slug === tab) ?? WORKSPACE_TABS[0]

  if (!ready) return <Loading />
  if (!agreement) {
    return (
      <div className="border border-border bg-card">
        <Empty title="Agreement not found">It may have been removed, or you may not have access to it.</Empty>
        <p className="pb-6 text-center"><Link href={`${BASE}/register`} className={buttonClass}>Back to Agreements</Link></p>
      </div>
    )
  }
  const client = clientOf(agreement.clientId)
  const engagement = engagementOf(agreement.engagementId)
  const Body = current.Body

  async function run(actionId: string, label: string) {
    if (actionId === 'terminate') return setEnding(true)
    const ok = await confirm({ title: `${label}?`, message: 'This changes the agreement\'s status. Nothing is sent, signed or invoiced.', confirmLabel: label, tone: actionId === 'terminate' ? 'danger' : 'default' })
    if (ok) transition(agreementId, actionId)
  }

  const nextStep = agreement.status === 'Draft' || agreement.status === 'Pending Internal Approval' || agreement.status === 'Approved'
    ? { kind: 'send' as const, label: 'Approve and send for signature', message: 'This submits the agreement, records the internal approval, produces the agreement document from its clauses and marks it as sent for signature. Nothing is emailed. Recording an approval needs the Approve right.' }
    : agreement.status === 'Pending Client Signature'
      ? { kind: 'signed' as const, label: 'Record signed', message: 'This marks the agreement as signed and activates it.' }
      : null
  async function runNextStep() {
    if (!nextStep) return
    const ok = await confirm({ title: `${nextStep.label}?`, message: nextStep.message, confirmLabel: nextStep.label, tone: 'default' })
    if (ok) void shortcut(agreementId, nextStep.kind)
  }
  // The steps the two shortcuts replace stay out of the menu.
  const COVERED = ['submit', 'approve', 'send', 'sign']

  const exportSummary = (record: Agreement) => {
    downloadText(`${record.id}-summary.csv`, toCsv([
      ['Agreement', record.id], ['Client', client.name], ['Engagement', engagement.name], ['Status', record.status],
      ['Monthly retainer', record.monthlyRetainer === null ? 'Not applicable' : money(record.monthlyRetainer)], ['Implementation fee', money(record.implementationFee)],
      ['Start', record.startDate], ['End', record.endDate],
    ]), 'text/csv')
    notify('Summary downloaded.')
  }

  return (
    <>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: 'Commercial' }, { label: 'Agreements', href: BASE }, { label: agreement.id }]} />
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-brand text-[1.625rem] font-light tracking-tight sm:text-[1.875rem]">{agreement.id}</h1>
            <AgreementStatus agreement={agreement} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{client.name} <span aria-hidden="true">|</span> {engagement.name} </p>
          <p className="mt-1 text-xs text-muted-foreground">Status and commercial terms are saved. Renewals, documents, credits and delivery on the tabs are simulated.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`${BASE}/register`} className={buttonClass}><ArrowLeft className="size-4" aria-hidden="true" /> Back to Agreements</Link>
          <button type="button" className={primaryClass} onClick={() => (agreement.status === 'Active' ? setAmending(true) : notify('Only an active agreement can be amended.'))}>
            <Pencil className="size-4" aria-hidden="true" /> Amend Agreement
          </button>
          {nextStep ? <button type="button" className={primaryClass} onClick={() => void runNextStep()}>{nextStep.label}</button> : null}
          <Menu
            label="More actions"
            triggerClass={buttonClass}
            trigger={<>More <ChevronDown className="size-4" aria-hidden="true" /></>}
            items={[
              ...lifecycleActions(agreement.status).filter((action) => !COVERED.includes(action.id)).map((action) => ({ label: action.id === 'terminate' ? 'End agreement…' : action.label, danger: action.id === 'terminate', onSelect: () => void run(action.id, action.label) })),
              { label: 'Export summary', onSelect: () => exportSummary(agreement) },
              { label: 'Email to client (needs backend)', onSelect: () => notify('Sending becomes available with backend integration. Nothing was sent.') },
            ]}
          />
        </div>
      </header>
      <TerminationBanner reference={agreement.id} refreshKey={endingKey} />
      <Tabs label="Agreement sections" current={agreementHref(agreement.id, current.slug)} items={WORKSPACE_TABS.map((item) => ({ label: item.label, href: agreementHref(agreement.id, item.slug) }))} />
      <div key={current.slug} className="unison-view-fade space-y-4">
        <Body agreement={agreement} amend={() => (agreement.status === 'Active' ? setAmending(true) : notify('Only an active agreement can be amended.'))} />
      </div>
      {ending ? <EndAgreementDialog reference={agreement.id} onClose={() => setEnding(false)} onDone={() => { setEndingKey((key) => key + 1); notify('Request sent. The agreement stays active until it is approved.') }} /> : null}
      {amending ? <NewAmendmentDialog agreementId={agreement.id} onClose={() => setAmending(false)} /> : null}
    </>
  )
}
