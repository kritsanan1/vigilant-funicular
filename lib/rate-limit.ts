/**
 * Fixed-window in-memory rate limiter, mirroring the Redis-based limiter
 * described in docs/specs/tech-stack.md. Single-instance only: in the
 * production deployment this is replaced by a shared Redis counter.
 */

export type RateLimitKind = "read" | "write";

export const RATE_LIMITS = {
  read: { limit: 300, windowMs: 60_000 },
  write: { limit: 60, windowMs: 60_000 },
} as const;

interface Bucket {
  count: number;
  resetAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __clinicflowRateBuckets?: Map<string, Bucket>;
};

const buckets: Map<string, Bucket> =
  globalStore.__clinicflowRateBuckets ?? new Map<string, Bucket>();
globalStore.__clinicflowRateBuckets = buckets;

export type RateLimitResult =
  | { ok: true }
  | { ok: false; retryAfterSeconds: number };

export function checkRateLimit(
  key: string,
  kind: RateLimitKind,
): RateLimitResult {
  const { limit, windowMs } = RATE_LIMITS[kind];
  const now = Date.now();

  // Opportunistic pruning so the map cannot grow without bound.
  if (buckets.size > 5_000) {
    for (const [k, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(k);
    }
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (bucket.count >= limit) {
    return {
      ok: false,
      retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000),
    };
  }
  bucket.count += 1;
  return { ok: true };
}
