import 'server-only'

import { readVerdict, type ScanVerdict } from '@/features/clients/scan-model'

/** True when the scanner service is set up. Without it, new files are stored as "not scanned" and still open (as before). */
export const scannerConfigured = () => Boolean(process.env.CLAMAV_SCAN_URL && process.env.CLAMAV_SCAN_TOKEN)

/**
 * Asks the scanner service to scan the file behind a short-lived signed link. The service fetches the file itself, so it needs
 * no storage credentials. A timeout, an unreachable service or a bad reply is an error, never "clean".
 */
export async function scanSignedUrl(signedUrl: string): Promise<ScanVerdict> {
  try {
    const response = await fetch(process.env.CLAMAV_SCAN_URL!, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.CLAMAV_SCAN_TOKEN}` },
      body: JSON.stringify({ url: signedUrl }),
      signal: AbortSignal.timeout(45_000),
    })
    if (!response.ok) return { status: 'error', detail: `The scanner answered ${response.status}.` }
    return readVerdict(await response.json())
  } catch {
    return { status: 'error', detail: 'The scanner could not be reached.' }
  }
}
