"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { db } from "@/lib/db";
import { getOrder, saveOrder } from "@/lib/services/orders-service";
import { rateLimit } from "@/lib/server/rate-limit";
import { siteUrl } from "@/lib/site-url";
import type { Order } from "@/lib/types";
import {
  BostaError,
  applyBostaState,
  bostaAreasFor,
  bostaDistricts,
  createBostaDelivery,
  getBostaDelivery,
  guessDistrict,
  hasBosta,
  splitOrderCity,
  type BostaDistrict,
  type CreateShipmentInput,
} from "@/lib/shipping/bosta";

export type ShipActionState = { ok?: boolean; message?: string };

export async function bostaDistrictsAction(cityId: string): Promise<BostaDistrict[]> {
  await requireAdmin();
  return bostaDistricts(String(cityId));
}

/** Orders being sent to Bosta right now (per server), so two quick clicks don't race. */
const inFlight = new Set<string>();

const event = (label: string, description?: string): Order["timeline"][number] => ({
  id: `${label.toLowerCase().replace(/\W+/g, "-")}-${Date.now().toString(36)}`,
  label,
  description,
  timestamp: new Date().toISOString(),
  actor: "admin",
});

/** Cash the courier collects: what's left after the deposit. */
const codFor = (order: Order) => Math.max(0, Math.round((order.total - (order.deposit?.amount ?? 0)) * 100) / 100);

/** The admin has seen the deposit: record it on the order. */
function confirmDeposit(order: Order) {
  if (!order.deposit || order.deposit.status === "confirmed") return;
  order.deposit = { ...order.deposit, status: "confirmed", confirmedAt: new Date().toISOString() };
  order.timeline = [...order.timeline, event("Deposit received", `EGP ${order.deposit.amount} by ${order.deposit.method === "instapay" ? "InstaPay" : "wallet"}.`)];
}

/** Creates the Bosta delivery and saves it on the order. Callers have checked auth and limits. */
async function ship(order: Order, details: Omit<CreateShipmentInput, "order" | "webhookUrl">): Promise<ShipActionState> {
  if (order.shipment) return { ok: false, message: `Already sent to Bosta (tracking ${order.shipment.trackingNumber}).` };
  if (order.status === "cancelled") return { ok: false, message: "This order is cancelled." };
  if (inFlight.has(order.id)) return { ok: false, message: "This order is already being sent to Bosta." };
  inFlight.add(order.id);
  try {
    const base = siteUrl();
    const shipment = await createBostaDelivery({
      ...details,
      order,
      // Bosta can only reach a public https address (not localhost).
      webhookUrl: base.startsWith("https://") ? `${base}/api/bosta/webhook` : undefined,
    });
    order.shipment = shipment;
    if (order.status === "pending") order.status = "confirmed";
    order.timeline = [...order.timeline, event("Sent to Bosta", `Tracking number ${shipment.trackingNumber}. Cash to collect: ${details.cod} EGP.`)];
    applyBostaState(order, { stateCode: shipment.stateCode });
    await saveOrder(order);
    revalidatePath(`/admin/orders/${order.id}`);
    revalidatePath("/admin/orders");
    return { ok: true, message: `Sent to Bosta. Tracking number ${shipment.trackingNumber}.` };
  } catch (e) {
    // Keep what we already know (e.g. the deposit) even when Bosta refuses.
    await saveOrder(order).catch(() => {});
    revalidatePath(`/admin/orders/${order.id}`);
    return { ok: false, message: e instanceof BostaError ? e.message : "Couldn't send the order to Bosta. Try again." };
  } finally {
    inFlight.delete(order.id);
  }
}

/**
 * One click: the deposit is in, so confirm the order and hand it to Bosta
 * with the area the customer picked at checkout and COD = the rest.
 */
export async function acceptAndShipAction(orderId: string): Promise<ShipActionState> {
  await requireAdmin();
  if (!hasBosta()) return { ok: false, message: "Bosta isn't connected: add BOSTA_API_KEY in Vercel → Environment Variables, then redeploy." };
  const limited = rateLimit(`bosta-ship:${orderId}`, 5, 10 * 60 * 1000);
  if (!limited.ok) return { ok: false, message: `Too many tries for this order. Wait ${limited.retryInMin} minutes.` };

  const order = await getOrder(String(orderId));
  if (!order) return { ok: false, message: "Order not found." };
  if (order.shipment) return { ok: false, message: `Already sent to Bosta (tracking ${order.shipment.trackingNumber}).` };
  if (order.status === "cancelled") return { ok: false, message: "This order is cancelled." };

  let cityName = order.delivery?.bostaCityName ?? "";
  let districtId = order.delivery?.districtId ?? "";
  if (!districtId) {
    // Older orders: match what the customer typed against Bosta's list.
    const { governorate, area } = splitOrderCity(order.shippingAddress.city);
    const found = await bostaAreasFor(governorate).catch(() => ({ cityName: "", areas: [] as BostaDistrict[] }));
    cityName = found.cityName;
    districtId = guessDistrict(found.areas, area);
  }
  if (!cityName || !districtId) {
    return { ok: false, message: "Couldn't match the customer's area to Bosta's list. Open “Edit shipping details”, pick the area and send." };
  }

  const area = splitOrderCity(order.shippingAddress.city).area;
  const line1 = order.shippingAddress.line1.trim();
  confirmDeposit(order);
  return ship(order, {
    cityName,
    districtId,
    firstLine: line1.length > 5 ? line1 : `${line1}, ${area}`.slice(0, 200),
    secondLine: order.shippingAddress.line2 ?? "",
    buildingNumber: "",
    floor: "",
    apartment: "",
    cod: codFor(order),
    itemsCount: order.items.reduce((s, i) => s + i.quantity, 0),
    size: "SMALL",
    description: order.items.map((i) => `${i.quantity}× ${i.title}`).join(", ").slice(0, 300),
    notes: (order.notes ?? "").slice(0, 300),
  });
}

/** Manual form: the admin checked or changed the address details before sending. */
export async function createBostaShipmentAction(_prev: ShipActionState, formData: FormData): Promise<ShipActionState> {
  await requireAdmin();
  if (!hasBosta()) return { ok: false, message: "Bosta isn't connected: add BOSTA_API_KEY to the server settings (Vercel → Environment Variables)." };

  const orderId = String(formData.get("orderId") ?? "");
  const limited = rateLimit(`bosta-ship:${orderId}`, 5, 10 * 60 * 1000);
  if (!limited.ok) return { ok: false, message: `Too many tries for this order. Wait ${limited.retryInMin} minutes.` };

  const text = (name: string, max: number) => String(formData.get(name) ?? "").trim().slice(0, max);
  const cityName = text("cityName", 60);
  const districtId = text("districtId", 40);
  const firstLine = text("firstLine", 200);
  const cod = Math.round(Number(formData.get("cod")) * 100) / 100;
  const itemsCount = Math.trunc(Number(formData.get("itemsCount")));
  const size = text("size", 10);

  if (!cityName || !districtId) return { ok: false, message: "Choose the governorate and the area (district) from Bosta's list." };
  if (firstLine.length < 6) return { ok: false, message: "The street address must be more than 5 characters." };
  if (!Number.isFinite(cod) || cod < 0 || cod > 30_000) return { ok: false, message: "Cash to collect must be between 0 and 30,000 EGP." };
  if (!Number.isInteger(itemsCount) || itemsCount < 1 || itemsCount > 500) return { ok: false, message: "Number of items must be at least 1." };
  if (size !== "SMALL" && size !== "MEDIUM" && size !== "LARGE") return { ok: false, message: "Choose a package size." };

  const order = await getOrder(orderId);
  if (!order) return { ok: false, message: "Order not found." };
  confirmDeposit(order);
  return ship(order, {
    cityName,
    districtId,
    firstLine,
    secondLine: text("secondLine", 200),
    buildingNumber: text("buildingNumber", 20),
    floor: text("floor", 10),
    apartment: text("apartment", 10),
    cod,
    itemsCount,
    size,
    description: text("description", 300),
    notes: text("notes", 300),
  });
}

/** No deposit (or a fake one): cancel the order and put the stock back. */
export async function rejectOrderAction(orderId: string): Promise<ShipActionState> {
  await requireAdmin();
  const key = `reject:${orderId}`;
  if (inFlight.has(key)) return { ok: true, message: "Already being cancelled." };
  inFlight.add(key);
  try {
    return await rejectOnce(String(orderId));
  } finally {
    inFlight.delete(key);
  }
}

async function rejectOnce(orderId: string): Promise<ShipActionState> {
  const order = await getOrder(orderId);
  if (!order) return { ok: false, message: "Order not found." };
  if (order.shipment) return { ok: false, message: "Already with Bosta: cancel it from the Bosta dashboard first." };
  if (order.status === "cancelled") return { ok: true, message: "Already cancelled." };

  const database = db();
  const products = await database.products.list();
  const now = new Date().toISOString();
  for (const line of order.items) {
    const product = products.find((p) => p.id === line.productId);
    if (!product) continue;
    const variants = product.variants.map((v) => (v.id === line.variantId ? { ...v, inventory: v.inventory + line.quantity } : v));
    product.variants = variants;
    product.totalInventory = variants.reduce((s, v) => s + v.inventory, 0);
    product.updatedAt = now;
  }
  for (const p of products.filter((p) => order.items.some((l) => l.productId === p.id))) await database.products.upsert(p);

  order.status = "cancelled";
  order.fulfillmentStatus = "cancelled";
  order.timeline = [...order.timeline, event("Order rejected", "Cancelled from the dashboard. Stock returned.")];
  order.updatedAt = now;
  await saveOrder(order);
  // Returned stock can bring a sold-out box back on the storefront.
  revalidatePath("/", "layout");
  return { ok: true, message: "Order cancelled and stock returned." };
}

export async function refreshBostaStatusAction(orderId: string): Promise<ShipActionState> {
  await requireAdmin();
  const order = await getOrder(String(orderId));
  if (!order?.shipment) return { ok: false, message: "This order hasn't been sent to Bosta." };
  try {
    const live = await getBostaDelivery(order.shipment.trackingNumber);
    applyBostaState(order, { stateCode: live.stateCode, stateValue: live.stateValue, attempts: live.attempts });
    await saveOrder(order);
    revalidatePath(`/admin/orders/${order.id}`);
    revalidatePath("/admin/orders");
    return { ok: true, message: `Bosta: ${order.shipment.stateLabel}` };
  } catch (e) {
    return { ok: false, message: e instanceof BostaError ? e.message : "Couldn't reach Bosta." };
  }
}
