import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = (path: string) => readFileSync(path, 'utf8')

test('the health route is closed without the shared secret, silent when no scanner is set up, and fails loudly when the scanner is down', () => {
  const route = read('app/api/scanner/health/route.ts')
  assert.match(route, /isRunnerAuthorised\(request\.headers\.get\('authorization'\), secret\)/)
  assert.match(route, /if \(!scannerConfigured\(\)\) return respond\(\{ configured: false, ok: true \}, 200\)/)
  assert.match(route, /respond\(\{ configured: true, ok: false, alerted: await alert\(reason\) \}, 503\)/)
  assert.match(route, /process\.env\.SCANNER_ALERT_EMAIL/)
  assert.doesNotMatch(route, /createAdminSupabase|CLAMAV_SCAN_TOKEN/, 'the route needs neither storage access nor the scan token')
})

test('the path is exempt from the sign-in redirect and scheduled once a day', () => {
  assert.match(read('proxy.ts'), /'\/api\/scanner\/health'/)
  assert.ok(JSON.parse(read('vercel.json')).crons.some((cron: { path: string; schedule: string }) => cron.path === '/api/scanner/health' && cron.schedule === '30 3 * * *'))
})

test('the scanner\'s /health asks clamd, so a killed clamd is not reported as healthy', () => {
  const server = read('services/clamav-scanner/server.mjs')
  assert.match(server, /zPING/)
  assert.match(server, /alive \? 200 : 503/)
})
