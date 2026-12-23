import { Redis } from "@upstash/redis";

// One install = one unique visitor fetching a registry item on a given day. `shadcn add button`
// also fetches button's dependencies, so counting raw requests would inflate the number.
const TOTAL_KEY = "installs:total";
const ITEM_KEY = "installs:items";
const dayKey = (day: string) => `installs:seen:${day}`;

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

// Without credentials the counter is off and installs are served untouched.
const redis = url && token ? new Redis({ url, token }) : null;

async function hash(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest).slice(0, 8), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

export async function recordInstall(visitor: string, item: string) {
  if (!redis) return;
  const day = new Date().toISOString().slice(0, 10);
  const key = dayKey(day);
  const added = await redis.sadd(key, await hash(visitor));
  if (added === 1) {
    await Promise.all([redis.incr(TOTAL_KEY), redis.expire(key, 60 * 60 * 48)]);
  }
  // Per-item counts stay raw requests: useful for ranking components, not for the headline.
  await redis.hincrby(ITEM_KEY, item, 1);
}

export async function getInstalls() {
  if (!redis) return { total: 0, items: {} as Record<string, number> };
  const [total, items] = await Promise.all([
    redis.get<number>(TOTAL_KEY),
    redis.hgetall<Record<string, number>>(ITEM_KEY),
  ]);
  return { total: total ?? 0, items: items ?? {} };
}
