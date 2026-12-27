import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Product, ProductStatus } from '../src/lib/types'
import { requireAdmin } from './_lib/auth'
import { getServiceClient } from './_lib/supabaseAdmin'
import {
  allowMethods,
  enumValue,
  handleCors,
  handleError,
  HttpError,
  isPlainObject,
  json,
  optString,
  optUuid,
  readJson,
  reqString,
  uuidValue,
} from './_lib/http'

const PRODUCTS_MODULE = 'products'
const STATUSES = ['draft', 'published', 'archived'] as const
const COLUMNS =
  'id, site_id, name, slug, summary, description, category, price, currency, unit, stock, status, images, attributes, sort, created_at, updated_at'
const LIST_LIMIT = 500
const SLUG_FORMAT = /^[a-z0-9-]{2,80}$/
const MAX_IMAGES = 6
const MAX_ATTRIBUTES = 12
const MAX_IMAGE_URL = 500
const MAX_PRICE = 9_999_999_999.99 // numeric(12,2)
const MAX_INT = 2_147_483_647 // Postgres integer
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

type ProductRow = {
  id: string
  site_id: string
  name: string
  slug: string
  summary: string | null
  description: string | null
  category: string | null
  price: number | string | null
  currency: string
  unit: string | null
  stock: number | null
  status: ProductStatus
  images: string[] | null
  attributes: Record<string, string> | null
  sort: number
  created_at: string
  updated_at: string
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handleCors(req, res)) return
  if (!allowMethods(req, res, ['GET', 'POST', 'PATCH', 'DELETE'])) return

  const admin = await requireAdmin(req, res)
  if (!admin) return

  try {
    const db = getServiceClient()
    if (req.method === 'GET') return await listProducts(req, res, db)
    if (req.method === 'POST') return await createProduct(req, res, db)
    if (req.method === 'PATCH') return await updateProduct(req, res, db)
    return await deleteProduct(req, res, db)
  } catch (err) {
    handleError(res, err, 'products')
  }
}

async function listProducts(req: VercelRequest, res: VercelResponse, db: SupabaseClient): Promise<void> {
  const siteId = optUuid(queryParam(req, 'site_id'), 'site_id')
  let query = db
    .from('products')
    .select(COLUMNS)
    .order('sort', { ascending: true })
    .order('created_at', { ascending: false })
    .limit(LIST_LIMIT)
  if (siteId) query = query.eq('site_id', siteId)

  const { data, error } = await query
  if (error) throw error
  json(res, 200, { products: (data as ProductRow[]).map(toProduct) })
}

async function createProduct(req: VercelRequest, res: VercelResponse, db: SupabaseClient): Promise<void> {
  const fields = parseFields(readJson(req), 'create')
  await assertProductsSite(db, fields.site_id as string)
  const { data, error } = await db.from('products').insert(fields).select(COLUMNS).single()
  if (error) throwDbError(error)
  json(res, 201, { product: toProduct(data as ProductRow) })
}

async function updateProduct(req: VercelRequest, res: VercelResponse, db: SupabaseClient): Promise<void> {
  const body = readJson(req)
  const id = uuidValue(body.id, 'id')
  const fields = parseFields(body, 'update')
  if (Object.keys(fields).length === 0) throw new HttpError(400, 'No fields to update.')
  if (fields.site_id !== undefined) await assertProductsSite(db, fields.site_id as string)

  const { data, error } = await db.from('products').update(fields).eq('id', id).select(COLUMNS).maybeSingle()
  if (error) throwDbError(error)
  if (!data) throw new HttpError(404, 'Product not found.')
  json(res, 200, { product: toProduct(data as ProductRow) })
}

async function deleteProduct(req: VercelRequest, res: VercelResponse, db: SupabaseClient): Promise<void> {
  const id = uuidValue(readJson(req).id, 'id')
  const { data, error } = await db.from('products').delete().eq('id', id).select('id').maybeSingle()
  if (error) throw error
  if (!data) throw new HttpError(404, 'Product not found.')
  json(res, 200, { ok: true })
}

/**
 * Validates input and maps it to DB columns. In create mode, name and site_id are required and
 * defaults are filled by the database. In update mode, only the keys that were sent are returned.
 */
function parseFields(body: Record<string, unknown>, mode: 'create' | 'update'): Record<string, unknown> {
  const create = mode === 'create'
  const has = (key: string) => body[key] !== undefined
  const out: Record<string, unknown> = {}

  if (create || has('site_id')) out.site_id = uuidValue(body.site_id, 'site_id')
  if (create || has('name')) out.name = reqString(body.name, 'name', { min: 2, max: 160, singleLine: true })

  if (has('slug') && body.slug !== '' && body.slug !== null) {
    out.slug = parseSlug(body.slug)
  } else if (create) {
    out.slug = slugFromName(out.name as string)
  } else if (has('slug')) {
    throw new HttpError(400, 'slug cannot be empty.')
  }

  if (has('summary')) out.summary = optString(body.summary, 'summary', { max: 200, singleLine: true })
  if (has('description')) out.description = optString(body.description, 'description', { max: 5000, multiline: true })
  if (has('category')) out.category = optString(body.category, 'category', { max: 60, singleLine: true })
  if (has('unit')) out.unit = optString(body.unit, 'unit', { max: 20, singleLine: true })
  if (has('price')) out.price = optNumeric(body.price, 'price', false, 0, MAX_PRICE)
  if (has('stock')) out.stock = optNumeric(body.stock, 'stock', true, 0, MAX_INT)
  if (has('sort')) {
    const sort = optNumeric(body.sort, 'sort', true, -MAX_INT, MAX_INT)
    if (sort === null) throw new HttpError(400, 'sort must be a whole number.')
    out.sort = sort
  }
  if (has('currency')) out.currency = parseCurrency(body.currency)
  else if (create) out.currency = 'INR'
  if (has('status')) out.status = enumValue(body.status, 'status', STATUSES)
  if (has('images')) out.images = parseImages(body.images)
  if (has('attributes')) out.attributes = parseAttributes(body.attributes)

  return out
}

function parseSlug(value: unknown): string {
  const text = reqString(value, 'slug', { min: 2, max: 80, singleLine: true }).toLowerCase()
  if (!SLUG_FORMAT.test(text)) {
    throw new HttpError(400, 'slug may only contain lowercase letters, numbers and hyphens (2 to 80 characters).')
  }
  return text
}

/** Builds a URL slug from the product name. Fails if nothing usable is left, so the admin must send a slug. */
function slugFromName(name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '')
  if (!SLUG_FORMAT.test(slug)) {
    throw new HttpError(400, 'Could not make a web address from the name. Please enter a slug.')
  }
  return slug
}

function parseCurrency(value: unknown): string {
  const text = reqString(value, 'currency', { min: 3, max: 3, singleLine: true }).toUpperCase()
  if (!/^[A-Z]{3}$/.test(text)) throw new HttpError(400, 'currency must be a 3-letter code such as INR.')
  return text
}

/**
 * Optional number. Accepts a JS number or a plain numeric string (Postgres returns numeric as text).
 * Blank, null or undefined returns null. Decimals are rounded to 2 places when integer is false.
 */
function optNumeric(value: unknown, field: string, integer: boolean, min: number, max: number): number | null {
  if (value === undefined || value === null || value === '') return null
  const text = typeof value === 'string' ? value.trim() : null
  const num =
    typeof value === 'number' ? value : text !== null && /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : Number.NaN
  if (!Number.isFinite(num) || num < min || num > max || (integer && !Number.isInteger(num))) {
    throw new HttpError(400, `${field} must be a ${integer ? 'whole number' : 'number'} between ${min} and ${max}.`)
  }
  return integer ? num : Math.round(num * 100) / 100
}

/** Each entry: https:// URL or a relative /images/ path. No javascript:, data:, or protocol-relative URLs. */
function parseImages(value: unknown): string[] {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) throw new HttpError(400, 'images must be a list of image URLs.')
  if (value.length > MAX_IMAGES) throw new HttpError(400, `images can contain at most ${MAX_IMAGES} items.`)
  return value.map((item, index) => parseImageUrl(item, `images[${index}]`))
}

function parseImageUrl(value: unknown, field: string): string {
  const text = reqString(value, field, { max: MAX_IMAGE_URL, singleLine: true })
  if (/\s/.test(text)) throw new HttpError(400, `${field} must not contain spaces.`)

  if (text.startsWith('/images/')) {
    if (text.startsWith('//') || text.includes('\\') || text.includes('..')) {
      throw new HttpError(400, `${field} is not a valid image path.`)
    }
    return text
  }

  let url: URL
  try {
    url = new URL(text)
  } catch {
    throw new HttpError(400, `${field} must be an https:// URL or a /images/ path.`)
  }
  if (url.protocol !== 'https:') throw new HttpError(400, `${field} must be an https:// URL or a /images/ path.`)
  return text
}

/** Plain object of up to 12 text attributes. Keys 1-40 characters, values 1-200 characters. */
function parseAttributes(value: unknown): Record<string, string> {
  if (value === undefined || value === null) return {}
  if (!isPlainObject(value)) throw new HttpError(400, 'attributes must be an object of text values.')
  const entries = Object.entries(value)
  if (entries.length > MAX_ATTRIBUTES) throw new HttpError(400, `attributes can contain at most ${MAX_ATTRIBUTES} entries.`)

  const out: Record<string, string> = {}
  for (const [rawKey, rawValue] of entries) {
    const key = reqString(rawKey, 'attribute name', { max: 40, singleLine: true })
    if (FORBIDDEN_KEYS.has(key)) throw new HttpError(400, 'attribute name is not allowed.')
    if (typeof rawValue !== 'string') throw new HttpError(400, 'attribute values must be text.')
    out[key] = reqString(rawValue, 'attribute value', { max: 200, singleLine: true })
  }
  return out
}

/** The site must exist and have the 'products' module enabled. */
async function assertProductsSite(db: SupabaseClient, siteId: string): Promise<void> {
  const { data, error } = await db.from('sites').select('id, modules').eq('id', siteId).maybeSingle()
  if (error) throw error
  if (!data) throw new HttpError(400, 'The selected website does not exist.')
  const modules: unknown = data.modules
  if (!Array.isArray(modules) || !modules.includes(PRODUCTS_MODULE)) {
    throw new HttpError(409, 'Products are not enabled for this website. Enable the products module first.')
  }
}

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    site_id: row.site_id,
    name: row.name,
    slug: row.slug,
    summary: row.summary ?? null,
    description: row.description ?? null,
    category: row.category ?? null,
    price: row.price === null ? null : Number(row.price),
    currency: row.currency,
    unit: row.unit ?? null,
    stock: row.stock ?? null,
    status: row.status,
    images: row.images ?? [],
    attributes: row.attributes ?? {},
    sort: row.sort,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

function queryParam(req: VercelRequest, name: string): string | undefined {
  const value = req.query?.[name]
  return Array.isArray(value) ? value[0] : value
}

function throwDbError(error: { code?: string }): never {
  if (error.code === '23505') throw new HttpError(409, 'That slug is already used on this website.')
  if (error.code === '23503') throw new HttpError(400, 'The selected website does not exist.')
  if (error.code === '23514') throw new HttpError(400, 'One of the product fields is out of range.')
  throw error
}
