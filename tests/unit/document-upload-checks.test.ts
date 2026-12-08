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
