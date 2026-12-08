"use client";

/**
 * Meta Pixel + TikTok Pixel, driven by the IDs saved in the dashboard.
 *
 * `initPixels` sets up each platform's standard command queue (so events
 * fired before the library arrives are kept) and loads the libraries when the
 * browser is idle — after the page is interactive. Every `track*` helper is a
 * no-op when that platform has no IDs.
 */

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue: unknown[]; push: unknown; loaded: boolean; version: string };
type Ttq = unknown[] & {
  methods: string[];
  setAndDefer: (t: Record<string, unknown>, e: string) => void;
  load: (id: string) => void;
  page: () => void;
  track: (event: string, params?: Record<string, unknown>, options?: Record<string, unknown>) => void;
  _i?: Record<string, unknown[] & { _u?: string }>;
  _t?: Record<string, number>;
  _o?: Record<string, unknown>;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
    ttq?: Ttq;
    TiktokAnalyticsObject?: string;
  }
}

const CURRENCY = "EGP";
let started = false;

function whenIdle(fn: () => void) {
  if ("requestIdleCallback" in window) window.requestIdleCallback(fn, { timeout: 3000 });
  else setTimeout(fn, 1500);
}

function addScript(src: string) {
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function setupMeta(ids: string[]) {
  if (window.fbq) return;
  // Meta's standard queue stub (same as the official snippet).
  const n = function (...args: unknown[]) {
    if (n.callMethod) n.callMethod(...args);
    else n.queue.push(args);
  } as Fbq;
  n.push = n;
  n.loaded = true;
  n.version = "2.0";
  n.queue = [];
  window.fbq = n;
  window._fbq ??= n;
  for (const id of ids) n("init", id);
  whenIdle(() => addScript("https://connect.facebook.net/en_US/fbevents.js"));
}

function setupTikTok(ids: string[]) {
  if (window.ttq) return;
  // TikTok's standard queue stub (same as the official snippet).
  window.TiktokAnalyticsObject = "ttq";
  const ttq = [] as unknown as Ttq;
  ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie", "holdConsent", "revokeConsent", "grantConsent"];
  ttq.setAndDefer = (t, e) => {
    t[e] = (...args: unknown[]) => (t as unknown as unknown[]).push([e, ...args]);
  };
  for (const m of ttq.methods) ttq.setAndDefer(ttq as unknown as Record<string, unknown>, m);
  const sdk = "https://analytics.tiktok.com/i18n/pixel/events.js";
  ttq.load = (id: string) => {
    ttq._i ??= {};
    ttq._i[id] = Object.assign([], { _u: sdk });
    ttq._t ??= {};
    ttq._t[id] = Date.now();
    ttq._o ??= {};
    ttq._o[id] = {};
    whenIdle(() => addScript(`${sdk}?sdkid=${encodeURIComponent(id)}&lib=ttq`));
  };
  window.ttq = ttq;
  for (const id of ids) ttq.load(id);
}

/** Sets up the pixels once per page load. IDs are validated on the server when saved. */
export function initPixels(metaIds: string[], tiktokIds: string[]) {
  if (started || typeof window === "undefined") return;
  started = true;
  if (metaIds.length) setupMeta(metaIds);
  if (tiktokIds.length) setupTikTok(tiktokIds);
}

export function trackPageView() {
  window.fbq?.("track", "PageView");
  window.ttq?.page();
}

export interface TrackItem {
  id: string;
  title: string;
  price: number;
  quantity: number;
}

function payload(items: TrackItem[], value: number) {
  return {
    meta: {
      value,
      currency: CURRENCY,
      content_type: "product",
      content_ids: items.map((i) => i.id),
      contents: items.map((i) => ({ id: i.id, quantity: i.quantity, item_price: i.price })),
      num_items: items.reduce((s, i) => s + i.quantity, 0),
    },
    tiktok: {
      value,
      currency: CURRENCY,
      content_type: "product",
      contents: items.map((i) => ({ content_id: i.id, content_name: i.title, quantity: i.quantity, price: i.price })),
    },
  };
}

export function trackAddToCart(item: TrackItem) {
  const p = payload([item], item.price * item.quantity);
  window.fbq?.("track", "AddToCart", p.meta);
  window.ttq?.track("AddToCart", p.tiktok);
}

export function trackInitiateCheckout(items: TrackItem[], value: number) {
  const p = payload(items, value);
  window.fbq?.("track", "InitiateCheckout", p.meta);
  window.ttq?.track("InitiateCheckout", p.tiktok);
}

/** Fires once per order number (remembered in localStorage), so reloads and repeats don't double count. */
export function trackPurchase(orderNumber: string, items: TrackItem[], value: number) {
  const key = `tuana-tracked-order:${orderNumber}`;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
  } catch {
    // storage blocked — still send once from this call
  }
  const p = payload(items, value);
  window.fbq?.("track", "Purchase", p.meta, { eventID: orderNumber });
  window.ttq?.track("CompletePayment", p.tiktok, { event_id: orderNumber });
}
