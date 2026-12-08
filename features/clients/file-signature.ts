// Does a file's content look like the type it claims to be? Pure: no directive, no server code. A browser reports a file's type from
// its name, so a renamed program would pass the type check alone; the first bytes of a real PDF, image or Office file are fixed.
// This does not replace a malware scan: it only refuses files that are not what they say.
const ascii = (bytes: Uint8Array, from: number, text: string) => text.length + from <= bytes.length && [...text].every((char, index) => bytes[from + index] === char.charCodeAt(0))

export const SIGNATURE_SAMPLE_BYTES = 4096

export function matchesSignature(mime: string, bytes: Uint8Array): boolean {
  if (bytes.length === 0) return false
  switch (mime) {
    case 'application/pdf': return ascii(bytes, 0, '%PDF-')
    case 'image/png': return bytes.length >= 8 && bytes[0] === 0x89 && ascii(bytes, 1, 'PNG\r\n') && bytes[6] === 0x1a && bytes[7] === 0x0a
    case 'image/jpeg': return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    case 'image/webp': return ascii(bytes, 0, 'RIFF') && ascii(bytes, 8, 'WEBP')
    case 'audio/wav': return ascii(bytes, 0, 'RIFF') && ascii(bytes, 8, 'WAVE')
    case 'video/mp4': return ascii(bytes, 4, 'ftyp')
    case 'audio/mpeg': return ascii(bytes, 0, 'ID3') || (bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0)
    // Word, Excel and PowerPoint files are zip containers.
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
    case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04
    // Plain text and CSV: no NUL bytes, and not a program or a zip dressed up as text.
    case 'text/plain':
    case 'text/csv':
      return !bytes.includes(0) && !ascii(bytes, 0, 'MZ') && !ascii(bytes, 0, 'PK') && !ascii(bytes, 0, '\x7fELF')
    default: return false
  }
}
