import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Site } from '../src/lib/types'
import { requireAdmin } from './_lib/auth'
import { generateApiKey, sha256Hex } from './_lib/crypto'
import { getServiceClient } from './_lib/supabaseAdmin'
import {
  allowMethods,
  handleCors,
  handleError,
  HttpError,
  json,
  optDomain,
  readJson,
  reqString,
  SLUG_RE,
  uuidValue,
  isPlainObject,
} from './_lib/http'

// Explicit column list. api_key_hash is never selected, so it can never be returned.
const SITE_COLUMNS = 'id, name, slug, domain, key_prefix, active, modules, last_seen_at, created_at'
const MODULE_IDS = ['products'] as const
const MAX_MODULE_ITEMS = 5
const KEY_PREFIX_LENGTH = 14

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (handleCors(req, res)) return
  if (!allowMethods(req, res, ['POST', 'PATCH', 'DELETE'])) return

  const admin = await requireAdmin(req, res)
  if (!admin) return

  try {
    const db = getServiceClient()
    if (req.method === 'POST') return await createSite(req, res, db)
    if (req.method === 'PATCH') return await updateSite(req, res, db)
    return await deleteSite(req, res, db)
  } catch (err) {
    handleError(res, err, 'sites')
  }
}

async function createSite(req: VercelRequest, res: VercelResponse, db: SupabaseClient): Promise<void> {
  const body = readJson(req)
  const name = reqString(body.name, 'name', { min: 2, max: 80, singleLine: true })
  const slug = reqString(body.slug, 'slug', { min: 2, max: 40, singleLine: true })
  if (!SLUG_RE.test(slug)) throw new HttpError(400, 'slug may only contain lowercase letters, numbers and hyphens.')
  const domain = optDomain(body.domain)

  const apiKey = generateApiKey()
  const { data, error } = await db
    .from('sites')
    .insert({
      name,
      slug,
      domain,
      api_key_hash: sha256Hex(apiKey),
      key_prefix: apiKey.slice(0, KEY_PREFIX_LENGTH),
    })
    .select(SITE_COLUMNS)
    .single()
  if (error) {
    if (error.code === '23505') throw new HttpError(409, 'That slug is already in use.')
    throw error
  }
  // The plaintext key is returned exactly once. Only its hash is stored.
  json(res, 201, { site: data as Site, apiKey })
}

async function updateSite(req: VercelRequest, res: VercelResponse, db: SupabaseClient): Promise<void> {
  const body = readJson(req)
  const id = uuidValue(body.id, 'id')

  if (body.rotate !== undefined) {
    if (body.rotate !== true) throw new HttpError(400, 'rotate must be true.')
    const apiKey = generateApiKey()
    const { data, error } = await db
      .from('sites')
      .update({ api_key_hash: sha256Hex(apiKey), key_prefix: apiKey.slice(0, KEY_PREFIX_LENGTH) })
      .eq('id', id)
      .select('id')
      .maybeSingle()
    if (error) throw error
    if (!data) throw new HttpError(404, 'Site not found.')
    json(res, 200, { apiKey })
    return
  }

  if (typeof body.active === 'boolean') {
    const { data, error } = await db.from('sites').update({ active: body.active }).eq('id', id).select('id').maybeSingle()
    if (error) throw error
    if (!data) throw new HttpError(404, 'Site not found.')
    json(res, 200, { ok: true })
    return
  }

  if (Array.isArray(body.modules)) {
    if (body.modules.length > MAX_MODULE_ITEMS) throw new HttpError(400, `modules can contain at most ${MAX_MODULE_ITEMS} items.`)
    const modules: string[] = []
    for (const item of body.modules) {
      if (typeof item !== 'string' || !(MODULE_IDS as readonly string[]).includes(item)) {
        throw new HttpError(400, `modules may only contain: ${MODULE_IDS.join(', ')}.`)
      }
      if (!modules.includes(item)) modules.push(item)
    }
    const { data, error } = await db.from('sites').update({ modules }).eq('id', id).select('id').maybeSingle()
    if (error) throw error
    if (!data) throw new HttpError(404, 'Site not found.')
    json(res, 200, { ok: true })
    return
  }

  throw new HttpError(400, 'Nothing to update. Send rotate: true, active: boolean or modules: string[].')
}

async function deleteSite(req: VercelRequest, res: VercelResponse, db: SupabaseClient): Promise<void> {
  const body = readJson(req)
  if (!isPlainObject(body)) throw new HttpError(400, 'Request body must be a JSON object.')
  const id = uuidValue(body.id, 'id')
  // Events cascade-delete with the site (FK on delete cascade).
  const { data, error } = await db.from('sites').delete().eq('id', id).select('id').maybeSingle()
  if (error) throw error
  if (!data) throw new HttpError(404, 'Site not found.')
  json(res, 200, { ok: true })
}
