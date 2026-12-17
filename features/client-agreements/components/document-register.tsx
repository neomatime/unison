'use client'

import { useEffect, useState } from 'react'

import { DOCUMENT_TYPES, formatDate } from '../model'
import { addRequiredDocumentAction, changeRequiredDocumentAction, loadRequiredDocumentsAction, type DocumentRegister as Register, type RequiredDocument } from '../server/documents'
import { Badge, Panel, buttonClass, inputClass, primaryClass } from './kit'

/** What this agreement needs before the client is onboarded. Saved agreements only. */
export function DocumentRegister({ reference }: { reference: string }) {
  const [register, setRegister] = useState<Register | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [title, setTitle] = useState('')
  const [type, setType] = useState<string>('Agreement')
  const [mandatory, setMandatory] = useState(true)
  const [open, setOpen] = useState<{ id: string; kind: 'receive' | 'reject' | 'approve' } | null>(null)
  const [version, setVersion] = useState('')
  const [place, setPlace] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let live = true
    void loadRequiredDocumentsAction(reference).then((next) => { if (live) { setRegister(next); setLoaded(true) } })
    return () => { live = false }
  }, [reference])

  if (!loaded || !register) return null
  const { documents, canEdit, canApprove } = register
  const mandatoryTotal = documents.filter((item) => item.mandatory).length
  const mandatoryApproved = documents.filter((item) => item.mandatory && item.status === 'Approved').length

  async function run(action: () => Promise<{ error?: string }>) {
    setBusy(true)
    setError(null)
    const result = await action()
    if (result.error) { setBusy(false); return setError(result.error) }
    setRegister(await loadRequiredDocumentsAction(reference))
    setBusy(false)
    setOpen(null); setVersion(''); setPlace(''); setNote('')
  }

  function actionsFor(item: RequiredDocument) {
    const change = (body: Parameters<typeof changeRequiredDocumentAction>[1]) => run(() => changeRequiredDocumentAction(item.id, body))
    return (
      <div className="flex flex-wrap gap-2">
        {canEdit && (item.status === 'Required' || item.status === 'Rejected') ? <button type="button" className={buttonClass} disabled={busy} onClick={() => setOpen({ id: item.id, kind: 'receive' })}>Mark received</button> : null}
        {canApprove && item.status === 'Received' ? <button type="button" className={primaryClass} disabled={busy} onClick={() => void change({ action: 'approve', note: '' })}>Approve</button> : null}
        {canApprove && item.status === 'Received' ? <button type="button" className={buttonClass} disabled={busy} onClick={() => setOpen({ id: item.id, kind: 'reject' })}>Reject</button> : null}
        {canApprove && item.status === 'Approved' ? <button type="button" className={buttonClass} disabled={busy} onClick={() => void change({ action: 'reopen' })}>Send back</button> : null}
        {canEdit && item.status !== 'Approved' ? <button type="button" className={buttonClass} disabled={busy} onClick={() => void change({ action: 'remove' })}>Remove</button> : null}
      </div>
    )
  }

  return (
    <Panel title="Required documents" note={mandatoryTotal ? `${mandatoryApproved} of ${mandatoryTotal} mandatory documents approved. The client is onboarded only when all are.` : 'No mandatory documents yet. Add what this agreement needs before the client is onboarded.'}>
      {documents.length ? (
        <ul className="divide-y divide-border">
          {documents.map((item) => (
            <li key={item.id} className="space-y-2 py-3 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{item.title} <span className="font-normal text-muted-foreground">· {item.type}{item.mandatory ? ' · mandatory' : ' · optional'}</span></p>
                  {item.version ? <p className="mt-0.5 text-muted-foreground">{item.version} · kept at: {item.locationNote}{item.receivedOn ? ` · received ${formatDate(item.receivedOn)}` : ''}</p> : null}
                  {item.decisionNote ? <p className="mt-0.5 text-muted-foreground">Note: {item.decisionNote}</p> : null}
                </div>
                <Badge>{item.status}</Badge>
              </div>
              {actionsFor(item)}
              {open?.id === item.id && open.kind === 'receive' ? (
                <div className="grid gap-2 sm:grid-cols-[8rem_1fr_auto]">
                  <input className={inputClass} aria-label="Version" placeholder="Version, e.g. v1" maxLength={40} value={version} onChange={(event) => setVersion(event.target.value)} />
                  <input className={inputClass} aria-label="Where the signed copy is kept" placeholder="Where the signed copy is kept" maxLength={300} value={place} onChange={(event) => setPlace(event.target.value)} />
                  <button type="button" className={primaryClass} disabled={busy} onClick={() => void run(() => changeRequiredDocumentAction(item.id, { action: 'receive', version, locationNote: place }))}>Save</button>
                </div>
              ) : null}
              {open?.id === item.id && open.kind === 'reject' ? (
                <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                  <input className={inputClass} aria-label="Reason for rejecting" placeholder="Reason for rejecting" maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
                  <button type="button" className={primaryClass} disabled={busy} onClick={() => void run(() => changeRequiredDocumentAction(item.id, { action: 'reject', note }))}>Reject</button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {canEdit ? (
        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_9rem_auto_auto]">
          <input className={inputClass} aria-label="Document title" placeholder="Document title, e.g. Signed agreement" maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} />
          <select className={inputClass} aria-label="Document type" value={type} onChange={(event) => setType(event.target.value)}>{DOCUMENT_TYPES.map((item) => <option key={item}>{item}</option>)}</select>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={mandatory} onChange={(event) => setMandatory(event.target.checked)} /> Mandatory</label>
          <button type="button" className={buttonClass} disabled={busy || title.trim().length < 3} onClick={() => void run(async () => { const result = await addRequiredDocumentAction(reference, { title, type, mandatory }); if (!result.error) setTitle(''); return result })}>Add document</button>
        </div>
      ) : null}
      {error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}
      <p className="mt-3 text-xs text-muted-foreground">This list records what has arrived and where the signed copy is kept. Files are not uploaded here yet.</p>
    </Panel>
  )
}
