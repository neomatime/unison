'use client'

// One in-browser store for every Agreements screen, so a change on one screen shows on all of them.
// Agreements and clients are real: they arrive from the server (the layout reads the database) and are saved by server actions.
// Renewals, amendments, documents and activity are still simulated and last only for this browser tab's session (sessionStorage).
// The draft of a new agreement lives in the same place so it survives moving between steps.
import { useRouter } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import {
  buildAgreement, currentDate, emptyDraft, nextAmendmentStatus, nextReference,
  type Activity, type Agreement, type AgreementDocument, type AgreementStatus, type Amendment, type CatalogueService, type Client, type Draft, type Engagement, type Pricing, type Renewal,
} from './model'
import { createAgreementAction, transitionAgreementAction } from './server/actions'
import { approveAndSendAction, recordSignedAction } from './server/clauses'

export type State = {
  renewals: Renewal[]
  amendments: Amendment[]
  documents: AgreementDocument[]
  activity: Activity[]
  draft: Draft
}

const initialState = (): State => ({ renewals: [], amendments: [], documents: [], activity: [], draft: emptyDraft() })

const STORAGE_KEY = 'unison:agreements:session:v2'
const unknownEngagement = (id: string): Engagement => ({ id, name: id, short: id, description: '', monthlyRetainer: null, monthlyCredits: null, billingCycle: 'Monthly', ruleVersion: '', implementationFee: null, implementationCredits: null })
const UNKNOWN_CLIENT: Client = { id: '', reference: '—', name: 'Client unavailable', industry: '—', manager: '—', status: 'Archived' }
const USER = 'You (demo session)'

let sequence = 0
const uid = (prefix: string) => `${prefix}-${Date.now()}-${++sequence}`

function log(state: State, agreementId: string, event: string, category: Activity['category'], details: string): Activity[] {
  const time = new Date().toTimeString().slice(0, 5)
  return [{ id: uid('a'), agreementId, at: `${currentDate()}T${time}`, event, category, user: USER, details }, ...state.activity]
}

type Api = State & {
  agreements: Agreement[]
  clients: Client[]
  clientOf: (id: string) => Client
  /** What LOGIC ONE offers right now, or null (with the reason in `pricingError`) when it could not be reached. */
  pricing: Pricing | null
  pricingError: string | null
  /** Looks up by LOGIC ONE plan code; an agreement whose plan has since left the price list still shows its code. */
  engagementOf: (id: string) => Engagement
  serviceOf: (id: string) => CatalogueService
  /** False until the session's saved copy has been read, so a saved record is never reported as missing. */
  ready: boolean
  notify: (message: string) => void
  setDraft: (patch: Partial<Draft>) => void
  resetDraft: () => void
  submitDraft: () => Promise<string | null>
  transition: (agreementId: string, actionId: string) => Promise<void>
  /** The two shortcuts: approve and send for signature, and record signed (which also activates). */
  shortcut: (agreementId: string, kind: 'send' | 'signed') => Promise<void>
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

export function AgreementsProvider({ children, agreements: saved, clients, pricing, pricingError }: { children: ReactNode; agreements: Agreement[]; clients: Client[]; pricing: Pricing | null; pricingError: string | null }) {
  const router = useRouter()
  const [state, setState] = useState<State>(initialState)
  // What the server has confirmed since the page data was read, so a new or moved agreement shows before the refresh lands.
  const [added, setAdded] = useState<Agreement[]>([])
  const [moved, setMoved] = useState<Record<string, AgreementStatus>>({})
  useEffect(() => { setAdded([]); setMoved({}) }, [saved])
  const agreements = useMemo(() => {
    const known = new Set(saved.map((item) => item.id))
    return [...added.filter((item) => !known.has(item.id)), ...saved].map((item) => (moved[item.id] ? { ...item, status: moved[item.id] } : item))
  }, [saved, added, moved])
  const engagementOf = useCallback((id: string) => pricing?.engagements.find((item) => item.id === id) ?? unknownEngagement(id), [pricing])
  const serviceOf = useCallback((id: string): CatalogueService => pricing?.catalogue.find((item) => item.id === id) ?? { id, name: id, category: 'Project', credits: 0, description: '', owner: 'Delivery' }, [pricing])
  const clientOf = useCallback((id: string) => clients.find((client) => client.id === id) ?? UNKNOWN_CLIENT, [clients])
  const [ready, setReady] = useState(false)
  const [toast, setToast] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const latest = useRef({ ...state, agreements })
  latest.current = { ...state, agreements }

  useEffect(() => {
    try {
      const savedState = window.sessionStorage.getItem(STORAGE_KEY)
      if (savedState) setState({ ...initialState(), ...(JSON.parse(savedState) as Partial<State>) })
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

  const submitDraft = useCallback(async () => {
    const { draft } = latest.current
    const result = await createAgreementAction(draft)
    if (result.error !== undefined) {
      notify(result.error)
      return null
    }
    const client = clients.find((item) => item.id === draft.clientId)
    const engagement = pricing?.engagements.find((item) => item.id === draft.engagementId)
    if (client && engagement && pricing) {
      const built = buildAgreement(draft, engagement, pricing.catalogue, client, result.reference)
      setAdded((current) => [built, ...current])
    }
    // Clearing the draft here, only once the server has saved it, is what stops a second submit creating a second agreement.
    setState((current) => ({ ...current, draft: emptyDraft() }))
    notify(`${result.reference} saved as Pending Internal Approval. Nothing was sent or signed.`)
    router.refresh()
    return result.reference
  }, [notify, clients, pricing, router])

  const transition = useCallback(async (agreementId: string, actionId: string) => {
    const result = await transitionAgreementAction(agreementId, actionId)
    if (result.error !== undefined) return notify(result.error)
    setMoved((current) => ({ ...current, [agreementId]: result.status }))
    notify(`Status changed to ${result.status}. Nothing was sent, signed or invoiced.`)
    router.refresh()
  }, [notify, router])

  const shortcut = useCallback(async (agreementId: string, kind: 'send' | 'signed') => {
    const result = kind === 'send' ? await approveAndSendAction(agreementId) : await recordSignedAction(agreementId)
    if (result.error !== undefined) {
      notify(result.error)
      router.refresh()
      return
    }
    setMoved((current) => ({ ...current, [agreementId]: result.status }))
    notify(kind === 'send' ? 'Approved and marked as sent for signature. The agreement document is on the Documents tab. Nothing was emailed.' : 'Marked as signed and activated.')
    router.refresh()
  }, [notify, router])

  const startRenewal = useCallback((agreementId: string) => {
    setState((current) => {
      const agreement = latest.current.agreements.find((item) => item.id === agreementId)
      if (!agreement || current.renewals.some((item) => item.agreementId === agreementId)) return current
      const due = agreement.endDate
      const renewal: Renewal = {
        agreementId, stage: 'Assess & prepare', owner: agreement.manager, nextAction: 'Assess the relationship',
        milestones: [
          { name: 'Internal assessment', date: currentDate(), owner: agreement.manager, status: 'In progress' },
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
      const owner = latest.current.agreements.find((item) => item.id === input.agreementId)?.manager ?? USER
      const created: Amendment = { ...input, id, owner, requestedOn: currentDate(), status: 'In discussion', signature: 'Not sent', history: [{ date: currentDate(), note: 'Amendment requested' }] }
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
        amendments: current.amendments.map((item) => (item.id === amendmentId ? { ...item, status: to, signature, history: [...item.history, { date: currentDate(), note: `Moved to ${to} (simulated)` }] } : item)),
        activity: log(current, amendment.agreementId, `Amendment ${to.toLowerCase()}`, 'Amendments', `${amendmentId}: ${amendment.status} → ${to}`),
      }
    })
    notify('Amendment updated in this demo session.')
  }, [notify])

  const addDocument = useCallback<Api['addDocument']>((agreementId, name, type) => {
    setState((current) => ({
      ...current,
      documents: [...current.documents, { id: uid('d'), agreementId, name, type, version: 'v0.1', uploaded: currentDate(), status: 'Draft' }],
      activity: log(current, agreementId, `${name} added`, 'Documents', 'Name recorded only; the file was not uploaded or stored'),
    }))
    notify('Document listed for this demo session. The file was not uploaded.')
  }, [notify])

  const recordActivity = useCallback<Api['recordActivity']>((agreementId, event, category, details) => {
    setState((current) => ({ ...current, activity: log(current, agreementId, event, category, details) }))
  }, [])

  const value = useMemo<Api>(
    () => ({ ...state, agreements, clients, clientOf, pricing, pricingError, engagementOf, serviceOf, ready, notify, setDraft, resetDraft, submitDraft, transition, shortcut, startRenewal, createAmendment, advanceAmendment, addDocument, recordActivity }),
    [state, agreements, clients, clientOf, pricing, pricingError, engagementOf, serviceOf, ready, notify, setDraft, resetDraft, submitDraft, transition, shortcut, startRenewal, createAmendment, advanceAmendment, addDocument, recordActivity],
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
