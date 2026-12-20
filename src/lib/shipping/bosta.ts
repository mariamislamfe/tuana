import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Order, Shipment } from "@/lib/types";

/**
 * Bosta (courier) API v2. Docs: https://docs.bosta.co (spec: /api/api.yaml).
 * Auth is the raw API key in the Authorization header. The key lives only in
 * the BOSTA_API_KEY server env var; nothing here is sent to the browser.
 */
const BASE = (process.env.BOSTA_BASE_URL?.trim() || "https://app.bosta.co/api/v2").replace(/\/+$/, "");

export function hasBosta() {
  return Boolean(process.env.BOSTA_API_KEY?.trim());
}

export class BostaError extends Error {}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const key = process.env.BOSTA_API_KEY?.trim();
  if (!key) throw new BostaError("Bosta isn't connected yet: BOSTA_API_KEY is missing on the server.");
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { Authorization: key, "Content-Type": "application/json", ...(init.headers ?? {}) },
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new BostaError("Couldn't reach Bosta. Check the connection and try again.");
  }
  const json = (await res.json().catch(() => null)) as { success?: boolean; message?: string; data?: T } | null;
  if (!res.ok || !json || json.success === false) {
    if (res.status === 401 || res.status === 403) throw new BostaError("Bosta refused the API key. Check BOSTA_API_KEY (it needs read/write access).");
    throw new BostaError(json?.message ? `Bosta: ${json.message}` : `Bosta answered ${res.status}.`);
  }
  return json.data as T;
}

/* ------------------------------------------------------------------ */
/* Cities and districts (public endpoints, cached for a day)          */
/* ------------------------------------------------------------------ */

export interface BostaCity { id: string; name: string; nameAr: string }
export interface BostaDistrict { id: string; name: string; nameAr: string; zone: string }

export async function bostaCities(): Promise<BostaCity[]> {
  const res = await fetch(`${BASE}/cities`, { next: { revalidate: 86_400 } });
  const json = (await res.json()) as { data?: { list?: { _id: string; name: string; nameAr?: string; dropOffAvailability?: boolean }[] } };
  return (json.data?.list ?? [])
    .filter((c) => c.dropOffAvailability !== false)
    .map((c) => ({ id: c._id, name: c.name, nameAr: c.nameAr ?? "" }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function bostaDistricts(cityId: string): Promise<BostaDistrict[]> {
  if (!/^[\w-]{4,40}$/.test(cityId)) return [];
  const res = await fetch(`${BASE}/cities/${cityId}/districts`, { next: { revalidate: 86_400 } });
  const json = (await res.json()) as {
    data?: { districtId: string; districtName: string; districtOtherName?: string; zoneName?: string; dropOffAvailability?: boolean }[];
  };
  return (json.data ?? [])
    .filter((d) => d.dropOffAvailability !== false && d.districtId)
    .map((d) => ({ id: d.districtId, name: d.districtName, nameAr: d.districtOtherName ?? "", zone: d.zoneName ?? "" }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Our checkout governorates → Bosta city names. North Sinai isn't served by Bosta. */
const GOVERNORATE_TO_BOSTA: Record<string, string> = {
  Cairo: "Cairo", Giza: "Giza", Alexandria: "Alexandria", Qalyubia: "El Kalioubia", Monufia: "Monufia",
  Gharbia: "Gharbia", Dakahlia: "Dakahlia", Sharqia: "Sharqia", "Kafr El Sheikh": "Kafr Alsheikh", Beheira: "Behira",
  Damietta: "Damietta", "Port Said": "Port Said", Ismailia: "Ismailia", Suez: "Suez", Faiyum: "Fayoum",
  "Beni Suef": "Bani Suif", Minya: "Menya", Asyut: "Assuit", Sohag: "Sohag", Qena: "Qena", Luxor: "Luxor",
  Aswan: "Aswan", "Red Sea": "Red Sea", "New Valley": "New Valley", Matrouh: "Matrouh", "South Sinai": "South Sinai",
};

/** The order's address is saved as "area, governorate". */
export function splitOrderCity(city: string) {
  const parts = city.split(",").map((s) => s.trim());
  const governorate = parts.length > 1 ? parts[parts.length - 1] : parts[0];
  const area = parts.length > 1 ? parts.slice(0, -1).join(", ") : "";
  return { governorate, area, bostaCityName: GOVERNORATE_TO_BOSTA[governorate] ?? "" };
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[ً-ْ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/^(el|al)[\s-]?|\s(el|al)[\s-]/g, " ")
    .replace(/[^a-z0-9؀-ۿ]+/g, "");

/** Bosta's areas for one of our checkout governorates (public data, cached for a day). */
export async function bostaAreasFor(governorate: string): Promise<{ cityName: string; areas: BostaDistrict[] }> {
  const cityName = GOVERNORATE_TO_BOSTA[governorate];
  if (!cityName) return { cityName: "", areas: [] };
  const city = (await bostaCities()).find((c) => c.name.toLowerCase() === cityName.toLowerCase());
  if (!city) return { cityName: "", areas: [] };
  return { cityName: city.name, areas: await bostaDistricts(city.id) };
}

/* ------------------------------------------------------------------ */
/* Shipping price: what Bosta charges this account, per governorate   */
/* ------------------------------------------------------------------ */

const DAY = 86_400;

/** Authenticated GET whose answer is cached for a day (prices and pickup address rarely change). */
async function cachedGet<T>(path: string): Promise<T | null> {
  const key = process.env.BOSTA_API_KEY?.trim();
  if (!key) return null;
  try {
    const res = await fetch(`${BASE}${path}`, { headers: { Authorization: key }, next: { revalidate: DAY }, signal: AbortSignal.timeout(8_000) });
    if (!res.ok) return null;
    const json = (await res.json()) as { success?: boolean; data?: T };
    return json.success === false ? null : (json.data ?? null);
  } catch {
    return null;
  }
}

/** The Bosta city orders are picked up from (the account's pickup address), e.g. "Monufia". */
async function pickupCity(): Promise<string | null> {
  const data = await cachedGet<{ list?: { isDefault?: boolean; address?: { city?: { name?: string } } }[] }>("/pickup-locations");
  const list = data?.list ?? [];
  return (list.find((l) => l.isDefault) ?? list[0])?.address?.city?.name ?? null;
}

/**
 * What Bosta charges to deliver one normal-size parcel to this governorate,
 * VAT included, rounded up to a whole pound. Null when Bosta can't be asked
 * (no key, Bosta down): the store's fallback rate applies then.
 */
export async function bostaShippingFee(governorate: string): Promise<number | null> {
  const dropOff = GOVERNORATE_TO_BOSTA[governorate];
  const pickup = dropOff ? await pickupCity() : null;
  if (!dropOff || !pickup) return null;
  const q = new URLSearchParams({ dropOffCity: dropOff, pickupCity: pickup, type: "SEND", size: "Normal", cod: "0" });
  const data = await cachedGet<{ shippingFee?: number; vat?: number }>(`/pricing/shipment/calculator?${q}`);
  const fee = Number(data?.shippingFee);
  if (!Number.isFinite(fee) || fee <= 0) return null;
  const vat = Number.isFinite(Number(data?.vat)) ? Number(data?.vat) : 0.14;
  return Math.ceil(fee * (1 + vat));
}

/** Best guess of the Bosta district from what the customer typed as their area. */
export function guessDistrict(districts: BostaDistrict[], typed: string): string {
  const t = normalize(typed);
  if (!t) return "";
  const hit =
    districts.find((d) => normalize(d.name) === t || normalize(d.nameAr) === t) ??
    districts.find((d) => (normalize(d.name) && t.includes(normalize(d.name))) || (normalize(d.nameAr) && t.includes(normalize(d.nameAr)))) ??
    districts.find((d) => normalize(d.name).includes(t) || normalize(d.nameAr).includes(t));
  return hit?.id ?? "";
}

/* ------------------------------------------------------------------ */
/* Deliveries                                                          */
/* ------------------------------------------------------------------ */

export const BOSTA_STATES: Record<number, string> = {
  10: "Pickup requested", 11: "Waiting for route", 20: "Route assigned", 21: "Picked up from store",
  24: "At Bosta warehouse", 30: "Moving between hubs", 41: "Out for delivery", 45: "Delivered",
  46: "Returned to store", 47: "Delivery problem", 48: "Terminated", 49: "Canceled", 60: "Returned to stock",
  100: "Lost", 101: "Damaged", 102: "Under investigation", 103: "Needs your action", 104: "Archived", 105: "On hold",
};

export interface CreateShipmentInput {
  order: Order;
  cityName: string;
  districtId: string;
  firstLine: string;
  secondLine: string;
  buildingNumber: string;
  floor: string;
  apartment: string;
  cod: number;
  itemsCount: number;
  size: "SMALL" | "MEDIUM" | "LARGE";
  description: string;
  notes: string;
  webhookUrl?: string;
}

export async function createBostaDelivery(input: CreateShipmentInput): Promise<Shipment> {
  const { order } = input;
  const [firstName, ...rest] = order.shippingAddress.fullName.trim().split(/\s+/);
  const body = {
    type: 10,
    specs: { packageType: "Parcel", size: input.size, packageDetails: { itemsCount: input.itemsCount, description: input.description } },
    notes: input.notes || undefined,
    cod: input.cod,
    dropOffAddress: {
      city: input.cityName,
      districtId: input.districtId,
      firstLine: input.firstLine,
      secondLine: input.secondLine || undefined,
      buildingNumber: input.buildingNumber || undefined,
      floor: input.floor || undefined,
      apartment: input.apartment || undefined,
    },
    businessReference: order.number,
    // Bosta refuses a second delivery with the same reference, so a double click can't ship twice.
    uniqueBusinessReference: order.id,
    receiver: { firstName, lastName: rest.join(" ") || undefined, phone: order.shippingAddress.phone, email: order.email || undefined },
    ...(input.webhookUrl ? { webhookUrl: input.webhookUrl, webhookCustomHeaders: { Authorization: `Bearer ${webhookToken()}` } } : {}),
  };
  const data = await call<{ _id: string; trackingNumber: string | number; state?: { code: number; value: string } }>("/deliveries?apiVersion=1", {
    method: "POST",
    body: JSON.stringify(body),
  });
  const now = new Date().toISOString();
  const code = data.state?.code ?? 10;
  return {
    carrier: "bosta",
    deliveryId: data._id,
    trackingNumber: String(data.trackingNumber),
    stateCode: code,
    stateLabel: BOSTA_STATES[code] ?? data.state?.value ?? "Created",
    cod: input.cod,
    createdAt: now,
    updatedAt: now,
  };
}

export async function getBostaDelivery(trackingNumber: string) {
  const data = await call<{ state?: { code: number; value: string }; deliveryAttemptsLength?: number; cod?: number }>(
    `/deliveries/business/${encodeURIComponent(trackingNumber)}`
  );
  return { stateCode: data.state?.code ?? 0, stateValue: data.state?.value ?? "", attempts: data.deliveryAttemptsLength };
}

/** Airway bill (the label stuck on the parcel) as a PDF. */
export async function bostaAwbPdf(trackingNumber: string): Promise<Buffer> {
  const data = await call<string | { data?: string }>("/deliveries/mass-awb", {
    method: "POST",
    body: JSON.stringify({ trackingNumbers: trackingNumber, requestedAwbType: "A6", lang: "ar" }),
  });
  const b64 = typeof data === "string" ? data : data?.data;
  if (!b64) throw new BostaError("Bosta didn't return the airway bill.");
  return Buffer.from(b64.replace(/^data:application\/pdf;base64,/, ""), "base64");
}

/** Applies a Bosta state to the order: shipment info, order/payment status and a timeline entry. */
export function applyBostaState(order: Order, update: { stateCode: number; stateValue?: string; exceptionReason?: string; attempts?: number; cod?: number }) {
  if (!order.shipment) return order;
  const label = BOSTA_STATES[update.stateCode] ?? update.stateValue ?? `State ${update.stateCode}`;
  const changed = order.shipment.stateCode !== update.stateCode || (update.exceptionReason && update.exceptionReason !== order.shipment.exceptionReason);
  const now = new Date().toISOString();
  order.shipment = {
    ...order.shipment,
    stateCode: update.stateCode,
    stateLabel: label,
    updatedAt: now,
    ...(update.exceptionReason ? { exceptionReason: update.exceptionReason } : {}),
    ...(update.attempts !== undefined ? { attempts: update.attempts } : {}),
  };

  const c = update.stateCode;
  if (c === 21 || c === 41) {
    order.status = "shipped";
    order.fulfillmentStatus = "shipped";
  } else if (c === 45) {
    order.status = "delivered";
    order.fulfillmentStatus = "delivered";
    order.paymentStatus = "paid";
  } else if (c === 46 || c === 60) {
    order.status = "returned";
    order.fulfillmentStatus = "returned";
  } else if (c === 48 || c === 49) {
    order.status = "cancelled";
    order.fulfillmentStatus = "cancelled";
  } else if (c === 100 || c === 101) {
    order.status = "failed";
  } else if (order.status === "pending" || order.status === "confirmed") {
    order.status = "processing";
    order.fulfillmentStatus = "processing";
  }

  if (changed) {
    order.timeline = [
      ...order.timeline,
      {
        id: `bosta-${c}-${Date.now().toString(36)}`,
        label: `Bosta: ${label}`,
        description: update.exceptionReason || undefined,
        timestamp: now,
        actor: "supplier",
      },
    ];
  }
  order.updatedAt = now;
  return order;
}

/* ------------------------------------------------------------------ */
/* Webhook auth                                                        */
/* ------------------------------------------------------------------ */

/** Secret Bosta sends back on every status update. Derived from the API key, so there is no second secret to manage. */
export function webhookToken() {
  return createHmac("sha256", process.env.BOSTA_API_KEY?.trim() ?? "").update("tuana-bosta-webhook-v1").digest("hex");
}

export function verifyWebhookAuth(header: string | null) {
  if (!hasBosta() || !header) return false;
  const expected = Buffer.from(`Bearer ${webhookToken()}`);
  const given = Buffer.from(header.trim());
  return given.length === expected.length && timingSafeEqual(given, expected);
}
