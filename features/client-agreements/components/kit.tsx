'use client'

// Small pieces shared by every Client Agreements screen. They use the app's own tokens, dropdown, menu and button styles.
import { Popover } from '@base-ui/react/popover'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Download, Search, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { StatusBadge } from '@/components/ui/status-badge'
import { Dropdown } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { engagements, clients } from '../data'
import { toCsv, type Agreement } from '../model'

export const BASE = '/commercial/agreements'

export const clientOf = (id: string) => clients.find((client) => client.id === id)!
export const engagementOf = (id: string) => engagements.find((engagement) => engagement.id === id)!
export const agreementHref = (id: string, tab = '') => `${BASE}/${id}${tab ? `/${tab}` : ''}`

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'
export const buttonClass = `unison-action-control inline-flex h-10 items-center justify-center gap-2 border border-border bg-card px-4 text-sm font-medium hover:bg-muted disabled:pointer-events-none disabled:opacity-50 ${focus}`
export const primaryClass = `unison-action-control inline-flex h-10 items-center justify-center gap-2 bg-brand px-4 text-sm font-medium text-brand-foreground hover:bg-brand/90 disabled:pointer-events-none disabled:opacity-50 ${focus}`
export const linkClass = `text-brand hover:underline ${focus}`
export const inputClass = 'unison-field min-h-10 w-full border border-border bg-card px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/15 read-only:bg-muted read-only:text-muted-foreground aria-invalid:border-destructive'

// ---- surfaces ----

export function Panel({ title, note, action, children, className, flush }: { title: string; note?: string; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cn('flex min-w-0 flex-col border border-border bg-card', className)}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <h2 className="unison-section-title text-sm">{title}</h2>
          {note ? <p className="mt-0.5 text-xs text-muted-foreground">{note}</p> : null}
        </div>
        {action}
      </header>
      <div className={cn('min-w-0', !flush && 'p-4')}>{children}</div>
    </section>
  )
}

export function Stats({ items }: { items: { label: string; value: ReactNode; detail?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col border border-border bg-card px-4 py-3">
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
          <dd className="font-brand mt-1 text-2xl font-light tabular-nums">{item.value}</dd>
          {item.detail ? <dd className="mt-1 text-xs text-muted-foreground">{item.detail}</dd> : null}
        </div>
      ))}
    </dl>
  )
}

export function Rows({ items, total }: { items: [string, ReactNode][]; total?: [string, ReactNode] }) {
  return (
    <dl className="text-sm">
      {items.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-4 border-b border-border/60 px-4 py-2 last:border-b-0">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="text-right tabular-nums">{value}</dd>
        </div>
      ))}
      {total ? (
        <div className="flex items-baseline justify-between gap-4 bg-brand-soft px-4 py-2.5 font-medium">
          <dt>{total[0]}</dt>
          <dd className="text-right tabular-nums">{total[1]}</dd>
        </div>
      ) : null}
    </dl>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center gap-2 px-6 py-8 text-center">
      <p className="unison-section-title text-sm">{title}</p>
      {children ? <p className="max-w-sm text-sm text-muted-foreground">{children}</p> : null}
    </div>
  )
}

export function Loading() {
  return (
    <div className="space-y-3" aria-busy="true">
      <span className="sr-only" role="status">Loading agreements</span>
      {[10, 24, 64].map((height) => <div key={height} className="unison-skeleton bg-muted" style={{ height: `${height / 4}rem` }} />)}
    </div>
  )
}

export function Progress({ value, label }: { value: number; label: string }) {
  const percent = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={label} className="h-2 w-full overflow-hidden bg-muted">
      <div className="unison-progress-wipe h-full bg-success" style={{ width: `${percent}%` }} />
    </div>
  )
}

// ---- badges ----

const tones: Record<string, 'brand' | 'warning' | 'info' | 'neutral' | 'danger'> = {
  Active: 'brand', Executed: 'brand', Approved: 'brand', Verified: 'brand', Signed: 'brand', Completed: 'brand', 'In delivery': 'brand', 'In progress': 'brand',
  'Pending Internal Approval': 'info', 'Pending Client Signature': 'info', 'Pending approval': 'info', Planned: 'info', 'In discussion': 'info',
  'In review': 'warning', 'On hold': 'warning', 'Awaiting signature': 'warning',
  Terminated: 'danger', Expired: 'danger',
}

export function Badge({ children }: { children: string }) {
  return <StatusBadge tone={tones[children] ?? 'neutral'}>{children}</StatusBadge>
}

export function AgreementStatus({ agreement }: { agreement: Agreement }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Badge>{agreement.status}</Badge>
      {agreement.risk ? <span title={agreement.risk}><StatusBadge tone="warning">At risk</StatusBadge></span> : null}
    </span>
  )
}

// ---- navigation ----

export function Tabs({ label, items, current }: { label: string; items: { label: string; href: string }[]; current: string }) {
  return (
    <nav aria-label={label} className="mb-4 flex gap-1 overflow-x-auto border-b border-border">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.href === current ? 'page' : undefined}
          className={cn('unison-action-control -mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm', focus, item.href === current ? 'border-brand text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <Link href="/overview" className="hover:text-foreground">UNISON</Link>
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-2">
          <ChevronRight aria-hidden="true" className="size-3" />
          {item.href ? <Link href={item.href} className="hover:text-foreground">{item.label}</Link> : <span className="text-foreground">{item.label}</span>}
        </span>
      ))}
    </nav>
  )
}

// ---- inputs ----

export function SearchBox({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return (
    <label className="relative min-w-52 flex-1">
      <span className="sr-only">{label}</span>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={`${label}…`} className={cn(inputClass, 'pl-9')} />
    </label>
  )
}

/** A dropdown whose empty value means "no filter". */
export function Filter({ label, value, options, onChange }: { label: string; value: string; options: readonly string[]; onChange: (value: string) => void }) {
  return (
    <div className="w-full sm:w-52">
      <Dropdown aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{label}: All</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </Dropdown>
    </div>
  )
}

// ---- table ----

export type Column<T> = { key: string; label: string; cell: (row: T) => ReactNode; sort?: (row: T) => string | number; align?: 'right' }

export function DataTable<T>({ rows, columns, rowKey, caption, pageSize = 8, empty = 'No matching records' }: {
  rows: T[]; columns: Column<T>[]; rowKey: (row: T) => string; caption: string; pageSize?: number; empty?: string
}) {
  const [sort, setSort] = useState<{ key: string; down: boolean } | null>(null)
  const [page, setPage] = useState(1)
  const by = columns.find((column) => column.key === sort?.key)?.sort
  const sorted = sort && by ? [...rows].sort((a, b) => {
    const x = by(a), y = by(b)
    const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))
    return sort.down ? -order : order
  }) : rows
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const at = Math.min(page, pages)
  const visible = sorted.slice((at - 1) * pageSize, at * pageSize)
  if (rows.length === 0) return <Empty title={empty} />
  return (
    <>
      <div className="relative max-w-full overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-border">
              {columns.map((column) => (
                <th key={column.key} scope="col" aria-sort={sort?.key === column.key ? (sort.down ? 'descending' : 'ascending') : undefined} className={cn('px-3 py-2.5 max-md:whitespace-nowrap text-[0.6875rem] font-medium tracking-wide text-muted-foreground uppercase', column.align === 'right' && 'text-right')}>
                  {column.sort ? (
                    <button type="button" onClick={() => setSort({ key: column.key, down: sort?.key === column.key && !sort.down })} className={cn('inline-flex items-center gap-1 uppercase hover:text-foreground', focus)}>
                      {column.label}
                      {sort?.key === column.key ? (sort.down ? <ChevronDown className="size-3" /> : <ChevronUp className="size-3" />) : null}
                    </button>
                  ) : column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={rowKey(row)} className="border-b border-border/60 last:border-b-0 hover:bg-muted/50">
                {columns.map((column) => <td key={column.key} className={cn('px-3 py-2 align-middle max-md:whitespace-nowrap', column.align === 'right' && 'text-right tabular-nums')}>{column.cell(row)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
        <span aria-live="polite">Showing {(at - 1) * pageSize + 1}–{(at - 1) * pageSize + visible.length} of {sorted.length}</span>
        {pages > 1 ? (
          <span className="flex items-center gap-1">
            <button type="button" aria-label="Previous page" disabled={at === 1} onClick={() => setPage(at - 1)} className={cn(buttonClass, 'h-8 px-2')}><ChevronLeft className="size-4" /></button>
            <span className="px-2">Page {at} of {pages}</span>
            <button type="button" aria-label="Next page" disabled={at === pages} onClick={() => setPage(at + 1)} className={cn(buttonClass, 'h-8 px-2')}><ChevronRight className="size-4" /></button>
          </span>
        ) : null}
      </footer>
    </>
  )
}

// ---- menus, dialogs, files ----

export function Menu({ label, trigger, items, triggerClass }: { label: string; trigger: ReactNode; items: { label: string; onSelect: () => void; danger?: boolean }[]; triggerClass?: string }) {
  const [open, setOpen] = useState(false)
  const popup = useRef<HTMLDivElement>(null)
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger aria-label={label} aria-haspopup="menu" className={triggerClass ?? `unison-action-control inline-flex p-2 text-muted-foreground hover:bg-muted hover:text-foreground ${focus}`}>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={4} collisionPadding={8} className="z-[80]">
          <Popover.Popup
            ref={popup}
            role="menu"
            aria-label={label}
            initialFocus={() => popup.current?.querySelector<HTMLElement>('[role="menuitem"]') ?? true}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
              event.preventDefault()
              const all = Array.from(popup.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
              const at = all.indexOf(document.activeElement as HTMLElement)
              all[(at + (event.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus()
            }}
            className="unison-menu-enter min-w-52 border border-border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none"
          >
            {items.map((item) => (
              <button key={item.label} type="button" role="menuitem" onClick={() => { setOpen(false); item.onSelect() }} className={cn('block w-full px-3 py-2 text-left text-sm hover:bg-muted focus:bg-muted', focus, item.danger && 'text-destructive')}>
                {item.label}
              </button>
            ))}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

export function Dialog({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const box = useRef<HTMLElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  const titleId = useId()
  // An ordinary overlay, not <dialog>.showModal(): the app's dropdowns and date pickers are portalled to the page and
  // would sit underneath the browser's top layer.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    box.current?.focus()
    const keydown = (event: KeyboardEvent) => {
      const inside = box.current?.contains(document.activeElement)
      if (event.key === 'Escape' && inside && !event.defaultPrevented) return close.current()
      if (event.key !== 'Tab' || !inside) return
      const all = Array.from(box.current!.querySelectorAll<HTMLElement>('button:not(:disabled), [href], input:not([type="hidden"]):not([tabindex="-1"]), textarea, [tabindex]:not([tabindex="-1"])'))
      const at = all.indexOf(document.activeElement as HTMLElement)
      if (event.shiftKey && at <= 0) { event.preventDefault(); all.at(-1)?.focus() }
      else if (!event.shiftKey && at === all.length - 1) { event.preventDefault(); all[0]?.focus() }
    }
    document.addEventListener('keydown', keydown)
    return () => { document.removeEventListener('keydown', keydown); before?.focus() }
  }, [])
  return createPortal(
    <div role="presentation" className="unison-overlay-enter fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) close.current() }}>
      <section ref={box} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="unison-dialog-enter w-full max-w-[34rem] border border-border bg-card text-foreground shadow-2xl outline-none">
        <header className="flex items-center justify-between gap-4 border-b border-border px-5 py-3">
          <h2 id={titleId} className="font-brand text-lg font-medium">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className={cn('p-1 text-muted-foreground hover:text-foreground', focus)}><X className="size-4" /></button>
        </header>
        <div className="max-h-[60vh] overflow-y-auto p-5 text-sm">{children}</div>
        {footer ? <footer className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-3">{footer}</footer> : null}
      </section>
    </div>,
    document.body,
  )
}

/** Builds a file in the browser and hands it to the download manager. Nothing leaves the machine. */
export function downloadText(filename: string, text: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function ExportButton({ filename, rows, onDone, label = 'Export' }: { filename: string; rows: () => (string | number)[][]; onDone: (message: string) => void; label?: string }) {
  return (
    <button type="button" className={buttonClass} onClick={() => { downloadText(filename, toCsv(rows()), 'text/csv'); onDone('Demo data exported as CSV.') }}>
      <Download className="size-4" aria-hidden="true" /> {label}
    </button>
  )
}
