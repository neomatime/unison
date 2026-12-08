import { RelativeTime } from '@/features/crm-overview/components/local-time'
import { WorkspaceSection } from '@/features/crm-workspace/components/workspace-section'
import { cn } from '@/lib/utils'
import type { HistoryEntry } from '../file-history'

/** Who uploaded, scanned, refused, renamed, moved or archived this client's files. Shown to owners and admins. */
export function FileHistory({ entries }: { entries: HistoryEntry[] }) {
  return (
    <WorkspaceSection title="File history" description="Recent changes to this client's files, from the audit log. Visible to owners and admins.">
      {entries.length ? (
        <ul className="divide-y divide-border">
          {entries.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3 text-sm">
              <div className="min-w-0">
                <p className="text-foreground"><span className={cn('mr-2 px-1.5 py-0.5 text-[0.6875rem] font-semibold', entry.tone === 'warning' ? 'bg-warning/10 text-warning' : 'bg-muted text-foreground')}>{entry.what}</span><span className="break-words">{entry.file}</span></p>
                {entry.detail ? <p className="mt-1 text-xs text-muted-foreground">{entry.detail}</p> : null}
              </div>
              <p className="shrink-0 text-xs text-muted-foreground">{entry.who ?? 'System'} · <RelativeTime iso={entry.at} /></p>
            </li>
          ))}
        </ul>
      ) : <p className="px-5 py-6 text-sm text-muted-foreground">No file activity recorded yet.</p>}
    </WorkspaceSection>
  )
}
