import { createHmac, timingSafeEqual } from 'node:crypto'
import { Buffer } from 'node:buffer'

// Botxon webhook-ийн гарын үсэг: "sha256=" + HMAC-SHA256(raw body, secret).
// raw body дээр шалгана — JSON.parse-аас ӨМНӨ.
export function verifySignature(raw: string, sig: string, secret: string): boolean {
  const a = Buffer.from(sig)
  const b = Buffer.from('sha256=' + createHmac('sha256', secret).update(raw).digest('hex'))
  return a.length === b.length && timingSafeEqual(a, b) // constant-time
}
