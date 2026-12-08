// The date range the Commercial tab's revenue is shown for, and the bars it draws. Pure: no directive, no server code.
export const RANGE_PRESETS = [
  { id: 'year', label: 'This year to date' },
  { id: 'last-year', label: 'Last year' },
  { id: '12m', label: 'Last 12 months' },
  { id: 'all', label: 'All time' },
  { id: 'custom', label: 'Custom range' },
] as const
export type RangePreset = (typeof RANGE_PRESETS)[number]['id']

export type RevenueRange = { preset: RangePreset; from: string | null; to: string; label: string; note: string | null }
export type RangeInput = { range?: string; from?: string; to?: string }

const MAX_CUSTOM_YEARS = 10
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** A real calendar date written YYYY-MM-DD. */
export const isCalendarDate = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value

const pad = (n: number) => String(n).padStart(2, '0')

/** The range asked for, or this year to date when it is missing or not valid (with a note saying so). `today` is the South African date. */
export function resolveRange(input: RangeInput, today: string): RevenueRange {
  const year = Number(today.slice(0, 4))
  const month = Number(today.slice(5, 7))
  const thisYear: RevenueRange = { preset: 'year', from: `${year}-01-01`, to: today, label: `${year} to date`, note: null }
  switch (input.range) {
    case 'last-year': return { preset: 'last-year', from: `${year - 1}-01-01`, to: `${year - 1}-12-31`, label: String(year - 1), note: null }
    case '12m': {
      const back = month - 11
      const startYear = back > 0 ? year : year - 1
      const startMonth = back > 0 ? back : back + 12
      return { preset: '12m', from: `${startYear}-${pad(startMonth)}-01`, to: today, label: 'Last 12 months', note: null }
    }
    case 'all': return { preset: 'all', from: null, to: today, label: 'All time', note: null }
    case 'custom': {
      const { from, to } = input
      if (!isCalendarDate(from) || !isCalendarDate(to) || from > to || Number(to.slice(0, 4)) - Number(from.slice(0, 4)) > MAX_CUSTOM_YEARS)
        return { ...thisYear, note: 'That date range was not valid, so this year to date is shown.' }
      return { preset: 'custom', from, to, label: `${from} to ${to}`, note: null }
    }
    default: return thisYear
  }
}

export type RevenueBucket = { key: string; label: string; total: number }

/** Payments inside the range, grouped by month, or by year once the range is longer than two years. */
export function revenueBuckets(payments: ReadonlyArray<{ paid_on: string; amount: number }>, range: Pick<RevenueRange, 'from' | 'to'>): RevenueBucket[] {
  const inside = payments.filter((p) => (range.from === null || p.paid_on >= range.from) && p.paid_on <= range.to)
  const start = range.from ?? inside.map((p) => p.paid_on).sort()[0] ?? range.to
  const first = Number(start.slice(0, 4)) * 12 + Number(start.slice(5, 7)) - 1
  const last = Number(range.to.slice(0, 4)) * 12 + Number(range.to.slice(5, 7)) - 1
  const months = last - first + 1
  const yearly = months > 24
  const buckets = new Map<string, RevenueBucket>()
  for (let at = first; at <= last; at++) {
    const y = Math.floor(at / 12)
    const m = at % 12
    const key = yearly ? String(y) : `${y}-${pad(m + 1)}`
    if (!buckets.has(key)) buckets.set(key, { key, label: yearly ? String(y) : months > 12 ? MONTH_NAMES[m]![0]! : MONTH_NAMES[m]!, total: 0 })
  }
  for (const payment of inside) {
    const key = yearly ? payment.paid_on.slice(0, 4) : payment.paid_on.slice(0, 7)
    const bucket = buckets.get(key)
    if (bucket) bucket.total += Number(payment.amount)
  }
  return [...buckets.values()]
}
