import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

test('the Add client files page registers uploads through the checked server action, not a direct insert', () => {
  const page = readFileSync('features/delivery/components/project-documents-workspace.tsx', 'utf8')
  assert.match(page, /registerDocumentUploadsAction\(/)
  assert.doesNotMatch(page, /from\('documents'\)\s*\.insert|\.from\('documents'\)\.insert/)
})

test('the action checks path, type, size, content and scans before a file is kept', () => {
  const action = readFileSync('features/documents/actions/register-uploads.ts', 'utf8')
  assert.match(action, /startsWith\(`\$\{organization\.id\}\/`\)/)
  assert.match(action, /matchesSignature\(file\.mime/)
  assert.match(action, /scan_status: scanning \? 'pending' : 'unscanned'/)
  assert.match(action, /=== 'infected'\) \{ results\.push\('blocked'\)/)
  assert.match(action, /remove\(\[file\.storagePath\]\)/)
})

test('file records are written only by the server: the browser cannot insert or change checked fields', () => {
  const sql = readFileSync('supabase/migrations/20261205100000_documents_server_only_writes.sql', 'utf8')
  assert.match(sql, /drop policy if exists documents_insert/)
  assert.match(sql, /revoke insert on public\.documents from authenticated, anon/)
  for (const column of ['storage_path', 'mime_type', 'file_size', 'uploaded_by', 'scan_status', 'scan_detail', 'scanned_at', 'organization_id']) assert.match(sql, new RegExp(`new\.${column} is distinct from old\.${column}`))
  for (const file of ['features/clients/actions/profile-assets.ts', 'features/documents/actions/register-uploads.ts']) {
    const source = readFileSync(file, 'utf8')
    assert.match(source, /documentWriter\(\)/)
    assert.doesNotMatch(source, /\bdb\.from\('documents'\)\.insert/)
  }
  assert.match(readFileSync('features/documents/upload-checks.ts', 'utf8'), /createAdminSupabase\(\) as any/)
})
