/**
 * Simple in-memory sliding-window rate limiter.
 *
 * IMPORTANT: this is per-instance, best-effort only. Vercel runs many serverless
 * instances, and each keeps its own counters, so the effective limit is higher than
 * the nominal one and resets when an instance is recycled. It stops casual abuse and
 * scripted bursts. For a hard guarantee, move counters to a shared store (for example
 * Upstash Redis or a Postgres table with an atomic increment).
 */

type Bucket = number[]

const buckets = new Map<string, Bucket>()
const MAX_KEYS = 5_000

export type RateLimitResult = { ok: boolean; retryAfter: number }

/** Records one hit for `key` and reports whether it is within `limit` hits per `windowMs`. */
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now()
  const windowStart = now - windowMs
  const hits = (buckets.get(key) ?? []).filter(ts => ts > windowStart)

  if (hits.length >= limit) {
    touch(key, hits)
    const retryAfter = Math.max(1, Math.ceil((hits[0] + windowMs - now) / 1000))
    return { ok: false, retryAfter }
  }

  hits.push(now)
  touch(key, hits)
  return { ok: true, retryAfter: 0 }
}

/** Stores the bucket as most-recent and evicts the least-recently-used key when full: O(1), memory stays bounded. */
function touch(key: string, hits: Bucket): void {
  buckets.delete(key)
  buckets.set(key, hits)
  if (buckets.size > MAX_KEYS) {
    const oldest = buckets.keys().next().value
    if (oldest !== undefined) buckets.delete(oldest)
  }
}
