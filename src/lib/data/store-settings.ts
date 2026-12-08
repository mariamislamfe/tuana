export interface StoreSettings {
  storeName: string;
  supportEmail: string;
  currency: string;
  timezone: string;
  freeShippingThreshold: number;
  flatShippingRate: number;
  taxRate: number;
  lowStockThreshold: number;
  orderNotifications: boolean;
  lowStockNotifications: boolean;
  /** Meta (Facebook/Instagram) Pixel IDs. Empty = no Meta tracking. */
  metaPixelIds: string[];
  /** TikTok Pixel IDs. Empty = no TikTok tracking. */
  tiktokPixelIds: string[];
}

export const defaultSettings = (): StoreSettings => ({
  storeName: "Tuana",
  supportEmail: "support@tuana.example.com",
  currency: "EGP",
  timezone: "Africa/Cairo",
  freeShippingThreshold: 3000,
  flatShippingRate: 60,
  taxRate: 14,
  lowStockThreshold: 10,
  orderNotifications: true,
  lowStockNotifications: true,
  metaPixelIds: [],
  tiktokPixelIds: [],
});

export const MAX_PIXEL_IDS = 5;

/**
 * Parses a list of pixel IDs typed in the dashboard (one per line, or
 * separated by commas/spaces). Returns the clean IDs, or an error message.
 */
export function parsePixelIds(raw: string, kind: "meta" | "tiktok"): { ids: string[] } | { error: string } {
  const parts = raw
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => (kind === "tiktok" ? s.toUpperCase() : s));
  const ids = [...new Set(parts)];
  const label = kind === "meta" ? "Meta Pixel" : "TikTok Pixel";
  if (ids.length > MAX_PIXEL_IDS) return { error: `Up to ${MAX_PIXEL_IDS} ${label} IDs.` };
  const valid = kind === "meta" ? /^\d{5,20}$/ : /^[A-Z0-9]{10,30}$/;
  const bad = ids.find((id) => !valid.test(id));
  if (bad) {
    return {
      error:
        kind === "meta"
          ? `"${bad}" is not a valid Meta Pixel ID (digits only, e.g. 1234567890123456).`
          : `"${bad}" is not a valid TikTok Pixel ID (letters and digits, e.g. C4ABC123DEF4567890).`,
    };
  }
  return { ids };
}
