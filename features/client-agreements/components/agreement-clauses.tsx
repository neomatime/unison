'use client'

import { ArrowDown, ArrowUp, FileText, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

import { addClauseAction, addFromLibraryAction, loadClausesAction, moveClauseAction, removeClauseAction, updateClauseAction, type ClausesState } from '../server/clauses'
import { Badge, Panel, buttonClass, inputClass, primaryClass } from './kit'

/** The clauses that make up this agreement's document: typed here or started from the Terms library, then produced as a PDF. */
export function AgreementClauses({ reference }: { reference: string }) {
  const [state, setState] = useState<ClausesState | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<{ id: string; body: string } | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let live = true
    void loadClausesAction(reference).then((next) => { if (live) { setState(next); setLoaded(true) } })
    return () => { live = false }
  }, [reference])

  if (!loaded || !state) return null
  const { clauses, canEdit, frozenVersion, status } = state

  async function run(action: () => Promise<{ error?: string }>, done?: string) {
    setBusy(true)
    setError(null)
    setMessage(null)
    const result = await action()
    if (result.error) setError(result.error)
    else if (done) setMessage(done)
    setState(await loadClausesAction(reference))
    setBusy(false)
    return !result.error
  }

  const pdfName = encodeURIComponent(reference)
  return (
    <Panel
      title="Agreement document"
      note={frozenVersion ? `Version ${frozenVersion} was produced when the agreement went out for signature. It cannot change.` : 'Write the clauses here. The document is produced and frozen when you approve and send the agreement.'}
      action={clauses.length ? <a className={buttonClass} href={`/commercial/agreements/${pdfName}/document/pdf`} target="_blank" rel="noreferrer"><FileText className="size-4" aria-hidden="true" /> {frozenVersion ? `Download version ${frozenVersion}` : 'Download draft PDF'}</a> : undefined}
    >
      {clauses.length ? (
        <ol className="divide-y divide-border">
          {clauses.map((clause, index) => (
            <li key={clause.id} className="flex gap-3 py-3 text-sm">
              <span className="w-6 shrink-0 text-muted-foreground">{index + 1}.</span>
              <div className="min-w-0 flex-1 space-y-2">
                {editing?.id === clause.id ? (
                  <>
                    <textarea className={`${inputClass} min-h-24 py-2`} aria-label={`Clause ${index + 1}`} maxLength={4000} value={editing.body} onChange={(event) => setEditing({ id: clause.id, body: event.target.value })} />
                    <div className="flex gap-2">
                      <button type="button" className={primaryClass} disabled={busy} onClick={() => void run(() => updateClauseAction(clause.id, editing.body)).then((ok) => { if (ok) setEditing(null) })}>Save clause</button>
                      <button type="button" className={buttonClass} disabled={busy} onClick={() => setEditing(null)}>Cancel</button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="whitespace-pre-line">{clause.body}</p>
                    {clause.fromLibrary ? <p className="text-xs text-muted-foreground">From the Terms library{clause.edited ? ', edited here' : ''}</p> : null}
                  </>
                )}
              </div>
              {canEdit && editing?.id !== clause.id ? (
                <div className="flex shrink-0 items-start gap-1">
                  <button type="button" className={buttonClass} disabled={busy || index === 0} aria-label={`Move clause ${index + 1} up`} onClick={() => void run(() => moveClauseAction(reference, clause.id, 'up'))}><ArrowUp className="size-4" aria-hidden="true" /></button>
                  <button type="button" className={buttonClass} disabled={busy || index === clauses.length - 1} aria-label={`Move clause ${index + 1} down`} onClick={() => void run(() => moveClauseAction(reference, clause.id, 'down'))}><ArrowDown className="size-4" aria-hidden="true" /></button>
                  <button type="button" className={buttonClass} disabled={busy} onClick={() => setEditing({ id: clause.id, body: clause.body })}>Edit</button>
                  <button type="button" className={buttonClass} disabled={busy} aria-label={`Remove clause ${index + 1}`} onClick={() => void run(() => removeClauseAction(clause.id))}><Trash2 className="size-4" aria-hidden="true" /></button>
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className="py-2 text-sm text-muted-foreground">No clauses yet. Type them below or start from the Terms library.</p>
      )}
      {canEdit ? (
        <div className="mt-4 space-y-2">
          <textarea className={`${inputClass} min-h-24 py-2`} aria-label="New clause" placeholder="Type a clause, for example: Either party may end this agreement with 90 days written notice." maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primaryClass} disabled={busy || draft.trim().length < 3} onClick={() => void run(() => addClauseAction(reference, draft)).then((ok) => { if (ok) setDraft('') })}>Add clause</button>
            <button type="button" className={buttonClass} disabled={busy} onClick={() => void run(async () => {
              const result = await addFromLibraryAction(reference)
              if (!result.error) setMessage(result.added ? `Added ${result.added} clause${result.added === 1 ? '' : 's'} from the library.${result.skipped ? ` ${result.skipped} skipped because this agreement has no value for a placeholder in them.` : ''}` : `Nothing new to add.${result.skipped ? ` ${result.skipped} skipped because a placeholder has no value here.` : ''}`)
              return result
            })}>Add from the Terms library</button>
          </div>
          <p className="text-xs text-muted-foreground">
            Clauses you type are used exactly as written. Clauses added from the library have their placeholders (client name, dates, credits, notice days) filled in from this agreement.</p>
        </div>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">{status === 'Draft' ? 'You can read the clauses but not change them.' : `Clauses are locked while the agreement is ${status}. Return it to draft to change them.`}</p>
      )}
      {error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}
      {message ? <p role="status" className="mt-3 text-sm text-muted-foreground">{message}</p> : null}
      {frozenVersion ? <p className="mt-3 text-xs text-muted-foreground"><Badge>{`Version ${frozenVersion}`}</Badge> is the copy the client receives.</p> : null}
    </Panel>
  )
}
