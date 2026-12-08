// What a file's scan state allows. Pure: no directive, no server code.
export const SCAN_STATUSES = ['unscanned', 'pending', 'clean', 'infected', 'error'] as const
export type ScanStatus = (typeof SCAN_STATUSES)[number]

/** A file can be opened when it is clean, or when no scanner was ever configured for it. Pending, failed and infected files are blocked. */
export const canOpen = (status: string | null | undefined): boolean => status === 'clean' || status === 'unscanned' || status == null

export const scanLabel = (status: string | null | undefined): string | null =>
  status === 'pending' ? 'Scan pending' : status === 'error' ? 'Scan failed' : status === 'infected' ? 'Blocked: virus found' : status === 'unscanned' ? 'Not scanned' : null

export type ScanVerdict = { status: 'clean' | 'infected' | 'error'; detail: string | null }

/** Reads the scanner service's reply. Anything that is not a clear "clean" or "infected" is an error, so the file stays blocked. */
export function readVerdict(body: unknown): ScanVerdict {
  const value = body as { status?: unknown; signature?: unknown } | null
  if (value?.status === 'clean') return { status: 'clean', detail: null }
  if (value?.status === 'infected') return { status: 'infected', detail: typeof value.signature === 'string' ? value.signature.slice(0, 200) : 'Malware detected' }
  return { status: 'error', detail: 'The scanner gave no clear answer.' }
}
