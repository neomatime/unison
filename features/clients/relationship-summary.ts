// The relationship summary's text rules. Pure: no directive, no server code.
export const SUMMARY_LIMITS = { relationship_summary: 2000, strategic_notes: 4000, key_priorities: 2000 } as const
export const MAX_PRIORITIES = 10

/** One priority or note per line; blank lines and stray bullet marks are dropped. */
export const toLines = (value: string | null | undefined): string[] =>
  String(value ?? '').split(/\r?\n/).map((line) => line.replace(/^\s*(?:[-*•]\s+)/, '').trim()).filter(Boolean)

/** Cleans a field for saving: trimmed, empty becomes null, and over-long text is refused (null return means too long). */
export function cleanSummaryField(value: unknown, max: number): { value: string | null } | { error: true } {
  const text = String(value ?? '').replace(/\r\n/g, '\n').trim()
  if (text.length > max) return { error: true }
  return { value: text || null }
}
