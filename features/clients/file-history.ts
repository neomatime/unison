// How a file's audit events read to a person. Pure: no directive, no server code.
export type AuditRow = { id: string; action: string; actor_id: string | null; resource_id: string | null; old_value: Record<string, any> | null; new_value: Record<string, any> | null; created_at: string }
export type HistoryEntry = { id: string; at: string; who: string | null; file: string; what: string; detail: string | null; tone: 'normal' | 'warning' }

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null)

/** One audit row as a sentence. `names` maps a file's id to its current name; `fallbackName` is used when a row carries its own. */
export function describeFileEvent(row: AuditRow, fileName: (id: string | null) => string | null, who: (id: string | null) => string | null): HistoryEntry {
  const next = row.new_value ?? {}
  const prev = row.old_value ?? {}
  const base = { id: row.id, at: row.created_at, who: who(row.actor_id), file: text(next.name) ?? fileName(row.resource_id) ?? text(next.display_name) ?? 'A file' }
  switch (row.action) {
    case 'upload': return { ...base, what: 'Uploaded', detail: null, tone: 'normal' }
    case 'insert': return { ...base, what: 'Added', detail: null, tone: 'normal' }
    case 'upload_refused': return { ...base, what: 'Refused', detail: 'The file did not match its type, so it was removed.', tone: 'warning' }
    case 'scan': {
      const status = text(next.status)
      if (status === 'clean') return { ...base, what: 'Scanned: clean', detail: null, tone: 'normal' }
      if (status === 'infected') return { ...base, what: 'Virus found', detail: 'The file was removed.', tone: 'warning' }
      return { ...base, what: 'Scan failed', detail: 'The file stays blocked until it is scanned again.', tone: 'warning' }
    }
    case 'delete': return { ...base, what: 'Deleted', detail: null, tone: 'warning' }
    case 'update': {
      if (!prev.archived_at && next.archived_at) return { ...base, what: 'Archived', detail: null, tone: 'normal' }
      if (prev.archived_at && !next.archived_at) return { ...base, what: 'Restored', detail: null, tone: 'normal' }
      if (text(prev.display_name) !== text(next.display_name) && text(next.display_name)) return { ...base, what: 'Renamed', detail: `From ${text(prev.display_name) ?? 'its old name'}.`, tone: 'normal' }
      if (prev.asset_category !== next.asset_category || prev.collection_id !== next.collection_id) return { ...base, what: 'Moved', detail: text(next.asset_category) ?? 'Uncategorised', tone: 'normal' }
      if (prev.description !== next.description) return { ...base, what: 'Description changed', detail: null, tone: 'normal' }
      return { ...base, what: 'Edited', detail: null, tone: 'normal' }
    }
    default: return { ...base, what: row.action, detail: null, tone: 'normal' }
  }
}
