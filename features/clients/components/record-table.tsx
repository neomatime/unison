'use client'

import { useActionState, useEffect, useMemo, useState } from 'react'

import { Dropdown } from '@/components/ui/select'
import { ActionButton } from '@/features/crm-workspace/components/action-button'
import { area, Feedback, input } from '@/features/crm-workspace/components/form-parts'
import { WorkspaceSection } from '@/features/crm-workspace/components/workspace-section'
import type { ActionState } from '@/features/crm-workspace/types'
import { cn } from '@/lib/utils'

export type Field = { name: string; label: string; type?: 'text' | 'date' | 'number' | 'select' | 'checkbox' | 'textarea' | 'url'; options?: ReadonlyArray<string | { value: string; label: string }>; required?: boolean; wide?: boolean }
type Values = Record<string, string | boolean | null>
export type TableRow = { id: string; cells: Record<string, string>; values: Values; state?: string }
type Save = (id: string | null, previous: ActionState, form: FormData) => Promise<ActionState>

const PAGE_SIZE = 8

function Fields({ fields, values }: { fields: readonly Field[]; values: Values }) {
  return <>{fields.map((field) => {
    const common = { name: field.name, 'aria-label': field.label, required: field.required }
    const initial = values[field.name]
    return (
      <label key={field.name} className={cn('block text-xs font-medium text-muted-foreground', (field.wide || field.type === 'textarea') && 'md:col-span-2')}>
        {field.type === 'checkbox' ? null : field.label}
        {field.type === 'textarea' ? <textarea {...common} defaultValue={String(initial ?? '')} className={`${area} mt-1`} />
          : field.type === 'select' ? <Dropdown {...common} defaultValue={String(initial ?? (typeof field.options?.[0] === 'string' ? field.options[0] : field.options?.[0]?.value ?? ''))} className={`${input} mt-1`}>{field.options?.map((option) => typeof option === 'string' ? <option key={option} value={option}>{option}</option> : <option key={option.value} value={option.value}>{option.label}</option>)}</Dropdown>
          : field.type === 'checkbox' ? <span className="flex items-center gap-2 pt-6 text-sm text-foreground"><input type="checkbox" {...common} defaultChecked={Boolean(initial)} className="size-4" />{field.label}</span>
          : <input type={field.type === 'number' ? 'text' : field.type ?? 'text'} inputMode={field.type === 'number' ? 'decimal' : undefined} {...common} defaultValue={String(initial ?? '')} className={`${input} mt-1`} />}
      </label>
    )
  })}</>
}

/** One form for adding or editing. `save` is a server action already bound to the client. */
export function RecordForm({ fields, values, save, submitLabel, onDone }: { fields: readonly Field[]; values: Values; save: (previous: ActionState, form: FormData) => Promise<ActionState>; submitLabel: string; onDone?: () => void }) {
  const [state, action, pending] = useActionState(save, undefined)
  useEffect(() => { if (state?.success) onDone?.() }, [state, onDone])
  return (
    <form action={action} className="grid gap-3 bg-muted/20 p-5 md:grid-cols-2">
      <Fields fields={fields} values={values} />
      <div className="flex items-center justify-between gap-3 md:col-span-2">
        <Feedback state={state} />
        <div className="ml-auto flex gap-2">
          {onDone ? <button type="button" onClick={onDone} className="border border-border px-4 py-2 text-sm font-semibold">Cancel</button> : null}
          <button disabled={pending} className="bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{pending ? 'Saving…' : submitLabel}</button>
        </div>
      </div>
    </form>
  )
}

/** A searchable, filterable, sortable, paged list with add, edit and archive. */
export function RecordTable({ title, description, columns, rows, fields, save, archive, canEdit, addLabel, noun, filterLabel, filterOptions, empty }: {
  title: string; description?: string; columns: ReadonlyArray<{ key: string; label: string }>; rows: TableRow[]; fields: readonly Field[]
  save: Save; archive: (id: string, previous: ActionState, form: FormData) => Promise<ActionState>; canEdit: boolean; addLabel: string; noun: string
  filterLabel?: string; filterOptions?: readonly string[]; empty: string
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null)
  const [page, setPage] = useState(0)
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase()
    let list = rows.filter((row) => (!filter || row.state === filter) && (!needle || Object.values(row.cells).some((cell) => cell.toLowerCase().includes(needle))))
    if (sort) list = [...list].sort((a, b) => a.cells[sort.key]!.localeCompare(b.cells[sort.key]!, 'en', { numeric: true }) * sort.dir)
    return list
  }, [rows, query, filter, sort])
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const slice = shown.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE)

  return (
    <WorkspaceSection title={title} description={description} action={canEdit ? <button type="button" onClick={() => { setAdding((open) => !open); setEditing(null) }} aria-expanded={adding} className="h-9 bg-brand px-4 text-sm font-semibold text-white">{addLabel}</button> : null}>
      {adding ? <div className="border-b border-border"><RecordForm fields={fields} values={{}} save={save.bind(null, null)} submitLabel={`Add ${noun}`} onDone={() => setAdding(false)} /></div> : null}
      {rows.length ? <>
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
          <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0) }} aria-label={`Search ${noun}s`} placeholder={`Search ${noun}s…`} className="h-9 w-56 border border-border bg-background px-3 text-sm" />
          {filterOptions ? <Dropdown aria-label={filterLabel} value={filter} onChange={(event) => { setFilter(event.target.value); setPage(0) }} className="h-9 border border-border bg-background px-2 text-xs"><option value="">{filterLabel}: all</option>{filterOptions.map((option) => <option key={option} value={option}>{option}</option>)}</Dropdown> : null}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="bg-muted/30 text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">
              {columns.map((column) => <th key={column.key} aria-sort={sort?.key === column.key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined} className="px-5 py-3"><button type="button" onClick={() => setSort((now) => ({ key: column.key, dir: now?.key === column.key && now.dir === 1 ? -1 : 1 }))} className="uppercase">{column.label}{sort?.key === column.key ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}</button></th>)}
              <th className="px-5 py-3"><span className="sr-only">Actions</span></th>
            </tr></thead>
            <tbody>{slice.map((row) => editing === row.id ? (
              <tr key={row.id}><td colSpan={columns.length + 1}><RecordForm fields={fields} values={row.values} save={save.bind(null, row.id)} submitLabel="Save changes" onDone={() => setEditing(null)} /></td></tr>
            ) : (
              <tr key={row.id} className="border-t border-border">
                {columns.map((column) => <td key={column.key} className="px-5 py-3">{row.cells[column.key] || '—'}</td>)}
                <td className="px-5 py-3">{canEdit ? <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => { setEditing(row.id); setAdding(false) }} aria-label={`Edit ${row.cells[columns[0]!.key]}`} className="border border-border px-3 py-1.5 text-xs font-semibold">Edit</button>
                  <ActionButton action={archive.bind(null, row.id)} label="Archive" ariaLabel={`Archive ${row.cells[columns[0]!.key]}`} tone="danger" confirmText={`Archive ${row.cells[columns[0]!.key]}? It will leave this list.`} />
                </div> : null}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        {shown.length === 0 ? <p className="px-5 py-6 text-sm text-muted-foreground">Nothing matches.</p> : null}
        {pages > 1 ? <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-muted-foreground">
          <span>Showing {current * PAGE_SIZE + 1}–{Math.min(shown.length, (current + 1) * PAGE_SIZE)} of {shown.length}</span>
          <div className="flex gap-2"><button type="button" disabled={current === 0} onClick={() => setPage(current - 1)} className="border border-border px-3 py-1 disabled:opacity-50">Previous</button><button type="button" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} className="border border-border px-3 py-1 disabled:opacity-50">Next</button></div>
        </div> : null}
      </> : <p className="px-5 py-10 text-center text-sm text-muted-foreground">{empty}</p>}
    </WorkspaceSection>
  )
}

/** A single set of details saved in one go. */
export function DetailsForm({ title, description, fields, values, save, canEdit }: { title: string; description?: string; fields: readonly Field[]; values: Values; save: (previous: ActionState, form: FormData) => Promise<ActionState>; canEdit: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <WorkspaceSection title={title} description={description} action={canEdit ? <button type="button" onClick={() => setOpen((now) => !now)} aria-expanded={open} className="h-9 border border-border px-4 text-sm font-semibold">{open ? 'Close' : 'Edit'}</button> : null}>
      {open ? <RecordForm fields={fields} values={values} save={save} submitLabel="Save" onDone={() => setOpen(false)} /> : (
        <dl className="grid gap-4 px-5 py-4 sm:grid-cols-2">{fields.map((field) => <div key={field.name}><dt className="text-xs text-muted-foreground">{field.label}</dt><dd className="mt-1 text-sm break-words whitespace-pre-wrap">{field.type === 'checkbox' ? (values[field.name] ? 'Yes' : 'No') : String(values[field.name] ?? '') || 'Not set'}</dd></div>)}</dl>
      )}
    </WorkspaceSection>
  )
}
