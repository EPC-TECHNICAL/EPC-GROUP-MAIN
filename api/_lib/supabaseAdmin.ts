import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { getServiceRoleKey, getSupabaseUrl } from './env'

let cached: SupabaseClient | null = null

/**
 * Service-role client. It bypasses RLS, so use it only inside api/ functions
 * and only after the caller has been authorized. Never send it to the browser.
 */
export function getServiceClient(): SupabaseClient {
  if (!cached) {
    cached = createClient(getSupabaseUrl(), getServiceRoleKey(), {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    })
  }
  return cached
}
