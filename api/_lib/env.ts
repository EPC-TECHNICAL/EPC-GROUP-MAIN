/**
 * Server-side environment access for the Vercel /api functions.
 * Never import this from src/ (browser code). Nothing here throws at module load:
 * a missing variable only throws when the code path that needs it runs.
 */

/** Returns the trimmed value, or undefined when unset or blank. */
export function env(name: string): string | undefined {
  const value = process.env[name]
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

export function requireEnv(name: string): string {
  const value = env(name)
  if (!value) throw new Error(`Missing required environment variable: ${name}`)
  return value
}

/** SUPABASE_URL, then NEXT_PUBLIC_SUPABASE_URL, then derived from VITE_SUPABASE_PROJECT_ID. */
export function getSupabaseUrl(): string {
  const explicit = env('SUPABASE_URL') ?? env('NEXT_PUBLIC_SUPABASE_URL')
  if (explicit) return explicit
  const projectId = env('VITE_SUPABASE_PROJECT_ID')
  // Strict pattern so a bad env value cannot point the server at an arbitrary host.
  if (projectId && /^[a-z0-9]{3,63}$/.test(projectId)) return `https://${projectId}.supabase.co`
  throw new Error('Missing SUPABASE_URL (or VITE_SUPABASE_PROJECT_ID).')
}

export function getServiceRoleKey(): string {
  return requireEnv('SUPABASE_SERVICE_ROLE_KEY')
}

/** Publishable/anon key. Not needed for the admin paths, exposed for completeness. */
export function getAnonKey(): string {
  const value =
    env('SUPABASE_ANON_KEY') ?? env('VITE_SUPABASE_KEY') ?? env('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY')
  if (!value) throw new Error('Missing SUPABASE_ANON_KEY (or VITE_SUPABASE_KEY).')
  return value
}

/** Exact-match origins allowed to call the admin endpoints cross-origin. Wildcards are ignored. */
export function getAllowedOrigins(): string[] {
  return (env('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map(origin => origin.trim())
    .filter(origin => origin !== '' && origin !== '*')
}
