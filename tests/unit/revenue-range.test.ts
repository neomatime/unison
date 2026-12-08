import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { isCalendarDate, resolveRange, revenueBuckets } from '../../features/clients/revenue-range.ts'

const today = '2026-12-08'

test('presets resolve to the right dates, and an unknown or missing range is this year to date', () => {
  assert.deepEqual(resolveRange({}, today), { preset: 'year', from: '2026-01-01', to: today, label: '2026 to date', note: null })
  assert.deepEqual(resolveRange({ range: 'nonsense' }, today).preset, 'year')
  assert.deepEqual(resolveRange({ range: 'last-year' }, today), { preset: 'last-year', from: '2025-01-01', to: '2025-12-31', label: '2025', note: null })
  assert.equal(resolveRange({ range: '12m' }, today).from, '2026-01-01')
  assert.equal(resolveRange({ range: '12m' }, '2026-03-15').from, '2025-04-01')
  assert.equal(resolveRange({ range: '12m' }, '2026-01-15').from, '2025-02-01')
  assert.deepEqual([resolveRange({ range: 'all' }, today).from, resolveRange({ range: 'all' }, today).to], [null, today])
})

test('a custom range needs two real dates in order, and is capped at ten years', () => {
  const ok = resolveRange({ range: 'custom', from: '2025-03-01', to: '2025-09-30' }, today)
  assert.deepEqual([ok.preset, ok.from, ok.to, ok.note], ['custom', '2025-03-01', '2025-09-30', null])
  for (const bad of [{ from: '2025-09-30', to: '2025-03-01' }, { from: '2025-02-30', to: '2025-03-01' }, { from: 'x', to: '2025-03-01' }, { from: '2010-01-01', to: '2026-01-01' }, {}]) {
    const result = resolveRange({ range: 'custom', ...bad }, today)
    assert.equal(result.preset, 'year'); assert.match(result.note ?? '', /not valid/)
  }
  assert.equal(isCalendarDate('2024-02-29'), true); assert.equal(isCalendarDate('2025-02-29'), false)
})

test('payments are grouped by month inside the range, and only those inside it count', () => {
  const payments = [{ paid_on: '2026-03-02', amount: 10 }, { paid_on: '2026-03-30', amount: 5 }, { paid_on: '2025-03-02', amount: 99 }, { paid_on: '2026-12-09', amount: 77 }]
  const year = revenueBuckets(payments, { from: '2026-01-01', to: today })
  assert.equal(year.length, 12)
  assert.deepEqual([year[2]!.key, year[2]!.label, year[2]!.total], ['2026-03', 'Mar', 15])
  assert.equal(year.reduce((sum, b) => sum + b.total, 0), 15, 'a payment after the range ends, and one before it starts, are left out')
})

test('long ranges use initials, then whole years; all time starts at the first payment', () => {
  const fifteen = revenueBuckets([], { from: '2025-10-01', to: '2026-12-31' })
  assert.deepEqual([fifteen.length, fifteen[0]!.label], [15, 'O'])
  const years = revenueBuckets([{ paid_on: '2021-06-01', amount: 4 }, { paid_on: '2026-06-01', amount: 6 }], { from: null, to: today })
  assert.deepEqual(years.map((b) => [b.label, b.total]), [['2021', 4], ['2022', 0], ['2023', 0], ['2024', 0], ['2025', 0], ['2026', 6]])
  assert.equal(revenueBuckets([], { from: null, to: today }).length, 1, 'all time with no payments is one empty bar, not an error')
})

test('the Commercial page reads the range from the address and the query bounds payments by it', () => {
  const page = readFileSync('app/(unison)/operations/clients/[clientId]/(profile)/commercial/page.tsx', 'utf8')
  assert.match(page, /resolveRange\(/)
  assert.match(page, /searchParams/)
  const query = readFileSync('features/clients/queries/client-profile-records.ts', 'utf8')
  assert.match(query, /export async function listClientPayments\(clientId: string, from: string \| null, to: string\)/)
})
