'use client'

// One in-browser store for every Client Agreements screen, so a change on one screen shows on all of them. It lasts for
// the browser tab's session (sessionStorage). Nothing is sent anywhere.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import * as seed from './data'
import {
  DEMO_TODAY, buildAgreement, emptyDraft, lifecycleActions, nextAmendmentStatus, nextReference,
  type Activity, type Agreement, type AgreementDocument, type Amendment, type Draft, type Renewal,
} from './model'

export type State = {
  agreements: Agreement[]
  renewals: Renewal[]
  amendments: Amendment[]
  documents: AgreementDocument[]
  activity: Activity[]
  draft: Draft
}

const initialState = (): State => ({
  agreements: seed.agreements,
  renewals: seed.renewals,
  amendments: seed.amendments,
  documents: seed.documents,
  activity: seed.activity,
  draft: emptyDraft(),
})

const STORAGE_KEY = 'unison:client-agreements:demo:v1'
const USER = 'You (demo session)'

let sequence = 0
const uid = (prefix: string) => `${prefix}-${Date.now()}-${++sequence}`

function log(state: State, agreementId: string, event: string, category: Activity['category'], details: string): Activity[] {
  const time = new Date().toTimeString().slice(0, 5)
  return [{ id: uid('a'), agreementId, at: `${DEMO_TODAY}T${time}`, event, category, user: USER, details }, ...state.activity]
}

type Api = State & {
  /** False until the session's saved copy has been read, so a saved record is never reported as missing. */
  ready: boolean
  notify: (message: string) => void
  setDraft: (patch: Partial<Draft>) => void
  resetDraft: () => void
  submitDraft: () => string | null
  transition: (agreementId: string, actionId: string) => void
  startRenewal: (agreementId: string) => void
  createAmendment: (input: Pick<Amendment, 'agreementId' | 'type' | 'summary' | 'effectiveDate'>) => void
  advanceAmendment: (amendmentId: string) => void
  addDocument: (agreementId: string, name: string, type: AgreementDocument['type']) => void
  recordActivity: (agreementId: string, event: string, category: Activity['category'], details: string) => void
}

const Store = createContext<Api | null>(null)

export function useAgreements(): Api {
  const value = useContext(Store)
  if (!value) throw new Error('useAgreements must be used inside AgreementsProvider')
  return value
}

export function AgreementsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initialState)
  const [ready, setReady] = useState(false)
  const [toast, setToast] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const latest = useRef(state)
  latest.current = state

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(STORAGE_KEY)
      if (saved) setState({ ...initialState(), ...(JSON.parse(saved) as Partial<State>) })
    } catch { /* a blocked store only means the demo starts fresh */ }
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    try { window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch { /* ignore */ }
  }, [ready, state])

  const notify = useCallback((message: string) => {
    window.clearTimeout(timer.current)
    setToast(message)
    timer.current = window.setTimeout(() => setToast(''), 5000)
  }, [])

  const setDraft = useCallback((patch: Partial<Draft>) => setState((current) => ({ ...current, draft: { ...current.draft, ...patch } })), [])
  const resetDraft = useCallback(() => setState((current) => ({ ...current, draft: emptyDraft() })), [])

  const submitDraft = useCallback(() => {
    const current = latest.current
    const { draft } = current
    const client = seed.clients.find((item) => item.id === draft.clientId)
    const engagement = seed.engagements.find((item) => item.id === draft.engagementId)
    if (!client || !engagement) return null
    const id = nextReference('HIM-AGR', current.agreements.map((item) => item.id))
    const created = buildAgreement(draft, engagement, seed.catalogue, client, id)
    const next: State = {
      ...current,
      agreements: [created, ...current.agreements],
      documents: [{ id: uid('d'), agreementId: id, name: `${draft.template}.pdf`, type: 'Agreement', version: 'v0.1', uploaded: DEMO_TODAY, status: 'Draft' }, ...current.documents],
      activity: log(current, id, 'Submitted for approval', 'Lifecycle', 'Draft → Pending Internal Approval (simulated)'),
      // Clearing the draft here is what stops a second submit creating a second agreement.
      draft: emptyDraft(),
    }
    latest.current = next
    setState(next)
    notify(`${id} created as Pending Internal Approval (simulated).`)
    return id
  }, [notify])

  const transition = useCallback((agreementId: string, actionId: string) => {
    setState((current) => {
      const agreement = current.agreements.find((item) => item.id === agreementId)
      const action = agreement && lifecycleActions(agreement.status).find((item) => item.id === actionId)
      if (!agreement || !action) return current
      const signed = action.to === 'Signed'
      return {
        ...current,
        agreements: current.agreements.map((item) => (item.id === agreementId ? { ...item, status: action.to, signedOn: signed ? DEMO_TODAY : item.signedOn } : item)),
        activity: log(current, agreementId, action.label, 'Lifecycle', `${agreement.status} → ${action.to} (simulated)`),
      }
    })
    notify('Status updated in this demo session. Nothing was sent or signed.')
  }, [notify])

  const startRenewal = useCallback((agreementId: string) => {
    setState((current) => {
      const agreement = current.agreements.find((item) => item.id === agreementId)
      if (!agreement || current.renewals.some((item) => item.agreementId === agreementId)) return current
      const due = agreement.endDate
      const renewal: Renewal = {
        agreementId, stage: 'Assess & prepare', owner: agreement.manager, nextAction: 'Assess the relationship',
        milestones: [
          { name: 'Internal assessment', date: DEMO_TODAY, owner: agreement.manager, status: 'In progress' },
          { name: 'Client discussion', date: due, owner: agreement.manager, status: 'Planned' },
          { name: 'Approval & signature', date: due, owner: 'Commercial', status: 'Planned' },
        ],
      }
      return { ...current, renewals: [renewal, ...current.renewals], activity: log(current, agreementId, 'Renewal plan created', 'Renewals', 'Initial plan (simulated)') }
    })
    notify('Renewal plan prepared in this demo session.')
  }, [notify])

  const createAmendment = useCallback<Api['createAmendment']>((input) => {
    setState((current) => {
      const id = nextReference('HIM-AMN', current.amendments.map((item) => item.id))
      const owner = current.agreements.find((item) => item.id === input.agreementId)?.manager ?? USER
      const created: Amendment = { ...input, id, owner, requestedOn: DEMO_TODAY, status: 'In discussion', signature: 'Not sent', history: [{ date: DEMO_TODAY, note: 'Amendment requested' }] }
      return { ...current, amendments: [created, ...current.amendments], activity: log(current, input.agreementId, 'Amendment requested', 'Amendments', `${id}: ${input.summary}`) }
    })
    notify('Amendment created in this demo session.')
  }, [notify])

  const advanceAmendment = useCallback((amendmentId: string) => {
    setState((current) => {
      const amendment = current.amendments.find((item) => item.id === amendmentId)
      const to = amendment && nextAmendmentStatus(amendment.status)
      if (!amendment || !to) return current
      const signature: Amendment['signature'] = to === 'Active' ? 'Signed' : to === 'Approved' ? 'Awaiting signature' : amendment.signature
      return {
        ...current,
        amendments: current.amendments.map((item) => (item.id === amendmentId ? { ...item, status: to, signature, history: [...item.history, { date: DEMO_TODAY, note: `Moved to ${to} (simulated)` }] } : item)),
        activity: log(current, amendment.agreementId, `Amendment ${to.toLowerCase()}`, 'Amendments', `${amendmentId}: ${amendment.status} → ${to}`),
      }
    })
    notify('Amendment updated in this demo session.')
  }, [notify])

  const addDocument = useCallback<Api['addDocument']>((agreementId, name, type) => {
    setState((current) => ({
      ...current,
      documents: [...current.documents, { id: uid('d'), agreementId, name, type, version: 'v0.1', uploaded: DEMO_TODAY, status: 'Draft' }],
      activity: log(current, agreementId, `${name} added`, 'Documents', 'Name recorded only; the file was not uploaded or stored'),
    }))
    notify('Document listed for this demo session. The file was not uploaded.')
  }, [notify])

  const recordActivity = useCallback<Api['recordActivity']>((agreementId, event, category, details) => {
    setState((current) => ({ ...current, activity: log(current, agreementId, event, category, details) }))
  }, [])

  const value = useMemo<Api>(
    () => ({ ...state, ready, notify, setDraft, resetDraft, submitDraft, transition, startRenewal, createAmendment, advanceAmendment, addDocument, recordActivity }),
    [state, ready, notify, setDraft, resetDraft, submitDraft, transition, startRenewal, createAmendment, advanceAmendment, addDocument, recordActivity],
  )

  return (
    <Store.Provider value={value}>
      {children}
      <div aria-live="polite" role="status" className="pointer-events-none fixed right-4 bottom-4 z-[90] max-w-sm">
        {toast ? <p className="unison-menu-enter pointer-events-auto border border-brand/40 bg-popover px-4 py-3 text-sm text-popover-foreground shadow-xl">{toast}</p> : null}
      </div>
    </Store.Provider>
  )
}
