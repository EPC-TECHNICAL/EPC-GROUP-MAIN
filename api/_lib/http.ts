import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getAllowedOrigins } from './env'

export const MAX_BODY_BYTES = 100 * 1024

/** Error with an HTTP status. Its message is safe to show the client. Anything else becomes a generic 500. */
export class HttpError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const SLUG_RE = /^[a-z0-9-]{2,40}$/
export const EMAIL_RE =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/
export const DOMAIN_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const CONTROL_SINGLE = /[\u0000-\u001f\u007f\p{Cf}\p{Zl}\p{Zp}]/u
const CONTROL_MULTI = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\p{Cf}]/u

export function header(req: VercelRequest, name: string): string | undefined {
  const value = req.headers[name.toLowerCase()]
  return Array.isArray(value) ? value[0] : value
}

/**
 * Client IP for rate limiting. Only headers the platform itself sets are trusted:
 * x-vercel-forwarded-for is overwritten by Vercel's edge, and the LAST x-forwarded-for hop is the one
 * appended by the nearest trusted proxy. The first hop and x-real-ip are client-controlled and ignored.
 */
export function clientIp(req: VercelRequest): string {
  const vercel = header(req, 'x-vercel-forwarded-for')
  if (vercel) return vercel.split(',')[0].trim().slice(0, 64)
  const forwarded = header(req, 'x-forwarded-for')
  if (forwarded) return (forwarded.split(',').pop() ?? '').trim().slice(0, 64) || 'unknown'
  return req.socket?.remoteAddress ?? 'unknown'
}

export function setSecurityHeaders(res: VercelResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'")
  res.setHeader('Cache-Control', 'no-store')
}

/** Sends a JSON response with security headers. Errors use the shape { error: string }. */
export function json(res: VercelResponse, status: number, body: unknown): void {
  setSecurityHeaders(res)
  res.status(status).json(body)
}

/**
 * CORS handling. Returns true when the request was a preflight (OPTIONS) and was answered.
 * - 'public'  (ingest): any origin. Safe because it has no cookies and needs the x-api-key secret.
 * - 'admin'   (default): only origins listed in ALLOWED_ORIGINS. Same-origin browser calls need no CORS headers.
 */
export type CorsMode = 'public' | 'admin'

export function handleCors(req: VercelRequest, res: VercelResponse, mode: CorsMode = 'admin'): boolean {
  if (mode === 'public') {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key')
    res.setHeader('Access-Control-Max-Age', '600')
  } else {
    const origin = header(req, 'origin')
    res.setHeader('Vary', 'Origin')
    if (origin && getAllowedOrigins().includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin)
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
      res.setHeader('Access-Control-Max-Age', '600')
    }
  }

  if (req.method === 'OPTIONS') {
    setSecurityHeaders(res)
    res.status(204).end()
    return true
  }
  return false
}

/** Sends 405 and returns false unless the method is in the allow-list. */
export function allowMethods(req: VercelRequest, res: VercelResponse, methods: readonly string[]): boolean {
  if (typeof req.method === 'string' && methods.includes(req.method)) return true
  res.setHeader('Allow', methods.join(', '))
  json(res, 405, { error: 'Method not allowed.' })
  return false
}

export function sendRateLimited(res: VercelResponse, retryAfter: number): void {
  res.setHeader('Retry-After', String(retryAfter))
  json(res, 429, { error: 'Too many requests. Please try again later.' })
}

/** Converts a thrown error into a response. HttpError keeps its message. Anything else is logged and becomes a generic 500. */
export function handleError(res: VercelResponse, err: unknown, scope: string): void {
  if (err instanceof HttpError) {
    json(res, err.status, { error: err.message })
    return
  }
  const detail =
    err instanceof Error ? err.message : typeof err === 'object' && err !== null && 'message' in err ? String(err.message) : 'unknown error'
  console.error(`[${scope}] unexpected error: ${detail}`)
  json(res, 500, { error: 'Something went wrong. Please try again.' })
}

/**
 * Reads a JSON object body with a size cap (default 100 KB). Throws HttpError on failure.
 * Vercel may pre-parse the body, so the size is re-checked after parsing.
 */
export function readJson(req: VercelRequest, maxBytes = MAX_BODY_BYTES): Record<string, unknown> {
  const declared = Number(header(req, 'content-length'))
  if (Number.isFinite(declared) && declared > maxBytes) throw new HttpError(413, 'Request body is too large.')

  const raw: unknown = req.body
  let parsed: unknown = raw
  if (typeof raw === 'string' || Buffer.isBuffer(raw)) {
    const text = typeof raw === 'string' ? raw : raw.toString('utf8')
    if (Buffer.byteLength(text, 'utf8') > maxBytes) throw new HttpError(413, 'Request body is too large.')
    if (text.trim() === '') throw new HttpError(400, 'Request body is required.')
    try {
      parsed = JSON.parse(text)
    } catch {
      throw new HttpError(400, 'Request body must be valid JSON.')
    }
  } else if (raw === undefined || raw === null) {
    throw new HttpError(400, 'Request body is required.')
  }

  if (!isPlainObject(parsed)) throw new HttpError(400, 'Request body must be a JSON object.')
  if (Buffer.byteLength(JSON.stringify(parsed), 'utf8') > maxBytes) {
    throw new HttpError(413, 'Request body is too large.')
  }
  return parsed
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// ---------------------------------------------------------------- validators
// Each one throws HttpError(400) with a message naming the field. Names come from the
// code, never from user input.

type StringOptions = { min?: number; max: number; singleLine?: boolean; multiline?: boolean }

/** Required trimmed string with length bounds (in characters) and control-character rejection. */
export function reqString(value: unknown, field: string, opts: StringOptions): string {
  if (value === undefined || value === null) throw new HttpError(400, `${field} is required.`)
  if (typeof value !== 'string') throw new HttpError(400, `${field} must be text.`)
  const text = value.trim()
  const min = opts.min ?? 1
  const length = [...text].length
  if (length < min || length > opts.max) {
    throw new HttpError(400, `${field} must be between ${min} and ${opts.max} characters.`)
  }
  const pattern = opts.multiline && !opts.singleLine ? CONTROL_MULTI : CONTROL_SINGLE
  if (pattern.test(text)) throw new HttpError(400, `${field} contains invalid characters.`)
  return text
}

/** Optional string. Missing, null, or blank becomes null. */
export function optString(value: unknown, field: string, opts: StringOptions): string | null {
  if (value === undefined || value === null) return null
  if (typeof value === 'string' && value.trim() === '') return null
  return reqString(value, field, { ...opts, min: 0 })
}

export function emailValue(value: unknown, field = 'email'): string {
  const text = reqString(value, field, { max: 254, singleLine: true })
  if (!EMAIL_RE.test(text)) throw new HttpError(400, `${field} must be a valid email address.`)
  return text
}

export function uuidValue(value: unknown, field = 'id'): string {
  if (typeof value !== 'string' || !UUID_RE.test(value)) throw new HttpError(400, `${field} must be a valid id.`)
  return value.toLowerCase()
}

export function optUuid(value: unknown, field: string): string | null {
  if (value === undefined || value === null || value === '') return null
  return uuidValue(value, field)
}

export function enumValue<T extends string>(value: unknown, field: string, allowed: readonly T[]): T {
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
    throw new HttpError(400, `${field} is invalid.`)
  }
  return value as T
}

/** Optional YYYY-MM-DD date. Rejects impossible dates such as 2026-02-30. */
export function optDate(value: unknown, field: string): string | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string' || !DATE_RE.test(value)) throw new HttpError(400, `${field} must be a date (YYYY-MM-DD).`)
  const parsed = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, `${field} must be a valid date.`)
  }
  return value
}

/** Optional domain name (lowercased). No scheme, path, or port. */
export function optDomain(value: unknown, field = 'domain'): string | null {
  const text = optString(value, field, { max: 253, singleLine: true })
  if (text === null) return null
  const lowered = text.toLowerCase()
  if (!DOMAIN_RE.test(lowered)) throw new HttpError(400, `${field} must be a bare domain such as example.com.`)
  return lowered
}
