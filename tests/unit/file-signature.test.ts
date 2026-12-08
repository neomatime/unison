import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { ALLOWED_ASSET_MIME } from '../../features/clients/assets-model.ts'
import { matchesSignature } from '../../features/clients/file-signature.ts'

const bytes = (...values: Array<number | string>) => Uint8Array.from(values.flatMap((v) => typeof v === 'number' ? [v] : [...v].map((c) => c.charCodeAt(0))))

test('real files of each allowed type pass, and a renamed program does not', () => {
  assert.ok(matchesSignature('application/pdf', bytes('%PDF-1.7')))
  assert.ok(matchesSignature('image/png', bytes(0x89, 'PNG\r\n', 0x1a, 0x0a)))
  assert.ok(matchesSignature('image/jpeg', bytes(0xff, 0xd8, 0xff, 0xe0)))
  assert.ok(matchesSignature('image/webp', bytes('RIFF', 0, 0, 0, 0, 'WEBP')))
  assert.ok(matchesSignature('audio/wav', bytes('RIFF', 0, 0, 0, 0, 'WAVE')))
  assert.ok(matchesSignature('video/mp4', bytes(0, 0, 0, 0x18, 'ftypmp42')))
  assert.ok(matchesSignature('audio/mpeg', bytes('ID3', 4)))
  assert.ok(matchesSignature('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', bytes('PK', 3, 4)))
  assert.ok(matchesSignature('text/csv', bytes('name,amount\nA,1')))
  const exe = bytes('MZ', 0x90, 0)
  for (const mime of ALLOWED_ASSET_MIME) assert.equal(matchesSignature(mime, exe), false, `${mime} must refuse a Windows program`)
  assert.equal(matchesSignature('text/plain', bytes('MZ', 0x90, 0x41)), false)
  assert.equal(matchesSignature('application/pdf', bytes()), false, 'an empty file is refused')
  assert.equal(matchesSignature('application/pdf', bytes('PK', 3, 4)), false, 'a zip is not a PDF')
})

test('uploads are checked against it on the server', () => {
  const source = readFileSync('features/clients/actions/profile-assets.ts', 'utf8')
  assert.match(source, /matchesSignature\(file\.mime/)
  assert.match(source, /remove\(\[file\.storagePath\]\)/, 'a file that fails the check is deleted from storage')
})

test('downloading a client file needs the Clients view right', () => {
  assert.match(readFileSync('app/api/documents/[documentId]/download/route.ts', 'utf8'), /myRight\('clients', 'view'\)/)
})
