"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, BellOff, Share, SquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/lib/store/toast-store";
import { disablePushAction, enablePushAction, pushInfoAction, testPushAction, type PushInfo } from "@/app/admin/(dashboard)/settings/push-actions";

type Status = "loading" | "ios-install" | "unsupported" | "denied" | "off" | "on";

const SW_URL = "/admin-sw.js";

function base64UrlToBytes(value: string) {
  const padded = (value + "=".repeat((4 - (value.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

function deviceLabel() {
  const ua = navigator.userAgent;
  if (/iPhone/i.test(ua)) return "iPhone";
  if (/iPad/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "iPad";
  if (/Android/i.test(ua)) return "Android phone";
  if (/Mac/i.test(ua)) return "Mac";
  if (/Windows/i.test(ua)) return "Windows computer";
  return "This device";
}

const isIos = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** Settings card: turn on a notification on this phone for every new order. */
export function OrderNotificationsCard() {
  const [status, setStatus] = useState<Status>("loading");
  const [info, setInfo] = useState<PushInfo | null>(null);
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  async function detect(): Promise<{ status: Status; info?: PushInfo; endpoint?: string | null }> {
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    // iPhone only offers notifications to a site added to the home screen.
    if (!supported) return { status: isIos() && !isStandalone() ? "ios-install" : "unsupported" };
    const [data, reg] = await Promise.all([pushInfoAction(), navigator.serviceWorker.register(SW_URL, { scope: "/admin/" })]);
    const sub = await reg.pushManager.getSubscription();
    const status: Status =
      Notification.permission === "denied" ? "denied" : sub && data.mine.some((d) => d.endpoint === sub.endpoint) ? "on" : "off";
    return { status, info: data, endpoint: sub?.endpoint ?? null };
  }

  function apply(r: Awaited<ReturnType<typeof detect>>) {
    setStatus(r.status);
    if (r.info) setInfo(r.info);
    if (r.endpoint !== undefined) setEndpoint(r.endpoint);
  }

  const refresh = () => detect().then(apply);

  useEffect(() => {
    detect()
      .then((r) => {
        setStatus(r.status);
        if (r.info) setInfo(r.info);
        if (r.endpoint !== undefined) setEndpoint(r.endpoint);
      })
      .catch(() => setStatus("unsupported"));
  }, []);

  async function run(task: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await task();
    } catch {
      toast({ title: "Something went wrong", description: "Check your connection and try again.", variant: "danger" });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const enable = () =>
    run(async () => {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "off");
        toast({ title: "Notifications weren't allowed", description: "Tap Allow when your phone asks.", variant: "danger" });
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const key = info?.publicKey ?? (await pushInfoAction()).publicKey;
      let sub = await reg.pushManager.getSubscription();
      // A subscription made with another key can't be reused.
      if (sub && sub.options.applicationServerKey) {
        const current = new Uint8Array(sub.options.applicationServerKey);
        const wanted = base64UrlToBytes(key);
        if (current.length !== wanted.length || current.some((b, i) => b !== wanted[i])) {
          await sub.unsubscribe();
          sub = null;
        }
      }
      sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(key) });
      const r = await enablePushAction(sub.toJSON(), deviceLabel());
      toast({ title: r.ok ? "Notifications are on" : "Couldn't turn on notifications", description: r.message, variant: r.ok ? "success" : "danger" });
      await refresh();
    });

  const disable = () =>
    run(async () => {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await disablePushAction(sub.endpoint);
        await sub.unsubscribe();
      }
      toast({ title: "Notifications are off on this device" });
      await refresh();
    });

  const test = () =>
    run(async () => {
      if (!endpoint) return;
      const r = await testPushAction(endpoint);
      toast({ title: r.ok ? "Test sent" : "Test failed", description: r.message, variant: r.ok ? "success" : "danger" });
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-4 w-4" /> New order notifications
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 text-[13.5px] text-ink-2">
        <p>Get a notification on your phone the moment a customer places an order, with the total and deposit. Tap it to open the order.</p>

        {status === "loading" && <p className="text-ink-3">Checking this device…</p>}

        {status === "ios-install" && (
          <div className="rounded-sm bg-surface p-4">
            <p className="font-medium text-ink">On iPhone, add the dashboard to your home screen first:</p>
            <ol className="mt-2 flex list-decimal flex-col gap-1.5 ps-5">
              <li>
                Open this page in <b>Safari</b> and tap <Share className="inline h-4 w-4 align-[-3px]" aria-label="Share" /> Share.
              </li>
              <li>
                Choose <SquarePlus className="inline h-4 w-4 align-[-3px]" aria-hidden /> <b>Add to Home Screen</b>, then <b>Add</b>.
              </li>
              <li>
                Open <b>Tuana Admin</b> from your home screen, go to <b>Settings → Notifications</b> and tap <b>Turn on</b>.
              </li>
            </ol>
          </div>
        )}

        {status === "unsupported" && (
          <p className="rounded-sm bg-surface p-4">
            This browser can&apos;t receive notifications. On Android use Chrome; on iPhone add the dashboard to your home screen from Safari
            (needs iOS 16.4 or newer).
          </p>
        )}

        {status === "denied" && (
          <p className="rounded-sm bg-surface p-4">
            Notifications are blocked for this site. Allow them in your phone&apos;s settings (Settings → Notifications → Tuana Admin, or the
            site settings in Chrome), then come back here.
          </p>
        )}

        {status === "off" && (
          <Button onClick={enable} disabled={busy} className="w-full sm:w-fit">
            <Bell className="h-4 w-4" /> {busy ? "Turning on…" : "Turn on notifications on this device"}
          </Button>
        )}

        {status === "on" && (
          <div className="flex flex-col gap-3">
            <p className="font-medium text-success">On for this device. You&apos;ll be notified of every new order.</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={test} disabled={busy}>
                Send a test
              </Button>
              <Button variant="ghost" onClick={disable} disabled={busy}>
                <BellOff className="h-4 w-4" /> Turn off on this device
              </Button>
            </div>
          </div>
        )}

        {info && info.total > 0 && (
          <p className="text-[12.5px] text-ink-3">
            {info.total === 1 ? "1 device gets" : `${info.total} devices get`} order notifications
            {info.mine.length ? ` (yours: ${info.mine.map((d) => d.label).join(", ")})` : ""}.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
