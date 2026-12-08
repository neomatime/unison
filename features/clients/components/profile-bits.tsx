'use client'

import { useState } from 'react'

import { RecordForm, type Field } from './record-table'
import { saveIdentifierAction } from '../actions/profile-records'

export function StatCard({ label, value, note }: { label: string; value: React.ReactNode; note?: string }) {
  return <div className="border border-border bg-card px-4 py-3"><p className="text-2xl font-light text-foreground">{value}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p>{note ? <p className="mt-1 text-[0.6875rem] text-muted-foreground">{note}</p> : null}</div>
}

/** A donut drawn with a conic gradient from segments that already sum to the total. */
export function Donut({ segments, centre }: { segments: Array<{ label: string; value: number; color: string }>; centre: string }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0)
  let at = 0
  const stops = total ? segments.filter((segment) => segment.value).map((segment) => { const from = at; at += (segment.value / total) * 100; return `${segment.color} ${from}% ${at}%` }).join(', ') : 'var(--border) 0 100%'
  return (
    <div className="flex items-center gap-5 px-5 py-4">
      <div role="img" aria-label={segments.map((segment) => `${segment.label} ${segment.value}`).join(', ')} className="relative size-28 shrink-0 rounded-full" style={{ background: `conic-gradient(${stops})` }}>
        <span className="absolute inset-3 flex items-center justify-center rounded-full bg-card text-sm font-medium">{centre}</span>
      </div>
      <ul className="space-y-1.5 text-xs">{segments.map((segment) => <li key={segment.label} className="flex items-center gap-2"><span aria-hidden="true" className="size-2 rounded-full" style={{ background: segment.color }} /><span className="w-28 text-muted-foreground">{segment.label}</span><span>{segment.value}</span></li>)}</ul>
    </div>
  )
}

export function Bars({ values, labels, titles, format }: { values: number[]; labels: string[]; /** Full names for the hover text, when the labels are shortened. */ titles?: string[]; format: (value: number) => string }) {
  const max = Math.max(...values, 0)
  return (
    <div className="flex h-36 items-end gap-1.5 px-5 py-4">
      {values.map((value, index) => (
        <div key={index} className="flex min-w-0 flex-1 flex-col items-center gap-1" title={`${titles?.[index] ?? labels[index]}: ${format(value)}`}>
          <div className="w-full bg-brand/80 transition-[height]" style={{ height: max ? `${Math.max(2, (value / max) * 100)}%` : '2px' }} />
          <span className="text-[0.625rem] text-muted-foreground">{labels[index]}</span>
        </div>
      ))}
    </div>
  )
}

const IDENTIFIER_FIELDS: Field[] = [
  { name: 'kind', label: 'Type', type: 'select', options: ['CIPC registration', 'Tax reference', 'VAT registration', 'Other'] },
  { name: 'label', label: 'Name (for Other)' },
  { name: 'value', label: 'Number', required: true },
]

export function Identifiers({ clientId, items, canEdit }: { clientId: string; items: Array<{ id: string; kind: string; label: string; value: string }>; canEdit: boolean }) {
  const [adding, setAdding] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  async function copy(item: { id: string; value: string }) {
    try { await navigator.clipboard.writeText(item.value); setCopied(item.id); setTimeout(() => setCopied(null), 1500) } catch { setCopied(null) }
  }
  return (
    <div>
      {items.length ? <ul className="divide-y divide-border">{items.map((item) => (
        <li key={item.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
          <span className="text-muted-foreground">{item.label || item.kind}</span>
          <span className="flex items-center gap-3"><span>{item.value}</span><button type="button" onClick={() => void copy(item)} aria-label={`Copy ${item.label || item.kind}`} className="text-xs font-semibold text-brand">{copied === item.id ? 'Copied' : 'Copy'}</button></span>
        </li>))}</ul> : <p className="px-5 py-4 text-sm text-muted-foreground">No identifiers recorded.</p>}
      {canEdit ? <div className="border-t border-border">
        <button type="button" onClick={() => setAdding((now) => !now)} aria-expanded={adding} className="px-5 py-3 text-xs font-semibold text-brand">{adding ? 'Close' : 'Add or update an identifier'}</button>
        {adding ? <RecordForm fields={IDENTIFIER_FIELDS} values={{}} save={saveIdentifierAction.bind(null, clientId)} submitLabel="Save" onDone={() => setAdding(false)} /> : null}
      </div> : null}
    </div>
  )
}
