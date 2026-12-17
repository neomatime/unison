'use client'

import { useState } from 'react'

import { DatePicker } from '@/components/ui/date-picker'
import { Dropdown } from '@/components/ui/select'
import { AMENDMENT_TYPES, currentDate, formatDate, nextAmendmentStatus, type Amendment } from '../model'
import { useAgreements } from '../store'
import { Badge, Dialog, Rows, buttonClass, inputClass, primaryClass } from './kit'

/** Proposes a change to an agreement. Executed terms are never edited directly. */
export function NewAmendmentDialog({ agreementId, onClose }: { agreementId?: string; onClose: () => void }) {
  const { agreements, clientOf, createAmendment } = useAgreements()
  const amendable = agreements.filter((agreement) => agreement.status === 'Active')
  const [target, setTarget] = useState(agreementId ?? '')
  const [type, setType] = useState<Amendment['type']>('Scope Change')
  const [summary, setSummary] = useState('')
  const [effectiveDate, setEffectiveDate] = useState('')
  const [tried, setTried] = useState(false)
  const errors = [
    !target && 'Select an agreement.',
    summary.trim().length < 5 && 'Describe the change (at least 5 characters).',
    !effectiveDate ? 'Enter an effective date.' : effectiveDate < currentDate() && 'The effective date cannot be in the past.',
  ].filter(Boolean)

  function save() {
    setTried(true)
    if (errors.length) return
    createAmendment({ agreementId: target, type, summary: summary.trim(), effectiveDate })
    onClose()
  }

  return (
    <Dialog title="New amendment" onClose={onClose} footer={<><button type="button" className={buttonClass} onClick={onClose}>Cancel</button><button type="button" className={primaryClass} onClick={save}>Create amendment</button></>}>
      <div className="space-y-3">
        <div>
          <p className="mb-1">Agreement</p>
          <Dropdown aria-label="Agreement" value={target} onChange={(event) => setTarget(event.target.value)} disabled={Boolean(agreementId)} placeholder="Select an agreement">
            <option value="">Select an agreement</option>
            {amendable.map((agreement) => <option key={agreement.id} value={agreement.id}>{`${agreement.id} · ${clientOf(agreement.clientId).name}`}</option>)}
          </Dropdown>
        </div>
        <div>
          <p className="mb-1">Amendment type</p>
          <Dropdown aria-label="Amendment type" value={type} onChange={(event) => setType(event.target.value as Amendment['type'])}>
            {AMENDMENT_TYPES.map((item) => <option key={item} value={item}>{item}</option>)}
          </Dropdown>
        </div>
        <label className="block">
          <span className="mb-1 block">Change summary</span>
          <textarea className={`${inputClass} py-2`} rows={3} value={summary} maxLength={300} onChange={(event) => setSummary(event.target.value)} />
        </label>
        <div>
          <p className="mb-1">Effective date</p>
          <DatePicker aria-label="Effective date" value={effectiveDate} min={currentDate()} onChange={(event) => setEffectiveDate(event.target.value)} />
        </div>
        {tried && errors.length ? <ul role="alert" className="text-destructive">{errors.map((error) => <li key={String(error)}>{error}</li>)}</ul> : null}
        <p className="text-xs text-muted-foreground">Simulated: the signed agreement is not changed.</p>
      </div>
    </Dialog>
  )
}

export function AmendmentDetail({ amendmentId, onClose }: { amendmentId: string; onClose: () => void }) {
  const { amendments, advanceAmendment } = useAgreements()
  const amendment = amendments.find((item) => item.id === amendmentId)
  if (!amendment) return null
  const next = nextAmendmentStatus(amendment.status)
  return (
    <Dialog title={amendment.id} onClose={onClose} footer={<><button type="button" className={buttonClass} onClick={onClose}>Close</button>{next ? <button type="button" className={primaryClass} onClick={() => advanceAmendment(amendment.id)}>Move to {next}</button> : null}</>}>
      <p>{amendment.summary}</p>
      <div className="mt-3 border border-border">
        <Rows items={[['Agreement', amendment.agreementId], ['Type', amendment.type], ['Status', <Badge key="s">{amendment.status}</Badge>], ['Signature', amendment.signature], ['Requested', formatDate(amendment.requestedOn)], ['Effective', formatDate(amendment.effectiveDate)], ['Owner', amendment.owner]]} />
      </div>
      <h3 className="unison-section-title mt-4 text-sm">History</h3>
      <ol className="mt-2 space-y-1 text-muted-foreground">
        {amendment.history.map((entry, index) => <li key={index}>{formatDate(entry.date)} · {entry.note}</li>)}
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">Approval and signature steps are simulated. No signature is captured.</p>
    </Dialog>
  )
}
