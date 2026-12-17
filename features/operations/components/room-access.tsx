'use client'

import { useEffect, useState } from 'react'

import { inviteToRoomAction, loadRoomAccessAction, type RoomAccess } from '../actions/room-invite'

const field = 'h-10 w-full border border-border bg-background px-3 text-sm'
const outcomes: Record<string, string> = { invited: 'Invited', added: 'Access given', 'email-failed': 'Email not delivered', refused: 'Refused' }

/** On the existing onboarding page: invite a client contact into HiVE Room once the agreement's mandatory documents are approved. */
export function RoomAccessPanel({ onboardingId }: { onboardingId: string }) {
  const [access, setAccess] = useState<RoomAccess | null>(null)
  const [agreementId, setAgreementId] = useState('')
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('admin')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    void loadRoomAccessAction(onboardingId).then((next) => { if (live) setAccess(next) })
    return () => { live = false }
  }, [onboardingId])

  if (!access) return null
  const chosen = access.agreements.find((item) => item.id === agreementId)
  const ready = Boolean(chosen?.ready)

  async function send() {
    setBusy(true); setError(null); setDone(null)
    const result = await inviteToRoomAction({ onboardingId, agreementId, firstName: first, lastName: last, email, role })
    if (result.error) setError(result.error)
    else { setDone(result.message ?? 'Done.'); setFirst(''); setLast(''); setEmail('') }
    setAccess(await loadRoomAccessAction(onboardingId))
    setBusy(false)
  }

  return (
    <section aria-label="Room access" className="mt-5 border border-border bg-card p-6">
      <h2 className="text-sm font-medium text-foreground">Room access</h2>
      <p className="mt-1 text-xs text-muted-foreground">Invite a client contact into HiVE Room. The agreement must be Active with every mandatory document approved.</p>
      {!access.agreements.length ? <p className="mt-4 text-sm text-muted-foreground">This client has no active agreement yet.</p> : (
        <div className="mt-4 space-y-3">
          <label className="block text-xs text-muted-foreground">Agreement
            <select className={`${field} mt-1`} value={agreementId} onChange={(event) => setAgreementId(event.target.value)}>
              <option value="">Choose an agreement</option>
              {access.agreements.map((item) => <option key={item.id} value={item.id}>{item.reference} · {item.approved} of {item.mandatory} documents approved</option>)}
            </select>
          </label>
          {chosen && !ready ? <p className="text-sm text-muted-foreground">{chosen.mandatory === 0 ? 'Add the mandatory documents on the agreement first.' : 'Approve every mandatory document on the agreement first.'}</p> : null}
          {access.canInvite && access.configured ? (
            <div className="grid gap-2 sm:grid-cols-2">
              <input className={field} aria-label="First name" placeholder="First name" maxLength={80} value={first} onChange={(event) => setFirst(event.target.value)} />
              <input className={field} aria-label="Last name" placeholder="Last name" maxLength={80} value={last} onChange={(event) => setLast(event.target.value)} />
              <input className={field} type="email" aria-label="Email address" placeholder="Email address" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
              <select className={field} aria-label="Room role" value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="admin">Room admin</option><option value="member">Room member</option><option value="viewer">Room viewer</option>
              </select>
              <button type="button" className="bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2 sm:justify-self-start" disabled={busy || !ready || !first.trim() || !email.trim()} onClick={() => void send()}>{busy ? 'Sending…' : 'Invite to Room'}</button>
            </div>
          ) : <p className="text-sm text-muted-foreground">{access.configured ? 'You do not have the right to invite clients.' : 'The connection to HiVE is not set up yet.'}</p>}
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          {done ? <p role="status" className="text-sm text-foreground">{done}</p> : null}
        </div>
      )}
      {access.invites.length ? (
        <ul className="mt-5 divide-y divide-border text-sm">
          {access.invites.map((item, index) => <li key={index} className="flex flex-wrap justify-between gap-2 py-2"><span>{item.email} · {item.role}</span><span className="text-muted-foreground">{outcomes[item.outcome] ?? item.outcome}{item.message ? ` · ${item.message}` : ''} · {new Date(item.at).toLocaleDateString('en-ZA')}</span></li>)}
        </ul>
      ) : null}
    </section>
  )
}
