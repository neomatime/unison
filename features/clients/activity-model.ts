// How a client's activity records are grouped for the Activity tab. Pure: no directive, no server code. The Timeline and the
// Activity tab read the same `activities` rows; this only sorts them into the filters and the day groups.
export const ACTIVITY_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'meetings', label: 'Meetings' },
  { id: 'emails', label: 'Emails' },
  { id: 'calls', label: 'Calls' },
  { id: 'documents', label: 'Documents' },
  { id: 'system', label: 'System' },
] as const

export type ActivityFilterId = (typeof ACTIVITY_FILTERS)[number]['id']
export type ActivityGroup = Exclude<ActivityFilterId, 'all'> | 'notes'

const EMAILS = new Set(['email', 'quote.emailed', 'invoice.emailed', 'invoice.reminder_sent'])
const DOCUMENTS = new Set(['quote.sent', 'quote.accepted', 'quote.declined', 'quote.superseded', 'quote.invoiced', 'billing.document_built', 'billing.invoice_approved', 'billing.invoice_auto_issued'])

/** The group an activity kind belongs to. A note is its own group, counted under All only. */
export function activityGroup(kind: string): ActivityGroup {
  if (kind === 'meeting') return 'meetings'
  if (kind === 'call') return 'calls'
  if (kind === 'note') return 'notes'
  if (EMAILS.has(kind)) return 'emails'
  if (DOCUMENTS.has(kind)) return 'documents'
  return 'system'
}

export const isActivityFilter = (value: unknown): value is ActivityFilterId => ACTIVITY_FILTERS.some((filter) => filter.id === value)

type Row = { kind: string; occurredAt: string }

export function activityCounts(rows: readonly Row[]) {
  const counts = { total: rows.length, meetingsAndCalls: 0, meetings: 0, calls: 0, emails: 0, documents: 0, system: 0, notes: 0 }
  for (const row of rows) {
    const group = activityGroup(row.kind)
    if (group === 'meetings') { counts.meetings++; counts.meetingsAndCalls++ }
    else if (group === 'calls') { counts.calls++; counts.meetingsAndCalls++ }
    else if (group === 'emails') counts.emails++
    else if (group === 'documents') counts.documents++
    else if (group === 'notes') counts.notes++
    else counts.system++
  }
  return counts
}

export function filterActivities<T extends Row>(rows: readonly T[], filter: ActivityFilterId, opts: { sinceDays?: number | null; now?: number; authorId?: string | null; authorOf?: (row: T) => string | null } = {}): T[] {
  const cutoff = opts.sinceDays ? (opts.now ?? Date.now()) - opts.sinceDays * 86_400_000 : null
  return rows.filter((row) => {
    if (filter !== 'all' && activityGroup(row.kind) !== filter) return false
    if (cutoff !== null && new Date(row.occurredAt).getTime() < cutoff) return false
    if (opts.authorId && opts.authorOf && opts.authorOf(row) !== opts.authorId) return false
    return true
  })
}

/** Day groups, newest first, keyed by the South African calendar day so an evening entry is not filed under tomorrow. */
export function groupByDay<T extends Row>(rows: readonly T[]): Array<{ day: string; label: string; rows: T[] }> {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit' })
  const label = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', day: '2-digit', month: 'short', year: 'numeric' })
  const groups: Array<{ day: string; label: string; rows: T[] }> = []
  for (const row of [...rows].sort((a, b) => +new Date(b.occurredAt) - +new Date(a.occurredAt))) {
    const date = new Date(row.occurredAt)
    const day = fmt.format(date)
    const last = groups[groups.length - 1]
    if (last?.day === day) last.rows.push(row)
    else groups.push({ day, label: label.format(date), rows: [row] })
  }
  return groups
}
