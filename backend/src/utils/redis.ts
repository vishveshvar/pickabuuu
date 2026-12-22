import Redis from "ioredis";

// Two connections: one for publishing/commands, one dedicated to subscribing
// (a Redis connection in subscriber mode can't issue normal commands).
let pub: Redis | null = null;
let sub: Redis | null = null;
let initialized = false;

function redisUrl(): string | null {
  if (process.env.REDIS_URL) return process.env.REDIS_URL;
  if (process.env.REDIS_HOST) {
    return `redis://${process.env.REDIS_HOST}:${process.env.REDIS_PORT || 6379}`;
  }
  return null; // not configured — callers fall back to in-memory / no-cache
}

function init(): void {
  if (initialized) return;
  initialized = true;

  const url = redisUrl();
  if (!url) {
    console.log("[redis] not configured — running single-instance (in-memory SSE, no cache)");
    return;
  }

  const opts = { maxRetriesPerRequest: null as null, enableReadyCheck: true };
  pub = new Redis(url, opts);
  sub = new Redis(url, opts);
  pub.on("error", (e) => console.error("[redis pub] " + e.message));
  sub.on("error", (e) => console.error("[redis sub] " + e.message));
  pub.on("ready", () => console.log("[redis] connected"));
}

export function getRedisPub(): Redis | null { init(); return pub; }
export function getRedisSub(): Redis | null { init(); return sub; }
export function redisEnabled(): boolean { init(); return pub !== null; }
