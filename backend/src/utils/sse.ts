import { Response } from "express";
import { getRedisPub, getRedisSub } from "./redis";

// Local (per-process) registry of open SSE connections, keyed by user id.
const clients: Map<string, Set<Response>> = (global as any).__sse_clients || new Map<string, Set<Response>>();
(global as any).__sse_clients = clients;

// Local registry for public topic-based connections (e.g., 'wishlist_123').
const topicClients: Map<string, Set<Response>> = (global as any).__sse_topic_clients || new Map<string, Set<Response>>();
(global as any).__sse_topic_clients = topicClients;

// Redis channel used to fan a notification out to every backend instance.
const CHANNEL = "pickabuuu:sse";
let busReady = false;

/**
 * Wire up the cross-instance notification bus. With Redis configured, every
 * backend instance subscribes to one channel; a notification published on any
 * instance is delivered to the right connections on ALL instances — so SSE keeps
 * working when the backend is scaled horizontally. Without Redis, pushes are
 * delivered directly to local connections (single-instance mode).
 * Call once at startup.
 */
export function initNotificationBus(): void {
  if (busReady) return;
  busReady = true;
  const sub = getRedisSub();
  if (!sub) return;
  sub.subscribe(CHANNEL)
    .then(() => console.log("[sse] subscribed to Redis notification bus"))
    .catch((e) => console.error("[sse] subscribe failed: " + e.message));
  sub.on("message", (channel, payload) => {
    if (channel !== CHANNEL) return;
    try {
      const { userId, topic, event, data } = JSON.parse(payload);
      if (userId) {
        deliverLocal(userId, event, data);
      }
      if (topic) {
        deliverLocalTopic(topic, event, data);
      }
    } catch { /* ignore malformed bus messages */ }
  });
}

// Write an event to this process's own open connections for a user.
function deliverLocal(userId: string, event: string, data: unknown): void {
  const set = clients.get(userId);
  if (!set || set.size === 0) return;
  const frame = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of set) {
    try {
      if (!res.writableEnded && !res.destroyed) {
        res.write(frame);
      }
    } catch { /* connection already gone */ }
  }
}

// Write an event to this process's own open connections for a topic.
function deliverLocalTopic(topic: string, event: string, data: unknown): void {
  const set = topicClients.get(topic);
  if (!set || set.size === 0) return;
  const frame = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of set) {
    try {
      if (!res.writableEnded && !res.destroyed) {
        res.write(frame);
      }
    } catch { /* connection already gone */ }
  }
}

export function addClient(userId: string, res: Response): void {
  let set = clients.get(userId);
  if (!set) { set = new Set(); clients.set(userId, set); }
  set.add(res);
}

export function removeClient(userId: string, res: Response): void {
  const set = clients.get(userId);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) clients.delete(userId);
}

export function addTopicClient(topic: string, res: Response): void {
  let set = topicClients.get(topic);
  if (!set) { set = new Set(); topicClients.set(topic, set); }
  set.add(res);
}

export function removeTopicClient(topic: string, res: Response): void {
  const set = topicClients.get(topic);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) topicClients.delete(topic);
}

/**
 * Push a named SSE event to every open connection for a user across all
 * instances. Best-effort.
 */
export function pushToUser(userId: string, event: string, data: unknown): void {
  const pub = getRedisPub();
  if (pub) {
    // Publish to the bus; our own subscriber (and every other instance's)
    // receives it and delivers to its local connections.
    pub.publish(CHANNEL, JSON.stringify({ userId, event, data })).catch(() => {});
  } else {
    deliverLocal(userId, event, data);
  }
}

/**
 * Push a named SSE event to every open connection for a topic across all
 * instances. Best-effort.
 */
export function pushToTopic(topic: string, event: string, data: unknown): void {
  const pub = getRedisPub();
  if (pub) {
    pub.publish(CHANNEL, JSON.stringify({ topic, event, data })).catch(() => {});
  } else {
    deliverLocalTopic(topic, event, data);
  }
}

export function connectionCount(): number {
  let n = 0;
  for (const s of clients.values()) n += s.size;
  for (const s of topicClients.values()) n += s.size;
  return n;
}
