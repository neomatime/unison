'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

import { DatePicker } from '@/components/ui/date-picker'
import { currentDate, formatDate } from '../model'
import { cancelTerminationAction, decideTerminationAction, loadTerminationAction, requestTerminationAction, type TerminationView } from '../server/termination'
import { Dialog, buttonClass, inputClass, primaryClass } from './kit'

const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)

/** Asks to end an agreement. Nothing ends until someone with the Approve right agrees. */
export function EndAgreementDialog({ reference, onClose, onDone }: { reference: string; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState('')
  const [effectiveDate, setEffectiveDate] = useState(currentDate())
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  async function send() {
    setBusy(true)
    setError(null)
    const result = await requestTerminationAction(reference, reason, effectiveDate)
    setBusy(false)
    if (result.error) return setError(result.error)
    onDone()
    onClose()
  }
  return (
    <Dialog
      title="End agreement"
      onClose={onClose}
      footer={<>
        <button type="button" className={buttonClass} onClick={onClose} disabled={busy}>Cancel</button>
        <button type="button" className={primaryClass} onClick={() => void send()} disabled={busy || reason.trim().length < 3}>{busy ? 'Sending…' : 'Ask to end agreement'}</button>
      </>}
    >
      <p className="text-muted-foreground">This asks for approval. The agreement stays active until the request is approved. Nothing is sent to the client.</p>
      <label className="mt-4 block text-sm font-medium">Reason
        <textarea className={`${inputClass} mt-1.5 min-h-24 py-2`} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
      </label>
      <label className="mt-4 block text-sm font-medium">Last day of the agreement
        <div className="mt-1.5"><DatePicker aria-label="Last day of the agreement" value={effectiveDate} min={currentDate()} max={addDays(currentDate(), 90)} onChange={(event) => setEffectiveDate(event.target.value)} /></div>
      </label>
      {error ? <p role="alert" className="mt-4 text-sm text-destructive">{error}</p> : null}
    </Dialog>
  )
}

/** The newest request to end this agreement, with approve, reject and withdraw for whoever may. */
export function TerminationBanner({ reference, refreshKey }: { reference: string; refreshKey: number }) {
  const router = useRouter()
  const [view, setView] = useState<TerminationView | null>(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    void loadTerminationAction(reference).then((next) => { if (live) setView(next) })
    return () => { live = false }
  }, [reference, refreshKey])

  if (!view || view.status === 'cancelled') return null
  const current = view
  async function run(action: () => Promise<{ error?: string }>) {
    setBusy(true)
    setError(null)
    const result = await action()
    setBusy(false)
    if (result.error) return setError(result.error)
    setView(await loadTerminationAction(reference))
    router.refresh()
  }
  const tone = current.status === 'pending' ? 'border-amber-500/50 bg-amber-500/10' : 'border-border bg-muted/40'
  return (
    <section className={`mb-4 border p-4 text-sm ${tone}`} aria-label="Request to end this agreement">
      {current.status === 'pending' ? <p className="font-medium">Waiting for approval to end this agreement on {formatDate(current.effectiveDate)}</p> : null}
      {current.status === 'applied' ? <p className="font-medium">Ended. Last day {formatDate(current.effectiveDate)}</p> : null}
      {current.status === 'rejected' ? <p className="font-medium">The request to end this agreement was rejected</p> : null}
      <p className="mt-1 text-muted-foreground">Reason: {current.reason}</p>
      {current.decisionNote ? <p className="mt-1 text-muted-foreground">Note: {current.decisionNote}</p> : null}
      {current.status === 'pending' && (current.canDecide || current.canWithdraw) ? (
        <div className="mt-3 space-y-3">
          {current.canDecide ? <input className={inputClass} aria-label="Note (needed to reject)" placeholder="Note (needed to reject)" maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} /> : null}
          <div className="flex flex-wrap gap-2">
            {current.canDecide ? <button type="button" className={primaryClass} disabled={busy} onClick={() => void run(() => decideTerminationAction(current.id, true, note))}>Approve and end agreement</button> : null}
            {current.canDecide ? <button type="button" className={buttonClass} disabled={busy} onClick={() => void run(() => decideTerminationAction(current.id, false, note))}>Reject</button> : null}
            {current.canWithdraw ? <button type="button" className={buttonClass} disabled={busy} onClick={() => void run(() => cancelTerminationAction(current.id))}>Withdraw request</button> : null}
          </div>
        </div>
      ) : null}
      {error ? <p role="alert" className="mt-2 text-destructive">{error}</p> : null}
    </section>
  )
}
