import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getServiceClient } from './_lib/supabaseAdmin'
import { sha256Hex, timingSafeEqualHex } from './_lib/crypto'
import {
  allowMethods,
  clientIp,
  emailValue,
  enumValue,
  handleCors,
  handleError,
  header,
  HttpError,
  isPlainObject,
  json,
  optString,
  readJson,
  reqString,
  sendRateLimited,
} from './_lib/http'
import { rateLimit } from './_lib/ratelimit'

const EVENT_TYPES = ['contact', 'query', 'order', 'signup', 'alert', 'other'] as const
// Format of keys produced by generateApiKey(): prefix + 43 base64url characters.
const KEY_RE = /^epc_live_[A-Za-z0-9_-]{43}$/
const PAYLOAD_MAX_BYTES = 8 * 1024
const MINUTE_MS = 60_000

/** Public ingest from the websites. Authenticated by x-api-key only (no cookies), so CORS is open. */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handleCors(req, res, 'public')) return
  if (!allowMethods(req, res, ['POST'])) return

  try {
    const ipLimit = rateLimit(`ingest-ip:${clientIp(req)}`, 120, MINUTE_MS)
    if (!ipLimit.ok) return sendRateLimited(res, ipLimit.retryAfter)

    const rawKey = header(req, 'x-api-key')
    if (typeof rawKey !== 'string' || !KEY_RE.test(rawKey)) {
      return json(res, 401, { error: 'Invalid API key.' })
    }

    // Keyed by the hash, so the limiter never holds the plaintext key.
    const keyHash = sha256Hex(rawKey)
    const keyLimit = rateLimit(`ingest-key:${keyHash}`, 60, MINUTE_MS)
    if (!keyLimit.ok) return sendRateLimited(res, keyLimit.retryAfter)

    const db = getServiceClient()
    const { data: site, error: siteError } = await db
      .from('sites')
      .select('id, api_key_hash, active')
      .eq('api_key_hash', keyHash)
      .maybeSingle()
    if (siteError) throw siteError

    // Same generic 401 for unknown, mismatched, and inactive keys, so callers learn nothing.
    if (!site || !site.active || !timingSafeEqualHex(site.api_key_hash, keyHash)) {
      return json(res, 401, { error: 'Invalid API key.' })
    }

    const body = readJson(req)
    const type = body.type === undefined || body.type === null ? 'query' : enumValue(body.type, 'type', EVENT_TYPES)
    const title = reqString(body.title, 'title', { max: 200, singleLine: true })
    const eventBody = optString(body.body, 'body', { max: 5000, multiline: true })
    const fromName = optString(body.from_name, 'from_name', { max: 160, singleLine: true })
    const fromEmail =
      body.from_email === undefined || body.from_email === null || body.from_email === ''
        ? null
        : emailValue(body.from_email, 'from_email')
    const payload = parsePayload(body.payload)

    const { data: event, error: insertError } = await db
      .from('events')
      .insert({
        site_id: site.id,
        type,
        title,
        body: eventBody,
        from_name: fromName,
        from_email: fromEmail,
        payload,
      })
      .select('id')
      .single()
    if (insertError) throw insertError

    const { error: seenError } = await db
      .from('sites')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', site.id)
    if (seenError) console.error('[ingest] could not update sites.last_seen_at')

    json(res, 201, { ok: true, id: (event as { id: string }).id })
  } catch (err) {
    handleError(res, err, 'ingest')
  }
}

/** Optional JSON object, capped at 8 KB when serialized. */
function parsePayload(value: unknown): Record<string, unknown> {
  if (value === undefined || value === null) return {}
  if (!isPlainObject(value)) throw new HttpError(400, 'payload must be a JSON object.')
  if (Buffer.byteLength(JSON.stringify(value), 'utf8') > PAYLOAD_MAX_BYTES) {
    throw new HttpError(413, 'payload must be 8 KB or smaller.')
  }
  return value
}
