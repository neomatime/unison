import { NextResponse } from 'next/server'

import { isRunnerAuthorised } from '@/lib/billing/runner-auth'
import { readCronSecret } from '@/lib/env'
import { sendEmail } from '@/lib/email/send-email'
import { escapeHtml } from '@/lib/email/templates/safe'
import { scannerConfigured } from '@/lib/security/clamav'

// The scanner health check: the host's cron calls this once a day with the shared secret. It asks the scanner whether it is up (the
// scanner answers only when ClamAV itself answers). When it is not, the route answers 503, so the cron run shows as failed, and it
// emails SCANNER_ALERT_EMAIL when that is set. It holds no storage or database access and answers with a status only.
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const respond = (body: Record<string, unknown>, status: number) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const looksLikeAddress = (value: string | undefined): value is string => Boolean(value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))

async function alert(reason: string) {
  const to = process.env.SCANNER_ALERT_EMAIL
  if (!looksLikeAddress(to)) return false
  const when = new Date().toISOString()
  const text = `The UNISON virus scanner is not answering (${reason}) as of ${when}.\n\nNew client files will show "Scan failed" and stay blocked until it is back. Check the scanner on Fly.io (app unison-clamav-scanner): fly status, then fly logs.`
  try {
    await sendEmail({ to, template: { subject: 'UNISON virus scanner is down', text, html: `<p>The UNISON virus scanner is not answering (${escapeHtml(reason)}) as of ${escapeHtml(when)}.</p><p>New client files will show &ldquo;Scan failed&rdquo; and stay blocked until it is back. Check the scanner on Fly.io (app unison-clamav-scanner): <code>fly status</code>, then <code>fly logs</code>.</p>` } })
    return true
  } catch {
    console.error('[scanner-health] the alert email could not be sent')
    return false
  }
}

async function handle(request: Request) {
  let secret: string
  try {
    secret = readCronSecret(process.env)
  } catch {
    console.error('[scanner-health] the runner secret is not configured')
    return respond({ message: 'Unavailable.' }, 503)
  }
  if (!isRunnerAuthorised(request.headers.get('authorization'), secret)) return respond({ message: 'Unauthorised.' }, 401)
  if (!scannerConfigured()) return respond({ configured: false, ok: true }, 200)

  let reason: string | null = null
  try {
    const response = await fetch(new URL('/health', process.env.CLAMAV_SCAN_URL!), { signal: AbortSignal.timeout(20_000), cache: 'no-store' })
    if (!response.ok) reason = `it answered ${response.status}`
  } catch {
    reason = 'it could not be reached'
  }
  if (!reason) return respond({ configured: true, ok: true }, 200)
  console.error('[scanner-health] the scanner is down:', reason)
  return respond({ configured: true, ok: false, alerted: await alert(reason) }, 503)
}

export async function GET(request: Request) {
  return handle(request)
}

export async function POST(request: Request) {
  return handle(request)
}
