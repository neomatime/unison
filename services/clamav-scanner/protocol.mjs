// The pure parts of the scanner service: how to talk to clamd, how to read its answer, who may call, and which links may be fetched.
import { timingSafeEqual } from 'node:crypto'

/** One INSTREAM chunk: four bytes of length (big-endian), then the data. */
export function frameChunk(data) {
  const header = Buffer.alloc(4)
  header.writeUInt32BE(data.length, 0)
  return Buffer.concat([header, data])
}
export const END_OF_STREAM = Buffer.alloc(4)

/** clamd's reply to INSTREAM: "stream: OK", "stream: <name> FOUND" or an ERROR line. Anything else is an error, never clean. */
export function parseReply(text) {
  const line = String(text).replace(/\0/g, '').trim()
  if (/^stream: OK$/.test(line)) return { status: 'clean' }
  const found = line.match(/^stream: (.+) FOUND$/)
  if (found) return { status: 'infected', signature: found[1] }
  return { status: 'error', detail: line.slice(0, 200) || 'empty reply' }
}

export function isAuthorised(header, token) {
  if (!token || typeof header !== 'string' || !header.startsWith('Bearer ')) return false
  const given = Buffer.from(header.slice(7))
  const wanted = Buffer.from(token)
  return given.length === wanted.length && timingSafeEqual(given, wanted)
}

/** Only an https link on the allowed storage host, so the service cannot be pointed at anything else (no SSRF). */
export function isAllowedUrl(value, allowedHost) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password && Boolean(allowedHost) && url.hostname === allowedHost
  } catch {
    return false
  }
}
