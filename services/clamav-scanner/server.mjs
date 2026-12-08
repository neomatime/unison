// A small HTTP front for clamd. POST /scan with { url } (a short-lived signed storage link) and a bearer token; replies
// { status: 'clean' | 'infected' | 'error', signature? }. Environment: SCAN_TOKEN, ALLOWED_HOST, PORT (8080), CLAMD_HOST, CLAMD_PORT.
import { createServer } from 'node:http'
import { connect } from 'node:net'

import { END_OF_STREAM, frameChunk, isAllowedUrl, isAuthorised, parseReply } from './protocol.mjs'

const { SCAN_TOKEN, ALLOWED_HOST, PORT = '8080', CLAMD_HOST = '127.0.0.1', CLAMD_PORT = '3310' } = process.env
const MAX_BYTES = 50 * 1024 * 1024

function scanStream(body) {
  return new Promise((resolve, reject) => {
    const socket = connect(Number(CLAMD_PORT), CLAMD_HOST)
    let reply = ''
    let sent = 0
    socket.setTimeout(40_000, () => socket.destroy(new Error('clamd timed out')))
    socket.on('data', (chunk) => { reply += chunk.toString() })
    socket.on('error', reject)
    socket.on('close', () => resolve(parseReply(reply)))
    socket.write('zINSTREAM\0')
    ;(async () => {
      for await (const chunk of body) {
        sent += chunk.length
        if (sent > MAX_BYTES) throw new Error('file too large')
        for (let at = 0; at < chunk.length; at += 64 * 1024) socket.write(frameChunk(Buffer.from(chunk.subarray(at, at + 64 * 1024))))
      }
      socket.write(END_OF_STREAM)
    })().catch((error) => socket.destroy(error))
  })
}

// Whether clamd itself answers. The HTTP front can stay up after clamd has been killed (it was, when memory ran out), so /health asks clamd.
function clamdAlive() {
  return new Promise((resolve) => {
    const socket = connect(Number(CLAMD_PORT), CLAMD_HOST)
    let reply = ''
    const done = (value) => { socket.destroy(); resolve(value) }
    socket.setTimeout(3_000, () => done(false))
    socket.on('error', () => done(false))
    socket.on('data', (chunk) => { reply += chunk.toString(); if (reply.includes('PONG')) done(true) })
    socket.write('zPING\0')
  })
}

const send = (response, status, body) => { response.writeHead(status, { 'content-type': 'application/json' }); response.end(JSON.stringify(body)) }

createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/health') { const alive = await clamdAlive(); return send(response, alive ? 200 : 503, { ok: alive }) }
  if (request.method !== 'POST' || request.url !== '/scan') return send(response, 404, { error: 'not found' })
  if (!isAuthorised(request.headers.authorization, SCAN_TOKEN)) return send(response, 401, { error: 'unauthorised' })
  try {
    let raw = ''
    for await (const chunk of request) { raw += chunk; if (raw.length > 4096) return send(response, 413, { error: 'too large' }) }
    const { url } = JSON.parse(raw)
    if (!isAllowedUrl(url, ALLOWED_HOST)) return send(response, 400, { error: 'link not allowed' })
    const file = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30_000) })
    if (!file.ok || !file.body) return send(response, 502, { status: 'error', detail: `storage answered ${file.status}` })
    if (Number(file.headers.get('content-length') ?? 0) > MAX_BYTES) return send(response, 413, { error: 'file too large' })
    send(response, 200, await scanStream(file.body))
  } catch (error) {
    send(response, 200, { status: 'error', detail: String(error?.message ?? error).slice(0, 200) })
  }
}).listen(Number(PORT))
