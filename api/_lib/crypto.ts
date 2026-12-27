import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { requireEnv } from './env'

const VERSION = 'v2'
const LEGACY_VERSION = 'v1'
const B64_RE = /^[A-Za-z0-9+/]*={0,2}$/
const ALGORITHM = 'aes-256-gcm'
const IV_BYTES = 12
const TAG_BYTES = 16
const HEX_RE = /^[0-9a-f]+$/i

/** Reads ENCRYPTION_KEY (base64 of exactly 32 bytes). Read per call so a missing key fails loudly. */
function getKey(): Buffer {
  const key = Buffer.from(requireEnv('ENCRYPTION_KEY'), 'base64')
  if (key.length !== 32) throw new Error('ENCRYPTION_KEY must be base64 encoding of exactly 32 bytes.')
  return key
}

/** Throws if ENCRYPTION_KEY is missing or malformed. Call before a batch of decrypts. */
export function assertEncryptionKey(): void {
  getKey()
}

/**
 * AES-256-GCM with a fresh random 12-byte IV. Output: "v2:<iv b64>:<tag b64>:<data b64>".
 * `aad` (for example "employees:<row id>:phone") is authenticated but not stored, so a ciphertext copied
 * to another row or column fails to decrypt.
 */
export function encrypt(plain: string, aad?: string): string {
  if (typeof plain !== 'string') throw new TypeError('encrypt() expects a string.')
  const iv = randomBytes(IV_BYTES)
  const cipher = createCipheriv(ALGORITHM, getKey(), iv, { authTagLength: TAG_BYTES })
  if (aad) cipher.setAAD(Buffer.from(aad, 'utf8'))
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [VERSION, iv.toString('base64'), tag.toString('base64'), data.toString('base64')].join(':')
}

/** Reverses encrypt(). Throws on a malformed payload or any tampering (GCM auth failure). Reads legacy v1 (no AAD). */
export function decrypt(payload: string, aad?: string): string {
  if (typeof payload !== 'string') throw new TypeError('decrypt() expects a string.')
  const parts = payload.split(':')
  if (parts.length !== 4 || (parts[0] !== VERSION && parts[0] !== LEGACY_VERSION)) throw new Error('Unsupported ciphertext format.')
  if (!parts.slice(1).every(p => B64_RE.test(p))) throw new Error('Malformed ciphertext.')
  const iv = Buffer.from(parts[1], 'base64')
  const tag = Buffer.from(parts[2], 'base64')
  const data = Buffer.from(parts[3], 'base64')
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) throw new Error('Malformed ciphertext.')
  const decipher = createDecipheriv(ALGORITHM, getKey(), iv, { authTagLength: TAG_BYTES })
  if (parts[0] === VERSION && aad) decipher.setAAD(Buffer.from(aad, 'utf8'))
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
}

/** SHA-256 as lowercase hex. Used for API key storage. */
export function sha256Hex(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex')
}

/** Constant-time comparison of two hex strings. Returns false for any malformed or mismatched input. */
export function timingSafeEqualHex(a: unknown, b: unknown): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false
  if (a.length === 0 || a.length !== b.length || a.length % 2 !== 0) return false
  if (!HEX_RE.test(a) || !HEX_RE.test(b)) return false
  return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'))
}

/** New site API key: "epc_live_" + 32 random bytes as base64url (43 chars). */
export function generateApiKey(): string {
  return `epc_live_${randomBytes(32).toString('base64url')}`
}
