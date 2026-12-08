'use client'

import { useActionState, useEffect, useState } from 'react'

import { area, Feedback } from '@/features/crm-workspace/components/form-parts'
import { WorkspaceSection } from '@/features/crm-workspace/components/workspace-section'
import { saveRelationshipSummaryAction } from '../actions/relationship-summary'
import { MAX_PRIORITIES, SUMMARY_LIMITS, toLines } from '../relationship-summary'

type Props = { clientId: string; factLine: string; summary: string | null; strategicNotes: string | null; keyPriorities: string | null; generalNotes: string | null; canEdit: boolean }

export function RelationshipSummary({ clientId, factLine, summary, strategicNotes, keyPriorities, generalNotes, canEdit }: Props) {
  const [editing, setEditing] = useState(false)
  const [state, action, pending] = useActionState(saveRelationshipSummaryAction.bind(null, clientId), undefined)
  useEffect(() => { if (state?.success) setEditing(false) }, [state])
  const priorities = toLines(keyPriorities)
  const notes = toLines(strategicNotes)
  const empty = !summary && !priorities.length && !notes.length

  return (
    <WorkspaceSection title="Relationship summary" description="Who this client is to HIMARK, and what matters next." action={canEdit && !editing ? <button type="button" onClick={() => setEditing(true)} className="h-9 border border-border px-4 text-sm font-semibold">Edit</button> : null}>
      {editing ? (
        <form action={action} className="space-y-3 bg-muted/20 p-5">
          <label className="block text-xs font-medium text-muted-foreground">Relationship summary
            <textarea name="relationship_summary" defaultValue={summary ?? ''} maxLength={SUMMARY_LIMITS.relationship_summary} rows={4} className={`${area} mt-1`} />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">Key priorities (one per line, up to {MAX_PRIORITIES})
            <textarea name="key_priorities" defaultValue={keyPriorities ?? ''} maxLength={SUMMARY_LIMITS.key_priorities} rows={4} className={`${area} mt-1`} />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">Strategic notes (one per line)
            <textarea name="strategic_notes" defaultValue={strategicNotes ?? ''} maxLength={SUMMARY_LIMITS.strategic_notes} rows={5} className={`${area} mt-1`} />
          </label>
          <div className="flex items-center justify-between gap-3">
            <Feedback state={state} />
            <div className="ml-auto flex gap-2">
              <button type="button" onClick={() => setEditing(false)} className="border border-border px-4 py-2 text-sm font-semibold">Cancel</button>
              <button disabled={pending} className="bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{pending ? 'Saving…' : 'Save'}</button>
            </div>
          </div>
        </form>
      ) : (
        <div className="space-y-4 px-5 py-4 text-sm">
          <p className="whitespace-pre-wrap text-foreground">{summary ?? factLine}</p>
          {priorities.length ? <div><p className="text-xs font-semibold text-muted-foreground">Key priorities</p><ul className="mt-1 list-disc space-y-1 pl-5">{priorities.map((line, index) => <li key={index}>{line}</li>)}</ul></div> : null}
          {notes.length ? <div><p className="text-xs font-semibold text-muted-foreground">Strategic notes</p><ul className="mt-1 list-disc space-y-1 pl-5">{notes.map((line, index) => <li key={index}>{line}</li>)}</ul></div> : null}
          {generalNotes ? <div><p className="text-xs font-semibold text-muted-foreground">Client notes</p><p className="mt-1 whitespace-pre-wrap">{generalNotes}</p></div> : null}
          {empty && canEdit ? <p className="text-muted-foreground">Nothing written yet. Use Edit to add a summary, key priorities and strategic notes.</p> : null}
        </div>
      )}
    </WorkspaceSection>
  )
}
