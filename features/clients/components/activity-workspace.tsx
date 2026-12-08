'use client'

import { useMemo, useState } from 'react'

import { Dropdown } from '@/components/ui/select'
import { deleteActivityAction } from '@/features/crm-workspace/actions/activities'
import { ActionButton } from '@/features/crm-workspace/components/action-button'
import { EditEntryForm, LogActivityForm } from '@/features/crm-workspace/components/timeline-section'
import { WorkspaceSection } from '@/features/crm-workspace/components/workspace-section'
import type { TimelineEntry } from '@/features/crm-workspace/types'
import { ACTIVITY_LABELS } from '@/features/crm-workspace/vocabulary'
import { RelativeTime } from '@/features/crm-overview/components/local-time'
import { cn } from '@/lib/utils'
import { ACTIVITY_FILTERS, activityCounts, activityGroup, filterActivities, groupByDay, type ActivityFilterId } from '../activity-model'

const RANGES = [{ value: '0', label: 'All time' }, { value: '30', label: 'Last 30 days' }, { value: '90', label: 'Last 90 days' }, { value: '365', label: 'Last 12 months' }]
const TONE: Record<string, string> = { meetings: 'bg-brand/10 text-brand', calls: 'bg-info/10 text-info', emails: 'bg-warning/10 text-warning', documents: 'bg-success/10 text-success', notes: 'bg-muted text-foreground', system: 'bg-muted text-muted-foreground' }

type Person = { id: string; name: string }

export function ActivityWorkspace({ clientId, entries, truncated, people, currentUserId, canModerate, taskCount, openTasks }: {
  clientId: string; entries: TimelineEntry[]; truncated: boolean; people: Person[]; currentUserId: string; canModerate: boolean; taskCount: number; openTasks: Array<{ id: string; title: string; dueAt: string | null }>
}) {
  const [filter, setFilter] = useState<ActivityFilterId>('all')
  const [range, setRange] = useState('90')
  const [by, setBy] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [logging, setLogging] = useState(false)

  const counts = useMemo(() => activityCounts(entries), [entries])
  const inRange = useMemo(() => filterActivities(entries, 'all', { sinceDays: Number(range) || null }), [entries, range])
  const visible = useMemo(() => filterActivities(entries, filter, { sinceDays: Number(range) || null, authorId: by || null, authorOf: (row) => row.createdBy }), [entries, filter, range, by])
  const groups = useMemo(() => groupByDay(visible), [visible])
  const recent = entries.filter((entry) => !entry.system).slice(0, 5)
  const notes = entries.filter((entry) => entry.kind === 'note').slice(0, 5)
  const tab = (id: ActivityFilterId) => id === 'all' ? inRange.length : filterActivities(inRange, id).length

  const cards: Array<[string, number]> = [['Total Activities', counts.total], ['Meetings / Calls', counts.meetingsAndCalls], ['Emails', counts.emails], ['Documents', counts.documents], ['Tasks / Actions', taskCount]]

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {cards.map(([label, value]) => <div key={label} className="border border-border bg-card px-4 py-3"><p className="text-2xl font-light text-foreground">{value}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p></div>)}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
        <WorkspaceSection
          title="Activity"
          description="A complete record of interactions, updates and documents for this client."
          action={<button type="button" onClick={() => setLogging((open) => !open)} aria-expanded={logging} className="h-9 bg-brand px-4 text-sm font-semibold text-white">Log activity</button>}
        >
          {logging ? <div className="border-b border-border"><LogActivityForm kind="client" id={clientId} /></div> : null}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
            <div role="tablist" aria-label="Activity type" className="flex flex-wrap gap-1">
              {ACTIVITY_FILTERS.map((item) => (
                <button key={item.id} type="button" role="tab" aria-selected={filter === item.id} onClick={() => setFilter(item.id)} className={cn('px-3 py-1.5 text-xs font-medium', filter === item.id ? 'bg-brand text-white' : 'bg-muted text-muted-foreground hover:text-foreground')}>{item.label} ({tab(item.id)})</button>
              ))}
            </div>
            <div className="flex gap-2">
              <Dropdown aria-label="Date range" value={range} onChange={(event) => setRange(event.target.value)} className="h-9 border border-border bg-background px-2 text-xs">{RANGES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Dropdown>
              <Dropdown aria-label="Responsible user" value={by} onChange={(event) => setBy(event.target.value)} className="h-9 border border-border bg-background px-2 text-xs"><option value="">Everyone</option>{people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</Dropdown>
            </div>
          </div>
          {groups.length ? groups.map((group) => (
            <div key={group.day}>
              <p className="bg-muted/30 px-5 py-2 text-xs font-semibold text-muted-foreground">{group.label}</p>
              <ul className="divide-y divide-border">
                {group.rows.map((entry) => {
                  const kindGroup = activityGroup(entry.kind)
                  const canChange = !entry.system && (entry.createdBy === currentUserId || canModerate)
                  return (
                    <li key={entry.id}>
                      {editingId === entry.id ? <EditEntryForm entry={entry} onDone={() => setEditingId(null)} /> : (
                        <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-3">
                          <div className="min-w-0">
                            <p className="text-sm text-foreground"><span className={cn('mr-2 px-1.5 py-0.5 text-[0.6875rem] font-semibold', TONE[kindGroup])}>{ACTIVITY_LABELS[entry.kind] ?? entry.kind}</span>{entry.subject}</p>
                            {entry.body ? <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{entry.body}</p> : null}
                            <p className="mt-1 text-xs text-muted-foreground">{entry.system ? 'System' : entry.author ?? 'Former member'} · <RelativeTime iso={entry.occurredAt} /></p>
                          </div>
                          {canChange ? (
                            <div className="flex gap-2">
                              <button type="button" onClick={() => setEditingId(entry.id)} aria-label={`Edit ${entry.subject}`} className="border border-border px-3 py-1.5 text-xs font-semibold">Edit</button>
                              <ActionButton action={deleteActivityAction.bind(null, entry.id)} label="Remove" ariaLabel={`Remove ${entry.subject}`} tone="danger" confirmText="Remove this entry? This cannot be undone." />
                            </div>
                          ) : null}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          )) : <p className="px-5 py-8 text-sm text-muted-foreground">{entries.length ? 'Nothing matches these filters.' : 'No activity yet. Log the first one.'}</p>}
          {truncated ? <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">Showing the 500 most recent entries.</p> : null}
        </WorkspaceSection>

        <div className="space-y-5">
          <WorkspaceSection title="Recent interactions">
            {recent.length ? <ul className="divide-y divide-border">{recent.map((entry) => <li key={entry.id} className="flex justify-between gap-3 px-5 py-2.5 text-sm"><span className="truncate">{entry.subject}</span><span className="shrink-0 text-xs text-muted-foreground"><RelativeTime iso={entry.occurredAt} /></span></li>)}</ul> : <p className="px-5 py-4 text-sm text-muted-foreground">None yet.</p>}
          </WorkspaceSection>
          <WorkspaceSection title="Upcoming actions" description="Follow-ups for this client. Add or complete them on the Timeline or in My Tasks.">
            {openTasks.length ? <ul className="divide-y divide-border">{openTasks.map((task) => <li key={task.id} className="flex justify-between gap-3 px-5 py-2.5 text-sm"><span className="truncate">{task.title}</span><span className="shrink-0 text-xs text-muted-foreground">{task.dueAt ? new Date(task.dueAt).toLocaleDateString('en-ZA') : 'No date'}</span></li>)}</ul> : <p className="px-5 py-4 text-sm text-muted-foreground">No open actions.</p>}
          </WorkspaceSection>
          <WorkspaceSection title="Activity notes">
            {notes.length ? <ul className="divide-y divide-border">{notes.map((note) => <li key={note.id} className="px-5 py-2.5"><p className="text-sm font-medium">{note.subject}</p>{note.body ? <p className="mt-1 line-clamp-3 text-xs text-muted-foreground">{note.body}</p> : null}</li>)}</ul> : <p className="px-5 py-4 text-sm text-muted-foreground">No notes yet. Log one with the type set to Note.</p>}
          </WorkspaceSection>
        </div>
      </div>
    </div>
  )
}
