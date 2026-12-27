import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { SupabaseClient } from '@supabase/supabase-js'
import { getServiceClient } from './_lib/supabaseAdmin'
import { sha256Hex, timingSafeEqualHex } from './_lib/crypto'
import {
  allowMethods,
  clientIp,
  handleCors,
  handleError,
  header,
  HttpError,
  json,
  optString,
  sendRateLimited,
  setSecurityHeaders,
} from './_lib/http'
import { rateLimit } from './_lib/ratelimit'

const PRODUCTS_MODULE = 'products'
// Same key format as ingest.ts (generateApiKey()).
const KEY_RE = /^epc_live_[A-Za-z0-9_-]{43}$/
const PRODUCT_SLUG_RE = /^[a-z0-9-]{2,80}$/
const DEFAULT_LIMIT = 50
const MAX_LIMIT = 100
const MINUTE_MS = 60_000
// stock is selected only to compute in_stock. It is never returned.
const COLUMNS = 'id, name, slug, summary, description, category, price, currency, unit, stock, images, attributes'

type CatalogRow = {
  id: string
  name: string
  slug: string
  summary: string | null
  description: string | null
  category: string | null
  price: number | string | null
  currency: string
  unit: string | null
  stock: number | null
  images: string[] | null
  attributes: Record<string, string> | null
}

type Filters = { category: string | null; slug: string | null; limit: number }

/**
 * Public read of a website's published products. Authenticated by x-api-key only (no cookies), so CORS is open,
 * matching ingest.ts. Responses are cacheable only privately, because the key is a secret.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handleCors(req, res, 'public')) return
  if (!allowMethods(req, res, ['GET'])) return

  try {
    const ipLimit = rateLimit(`catalog-ip:${clientIp(req)}`, 300, MINUTE_MS)
    if (!ipLimit.ok) return sendRateLimited(res, ipLimit.retryAfter)

    const rawKey = header(req, 'x-api-key')
    if (typeof rawKey !== 'string' || !KEY_RE.test(rawKey)) {
      return json(res, 401, { error: 'Invalid API key.' })
    }

    // Keyed by the hash, so the limiter never holds the plaintext key.
    const keyHash = sha256Hex(rawKey)
    const keyLimit = rateLimit(`catalog-key:${keyHash}`, 120, MINUTE_MS)
    if (!keyLimit.ok) return sendRateLimited(res, keyLimit.retryAfter)

    const db = getServiceClient()
    const { data: site, error: siteError } = await db
      .from('sites')
      .select('id, api_key_hash, active, modules')
      .eq('api_key_hash', keyHash)
      .maybeSingle()
    if (siteError) throw siteError

    // Same generic 401 for unknown, mismatched, and inactive keys, so callers learn nothing.
    if (!site || !site.active || !timingSafeEqualHex(site.api_key_hash, keyHash)) {
      return json(res, 401, { error: 'Invalid API key.' })
    }
    const modules: unknown = site.modules
    if (!Array.isArray(modules) || !modules.includes(PRODUCTS_MODULE)) {
      return json(res, 404, { error: 'Products are not enabled for this website.' })
    }

    const filters = parseFilters(req)
    const rows = await fetchPublished(db, site.id as string, filters)

    // Best-effort, same as ingest.ts.
    const { error: seenError } = await db
      .from('sites')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', site.id)
    if (seenError) console.error('[catalog] could not update sites.last_seen_at')

    if (filters.slug !== null) {
      const product = rows[0]
      if (!product) return json(res, 404, { error: 'Product not found.' })
      return sendCacheable(res, { product: toPublic(product) })
    }
    return sendCacheable(res, { products: rows.map(toPublic) })
  } catch (err) {
    handleError(res, err, 'catalog')
  }
}

function parseFilters(req: VercelRequest): Filters {
  const category = optString(queryParam(req, 'category'), 'category', { max: 60, singleLine: true })

  const rawSlug = optString(queryParam(req, 'slug'), 'slug', { max: 80, singleLine: true })
  let slug: string | null = null
  if (rawSlug !== null) {
    slug = rawSlug.toLowerCase()
    if (!PRODUCT_SLUG_RE.test(slug)) throw new HttpError(400, 'slug is not valid.')
  }

  let limit = DEFAULT_LIMIT
  const rawLimit = queryParam(req, 'limit')
  if (rawLimit !== undefined && rawLimit !== '') {
    if (!/^\d{1,3}$/.test(rawLimit)) throw new HttpError(400, `limit must be a whole number from 1 to ${MAX_LIMIT}.`)
    limit = Number(rawLimit)
    if (limit < 1 || limit > MAX_LIMIT) throw new HttpError(400, `limit must be a whole number from 1 to ${MAX_LIMIT}.`)
  }

  return { category, slug, limit }
}

async function fetchPublished(db: SupabaseClient, siteId: string, filters: Filters): Promise<CatalogRow[]> {
  let query = db
    .from('products')
    .select(COLUMNS)
    .eq('site_id', siteId)
    .eq('status', 'published')
    .order('sort', { ascending: true })
    .order('created_at', { ascending: false })

  if (filters.category !== null) query = query.eq('category', filters.category)
  if (filters.slug !== null) query = query.eq('slug', filters.slug).limit(1)
  else query = query.limit(filters.limit)

  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as CatalogRow[]
}

/** Only public fields. stock counts never leave the server; in_stock is derived from them. */
function toPublic(row: CatalogRow) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    summary: row.summary ?? null,
    description: row.description ?? null,
    category: row.category ?? null,
    price: row.price === null ? null : Number(row.price),
    currency: row.currency,
    unit: row.unit ?? null,
    in_stock: row.stock === null || Number(row.stock) > 0,
    images: row.images ?? [],
    attributes: row.attributes ?? {},
  }
}

/**
 * 200 response with a private cache. setSecurityHeaders() sets no-store, so the Cache-Control header is
 * overwritten afterwards. Shared caches must not store it, because the response depends on the secret key.
 */
function sendCacheable(res: VercelResponse, body: unknown): void {
  setSecurityHeaders(res)
  res.setHeader('Cache-Control', 'private, max-age=30')
  res.setHeader('Vary', 'x-api-key')
  res.status(200).json(body)
}

function queryParam(req: VercelRequest, name: string): string | undefined {
  const value = req.query?.[name]
  return Array.isArray(value) ? value[0] : value
}
