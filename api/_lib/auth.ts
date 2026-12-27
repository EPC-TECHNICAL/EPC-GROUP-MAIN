import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getServiceClient } from './supabaseAdmin'
import { UUID_RE, handleError, header, json } from './http'

// JWTs use base64url characters and dots. The length bounds reject oversized headers early.
const BEARER_RE = /^Bearer ([A-Za-z0-9._~+/=-]{20,4096})$/

export type AdminUser = { userId: string; email: string | null }

/**
 * Verifies the caller's Supabase JWT and confirms the user is listed in public.admin_users.
 * Returns the admin, or sends a 401 / 403 / 500 JSON response and returns null.
 */
export async function requireAdmin(req: VercelRequest, res: VercelResponse): Promise<AdminUser | null> {
  const authorization = header(req, 'authorization')
  const match = typeof authorization === 'string' ? BEARER_RE.exec(authorization) : null
  if (!match) {
    json(res, 401, { error: 'Unauthorized.' })
    return null
  }

  try {
    const db = getServiceClient()
    const { data, error } = await db.auth.getUser(match[1])
    const user = data?.user
    if (error || !user || !UUID_RE.test(user.id)) {
      json(res, 401, { error: 'Unauthorized.' })
      return null
    }

    const { data: adminRow, error: adminError } = await db
      .from('admin_users')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle()
    if (adminError) throw adminError
    if (!adminRow) {
      json(res, 403, { error: 'Forbidden.' })
      return null
    }

    return { userId: user.id, email: user.email ?? null }
  } catch (err) {
    handleError(res, err, 'auth')
    return null
  }
}
