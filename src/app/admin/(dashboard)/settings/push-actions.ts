"use server";

import { requireAdmin } from "@/lib/auth/require-admin";
import { rateLimit } from "@/lib/server/rate-limit";
import { addDevice, isValidSubscription, listDevices, pushPublicKey, removeDevice, sendPush } from "@/lib/server/push";

export type PushInfo = { publicKey: string; total: number; mine: { endpoint: string; label: string; createdAt: string }[] };
type Result = { ok: true; message?: string } | { ok: false; message: string };

export async function pushInfoAction(): Promise<PushInfo> {
  const me = await requireAdmin();
  const [publicKey, devices] = await Promise.all([pushPublicKey(), listDevices(me.id)]);
  return { publicKey, ...devices };
}

/** Saves this phone's subscription and sends a first notification to prove it works. */
export async function enablePushAction(subscription: unknown, label: string): Promise<Result> {
  const me = await requireAdmin();
  const limited = rateLimit(`push-enable:${me.id}`, 20, 10 * 60 * 1000);
  if (!limited.ok) return { ok: false, message: `Too many tries. Wait ${limited.retryInMin} minutes.` };
  if (!isValidSubscription(subscription)) return { ok: false, message: "This browser sent an invalid subscription. Try again." };
  await addDevice(subscription, me.id, String(label ?? ""));
  const r = await sendPush(
    { title: "Notifications are on", body: "You'll get a notification here for every new order.", url: "/admin/orders", tag: "push-test" },
    [subscription.endpoint]
  );
  return r.sent ? { ok: true, message: "Notifications are on. You should see a test notification now." } : { ok: false, message: "Saved, but the test notification didn't go through. Try again." };
}

export async function disablePushAction(endpoint: string): Promise<Result> {
  const me = await requireAdmin();
  if (typeof endpoint !== "string" || !endpoint) return { ok: false, message: "Nothing to turn off." };
  await removeDevice(endpoint, me.id);
  return { ok: true, message: "Notifications are off on this device." };
}

export async function testPushAction(endpoint: string): Promise<Result> {
  const me = await requireAdmin();
  const limited = rateLimit(`push-test:${me.id}`, 10, 10 * 60 * 1000);
  if (!limited.ok) return { ok: false, message: `Too many tests. Wait ${limited.retryInMin} minutes.` };
  const mine = (await listDevices(me.id)).mine.map((d) => d.endpoint);
  if (!mine.includes(endpoint)) return { ok: false, message: "This device isn't turned on. Turn notifications on first." };
  const r = await sendPush({ title: "Test notification", body: "New orders will show up like this.", url: "/admin/orders", tag: "push-test" }, [endpoint]);
  return r.sent ? { ok: true, message: "Sent. Check your notifications." } : { ok: false, message: "Couldn't reach this device. Turn notifications off and on again." };
}
