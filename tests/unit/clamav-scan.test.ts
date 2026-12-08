import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { canOpen, readVerdict, scanLabel } from '../../features/clients/scan-model.ts'
import { END_OF_STREAM, frameChunk, isAllowedUrl, isAuthorised, parseReply } from '../../services/clamav-scanner/protocol.mjs'

test('only clean or never-scanned files can be opened', () => {
  for (const status of ['clean', 'unscanned']) assert.equal(canOpen(status), true)
  for (const status of ['pending', 'error', 'infected']) assert.equal(canOpen(status), false)
  assert.equal(scanLabel('error'), 'Scan failed')
})

test('a scanner reply is clean only when it clearly says so', () => {
  assert.deepEqual(readVerdict({ status: 'clean' }), { status: 'clean', detail: null })
  assert.equal(readVerdict({ status: 'infected', signature: 'Eicar-Test-Signature' }).detail, 'Eicar-Test-Signature')
  for (const body of [null, {}, { status: 'ok' }, 'clean']) assert.equal(readVerdict(body).status, 'error')
})

test('clamd replies are read strictly, and the INSTREAM framing is right', () => {
  assert.deepEqual(parseReply('stream: OK\0'), { status: 'clean' })
  assert.deepEqual(parseReply('stream: Eicar-Test-Signature FOUND\0'), { status: 'infected', signature: 'Eicar-Test-Signature' })
  assert.equal(parseReply('INSTREAM size limit exceeded. ERROR').status, 'error')
  assert.equal(parseReply('').status, 'error')
  const framed = frameChunk(Buffer.from('abc'))
  assert.deepEqual([...framed], [0, 0, 0, 3, 97, 98, 99])
  assert.deepEqual([...END_OF_STREAM], [0, 0, 0, 0])
})

test('the scanner service accepts only its own token and only storage links', () => {
  assert.equal(isAuthorised('Bearer secret-token', 'secret-token'), true)
  assert.equal(isAuthorised('Bearer secret-tokeX', 'secret-token'), false)
  assert.equal(isAuthorised(undefined, 'secret-token'), false)
  assert.equal(isAuthorised('Bearer anything', ''), false, 'no configured token means nobody gets in')
  const host = 'abc.supabase.co'
  assert.equal(isAllowedUrl('https://abc.supabase.co/storage/v1/object/sign/x?token=1', host), true)
  for (const url of ['http://abc.supabase.co/x', 'https://evil.com/x', 'https://abc.supabase.co.evil.com/x', 'https://user:pw@abc.supabase.co/x', 'not a url']) assert.equal(isAllowedUrl(url, host), false, url)
  assert.equal(isAllowedUrl('https://abc.supabase.co/x', ''), false)
})

test('uploads are scanned, infected files are removed, and blocked files are not handed out', () => {
  const actions = readFileSync('features/clients/actions/profile-assets.ts', 'utf8')
  assert.match(actions, /scan_status: scanning \? 'pending' : 'unscanned'/)
  assert.match(readFileSync('features/documents/upload-checks.ts', 'utf8'), /verdict\.status === 'infected'[\s\S]{0,160}remove\(\[path\]\)/)
  assert.match(actions, /rescanAssetAction/)
  assert.match(readFileSync('app/api/documents/[documentId]/download/route.ts', 'utf8'), /canOpen\(document\.scan_status\)/)
  assert.match(readFileSync('lib/security/clamav.ts', 'utf8'), /status: 'error', detail: 'The scanner could not be reached\.'/)
  assert.match(readFileSync('supabase/migrations/20261203100000_document_scan_status.sql', 'utf8'), /scan_status text not null default 'unscanned'/)
})
