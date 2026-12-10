import "server-only";

// Fixed-window limiter kept in memory. Enough for the single web container in
// the Docker setup; use a shared store if the app ever runs on several nodes.
const buckets = new Map<string, { count: number; reset: number }>();
let lastSweep = Date.now();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (now - lastSweep > 60_000) {
    for (const [name, bucket] of buckets)
      if (bucket.reset <= now) buckets.delete(name);
    lastSweep = now;
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.reset <= now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  bucket.count += 1;
  return {
    ok: bucket.count <= limit,
    retryAfter: Math.ceil((bucket.reset - now) / 1000),
  };
}
