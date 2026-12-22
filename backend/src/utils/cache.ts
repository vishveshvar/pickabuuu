import { getRedisPub } from "./redis";

/**
 * Tiny Redis cache helper. No-ops gracefully when Redis isn't configured
 * (returns null on read, skips writes) so local dev needs no Redis.
 */
export async function cacheGet<T>(key: string): Promise<T | null> {
  const r = getRedisPub();
  if (!r) return null;
  try {
    const raw = await r.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch { return null; }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  const r = getRedisPub();
  if (!r) return;
  try {
    await r.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch { /* cache write best-effort */ }
}

/** Delete keys by exact name (use for targeted invalidation). */
export async function cacheDel(...keys: string[]): Promise<void> {
  const r = getRedisPub();
  if (!r || keys.length === 0) return;
  try { await r.del(...keys); } catch { /* ignore */ }
}

/**
 * Read a monotonic version counter (for namespaced cache invalidation). Returns
 * a number; 0 when Redis is absent or unset. Bump with cacheBump() on writes and
 * fold the value into your cache key so stale entries are abandoned instantly.
 */
export async function cacheVersion(key: string): Promise<number> {
  const r = getRedisPub();
  if (!r) return 0;
  try { const v = await r.get(key); return v ? Number(v) : 0; } catch { return 0; }
}

export async function cacheBump(key: string): Promise<void> {
  const r = getRedisPub();
  if (!r) return;
  try { await r.incr(key); } catch { /* ignore */ }
}
