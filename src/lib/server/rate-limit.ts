import "server-only";
import { headers } from "next/headers";

/** The visitor's IP as the host reports it (Vercel sets x-forwarded-for). */
export async function clientIp() {
  return ((await headers()).get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
}

/**
 * Small in-memory fixed-window rate limiter for sensitive actions
 * (password changes, logins). Per server instance — enough to stop
 * brute-forcing from one session; put a shared store (e.g. Redis) in front
 * if the site ever runs on many instances.
 */
const g = globalThis as unknown as { __tuanaRateLimits?: Map<string, { count: number; resetAt: number }> };
const buckets = (g.__tuanaRateLimits ??= new Map());

export function rateLimit(key: string, limit: number, windowMs: number): { ok: true } | { ok: false; retryInMin: number } {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (b.count >= limit) return { ok: false, retryInMin: Math.ceil((b.resetAt - now) / 60000) };
  b.count++;
  return { ok: true };
}

export function resetRateLimit(key: string) {
  buckets.delete(key);
}
