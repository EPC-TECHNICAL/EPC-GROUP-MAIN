import type { VercelRequest, VercelResponse } from '@vercel/node'
import { requireAdmin } from './_lib/auth'
import { env } from './_lib/env'
import { getServiceClient } from './_lib/supabaseAdmin'
import {
  allowMethods,
  emailValue,
  handleCors,
  handleError,
  json,
  readJson,
  reqString,
  sendRateLimited,
} from './_lib/http'
import { rateLimit } from './_lib/ratelimit'

const RESEND_URL = 'https://api.resend.com/emails'
const HOUR_MS = 60 * 60 * 1000
const MAIL_LIMIT_PER_HOUR = 20

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handleCors(req, res)) return
  if (!allowMethods(req, res, ['POST'])) return

  const admin = await requireAdmin(req, res)
  if (!admin) return

  const apiKey = env('RESEND_API_KEY')
  const from = env('MAIL_FROM')
  if (!apiKey || !from) {
    json(res, 503, { error: 'Email is not configured yet.' })
    return
  }

  const limit = rateLimit(`mail:${admin.userId}`, MAIL_LIMIT_PER_HOUR, HOUR_MS)
  if (!limit.ok) {
    res.setHeader('Retry-After', String(limit.retryAfter))
    json(res, 429, { error: 'Too many emails sent. Please try again later.' })
    return
  }

  try {
    const body = readJson(req)
    const to = emailValue(body.to, 'to')
    const subject = reqString(body.subject, 'subject', { max: 200, singleLine: true })
    const text = reqString(body.body, 'body', { max: 20000, multiline: true })
    const html = escapeHtml(text).replace(/\r\n|\r|\n/g, '<br>')

    let status: 'sent' | 'failed' = 'failed'
    let providerId: string | null = null
    let errorText: string | null = null
    try {
      const upstream = await fetch(RESEND_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [to], subject, text, html }),
        signal: AbortSignal.timeout(15_000),
      })
      const data = (await upstream.json().catch(() => null)) as { id?: unknown } | null
      if (upstream.ok && data && typeof data.id === 'string') {
        status = 'sent'
        providerId = data.id.slice(0, 100)
      } else {
        errorText = `Mail provider responded with HTTP ${upstream.status}.`
      }
    } catch {
      errorText = 'Network error while contacting the mail provider.'
    }

    // Every attempt is logged, sent or failed. The log entry is written before the response.
    const db = getServiceClient()
    const { data: logRow, error: logError } = await db
      .from('outbound_messages')
      .insert({
        to_email: to,
        subject,
        body: text,
        sent_by: admin.userId,
        status,
        provider_id: providerId,
        error: errorText,
      })
      .select('id')
      .single()
    if (logError) console.error('[send-mail] could not write outbound_messages log row')

    if (status === 'failed') {
      json(res, 502, { error: 'The email could not be sent.' })
      return
    }
    json(res, 200, { ok: true, id: (logRow as { id?: string } | null)?.id ?? providerId })
  } catch (err) {
    handleError(res, err, 'send-mail')
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
