import "server-only";
import { generateVAPIDKeys, sendNotification } from "web-push";
import { db } from "@/lib/db";
import type { PushState, PushSubscriptionRecord } from "@/lib/db/types";

/**
 * Order notifications to the admins' phones (Web Push). The server's keys are
 * made on first use and kept with the store's private settings, so there is
 * nothing to configure. Each admin turns notifications on per device.
 */

const CONTACT = "mailto:notifications@tuana.store";
const MAX_DEVICES = 20;

async function state(): Promise<PushState> {
  const s = await db().push.get();
  return { ...s, subscriptions: s.subscriptions ?? [] };
}

async function keys(): Promise<{ publicKey: string; privateKey: string }> {
  const s = await state();
  if (s.vapid?.publicKey && s.vapid.privateKey) return s.vapid;
  const vapid = generateVAPIDKeys();
  await db().push.save({ ...s, vapid });
  return vapid;
}

/** Public key the browser needs to subscribe (safe to send to the dashboard). */
export async function pushPublicKey(): Promise<string> {
  return (await keys()).publicKey;
}

export async function listDevices(adminId: string) {
  const s = await state();
  return {
    total: s.subscriptions.length,
    mine: s.subscriptions.filter((d) => d.adminId === adminId).map((d) => ({ endpoint: d.endpoint, label: d.label, createdAt: d.createdAt })),
  };
}

export function isValidSubscription(v: unknown): v is { endpoint: string; keys: { p256dh: string; auth: string } } {
  const s = v as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null;
  if (!s || typeof s.endpoint !== "string" || typeof s.keys?.p256dh !== "string" || typeof s.keys?.auth !== "string") return false;
  try {
    const url = new URL(s.endpoint);
    return url.protocol === "https:" && s.endpoint.length < 1000 && s.keys.p256dh.length < 200 && s.keys.auth.length < 100;
  } catch {
    return false;
  }
}

export async function addDevice(sub: { endpoint: string; keys: { p256dh: string; auth: string } }, adminId: string, label: string) {
  const s = await state();
  const record: PushSubscriptionRecord = {
    endpoint: sub.endpoint,
    keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
    adminId,
    label: label.slice(0, 60) || "Phone",
    createdAt: new Date().toISOString(),
  };
  const others = s.subscriptions.filter((d) => d.endpoint !== sub.endpoint);
  await db().push.save({ ...s, subscriptions: [record, ...others].slice(0, MAX_DEVICES) });
}

export async function removeDevice(endpoint: string, adminId: string) {
  const s = await state();
  await db().push.save({ ...s, subscriptions: s.subscriptions.filter((d) => !(d.endpoint === endpoint && d.adminId === adminId)) });
}

export interface PushMessage {
  title: string;
  body: string;
  /** Dashboard page to open when tapped. */
  url: string;
  /** Same tag replaces an earlier notification instead of stacking. */
  tag?: string;
}

/** Sends to every device (or only `endpoints`); drops devices the browser says are gone. */
export async function sendPush(message: PushMessage, endpoints?: string[]): Promise<{ sent: number; failed: number }> {
  const s = await state();
  const targets = s.subscriptions.filter((d) => !endpoints || endpoints.includes(d.endpoint));
  if (!targets.length) return { sent: 0, failed: 0 };
  const vapid = await keys();
  const payload = JSON.stringify(message);
  const gone: string[] = [];
  let sent = 0;
  await Promise.all(
    targets.map(async (d) => {
      try {
        await sendNotification({ endpoint: d.endpoint, keys: d.keys }, payload, {
          vapidDetails: { subject: CONTACT, publicKey: vapid.publicKey, privateKey: vapid.privateKey },
          TTL: 24 * 60 * 60,
          urgency: "high",
          timeout: 10_000,
        });
        sent++;
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) gone.push(d.endpoint);
        else console.error("[push] send failed", code ?? (err as Error).message);
      }
    })
  );
  if (gone.length) {
    const fresh = await state();
    await db().push.save({ ...fresh, subscriptions: fresh.subscriptions.filter((d) => !gone.includes(d.endpoint)) });
  }
  return { sent, failed: targets.length - sent };
}
