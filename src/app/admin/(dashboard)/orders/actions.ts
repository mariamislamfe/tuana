"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { getOrder, saveOrder } from "@/lib/services/orders-service";
import { rateLimit } from "@/lib/server/rate-limit";
import { siteUrl } from "@/lib/site-url";
import {
  BostaError,
  applyBostaState,
  bostaDistricts,
  createBostaDelivery,
  getBostaDelivery,
  hasBosta,
  type BostaDistrict,
} from "@/lib/shipping/bosta";

export type ShipActionState = { ok?: boolean; message?: string };

export async function bostaDistrictsAction(cityId: string): Promise<BostaDistrict[]> {
  await requireAdmin();
  return bostaDistricts(String(cityId));
}

/** Orders being sent to Bosta right now (per server), so two quick clicks don't race. */
const inFlight = new Set<string>();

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

  if (inFlight.has(orderId)) return { ok: false, message: "This order is already being sent to Bosta." };
  inFlight.add(orderId);
  try {
    const order = await getOrder(orderId);
    if (!order) return { ok: false, message: "Order not found." };
    if (order.shipment) return { ok: false, message: `Already sent to Bosta (tracking ${order.shipment.trackingNumber}).` };
    if (order.status === "cancelled") return { ok: false, message: "This order is cancelled." };

    const base = siteUrl();
    const shipment = await createBostaDelivery({
      order,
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
      // Bosta can only reach a public https address (not localhost).
      webhookUrl: base.startsWith("https://") ? `${base}/api/bosta/webhook` : undefined,
    });

    order.shipment = shipment;
    order.timeline = [
      ...order.timeline,
      {
        id: `bosta-created-${Date.now().toString(36)}`,
        label: "Sent to Bosta",
        description: `Tracking number ${shipment.trackingNumber}. Cash to collect: ${cod} EGP.`,
        timestamp: shipment.createdAt,
        actor: "admin",
      },
    ];
    applyBostaState(order, { stateCode: shipment.stateCode });
    await saveOrder(order);
    revalidatePath(`/admin/orders/${order.id}`);
    revalidatePath("/admin/orders");
    return { ok: true, message: `Sent to Bosta. Tracking number ${shipment.trackingNumber}.` };
  } catch (e) {
    return { ok: false, message: e instanceof BostaError ? e.message : "Couldn't send the order to Bosta. Try again." };
  } finally {
    inFlight.delete(orderId);
  }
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
