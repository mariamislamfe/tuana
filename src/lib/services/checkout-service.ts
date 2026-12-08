import "server-only";
import { db } from "@/lib/db";
import type { Order, OrderItem, Address } from "@/lib/types";
import { calculateTotals } from "./pricing";
import { checkCoupon, findCoupon } from "./coupons-service";
import { getStoreSettings } from "./settings-service";

export interface PlaceOrderInput {
  items: { productId: string; variantId: string; quantity: number }[];
  couponCode?: string | null;
  /** Random id the checkout page makes once per attempt; repeats return the same order. */
  requestId: string;
  name: string;
  phone: string;
  /** Optional. */
  email: string;
  governorate: string;
  area: string;
  address: string;
  notes: string;
}

/** Egypt's governorates, for the checkout dropdown and server validation. */
export const GOVERNORATES = [
  "Cairo", "Giza", "Alexandria", "Qalyubia", "Monufia", "Gharbia", "Dakahlia", "Sharqia", "Kafr El Sheikh", "Beheira",
  "Damietta", "Port Said", "Ismailia", "Suez", "Faiyum", "Beni Suef", "Minya", "Asyut", "Sohag", "Qena", "Luxor",
  "Aswan", "Red Sea", "New Valley", "Matrouh", "North Sinai", "South Sinai",
] as const;

export type PlaceOrderResult =
  | { ok: true; order: Order }
  | { ok: false; message: string };

/** Recent request ids being placed right now (same server), so two fast submits can't both pass the duplicate check. */
const inFlight = new Set<string>();

const clean = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/**
 * Builds an order the server can trust: prices, stock, coupon, shipping and
 * tax are all recomputed here from the database — nothing the browser sends
 * except product ids and quantities is believed.
 */
export async function placeOrder(input: PlaceOrderInput, customerId: string | null): Promise<PlaceOrderResult> {
  const requestId = clean(input.requestId, 64);
  if (!/^[\w-]{8,64}$/.test(requestId)) return { ok: false, message: "Please reload the page and try again." };
  if (inFlight.has(requestId)) return { ok: false, message: "Your order is already being placed." };
  inFlight.add(requestId);
  try {
    return await placeOrderOnce(input, requestId, customerId);
  } finally {
    inFlight.delete(requestId);
  }
}

async function placeOrderOnce(input: PlaceOrderInput, requestId: string, customerId: string | null): Promise<PlaceOrderResult> {
  const name = clean(input.name, 80);
  const phone = clean(input.phone, 20).replace(/[\s-]/g, "");
  const email = clean(input.email, 200).toLowerCase();
  const governorate = GOVERNORATES.find((g) => g === input.governorate);
  const area = clean(input.area, 80);
  const address = clean(input.address, 300);
  const notes = clean(input.notes, 500);

  if (name.length < 2) return { ok: false, message: "Enter your name." };
  if (!/^\+?\d{10,15}$/.test(phone)) return { ok: false, message: "Enter a valid phone number, e.g. 01012345678." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, message: "Enter a valid email address, or leave it empty." };
  if (!governorate) return { ok: false, message: "Choose your governorate." };
  if (!area || address.length < 5) return { ok: false, message: "Please fill in your delivery address." };
  if (!Array.isArray(input.items) || input.items.length === 0 || input.items.length > 50) return { ok: false, message: "Your bag is empty." };

  const database = db();

  // Same checkout attempt sent twice (double click, slow network retry): hand back the first order.
  const previous = (await database.orders.list()).find((o) => o.requestId === requestId);
  if (previous) return { ok: true, order: previous };
  const products = await database.products.list();

  const lines: OrderItem[] = [];
  const stockChanges = new Map<string, Map<string, number>>(); // productId -> variantId -> qty

  for (const line of input.items) {
    const qty = Math.floor(Number(line.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > 20) return { ok: false, message: "Invalid quantity." };
    const product = products.find((p) => p.id === line.productId && p.status === "active");
    const variant = product?.variants.find((v) => v.id === line.variantId);
    if (!product || !variant) return { ok: false, message: "An item in your bag is no longer available." };
    const already = stockChanges.get(product.id)?.get(variant.id) ?? 0;
    if (variant.inventory < already + qty) {
      return { ok: false, message: `Only ${variant.inventory} of “${product.title}” left in stock.` };
    }
    if (!stockChanges.has(product.id)) stockChanges.set(product.id, new Map());
    stockChanges.get(product.id)!.set(variant.id, already + qty);

    lines.push({
      productId: product.id,
      variantId: variant.id,
      title: product.title,
      variantTitle: variant.title === "Default" ? "" : variant.title,
      image: product.images[0]?.url ?? "",
      sku: variant.sku,
      quantity: qty,
      price: variant.price,
    });
  }

  const settings = await getStoreSettings();
  const rules = { freeShippingThreshold: settings.freeShippingThreshold, flatShippingRate: settings.flatShippingRate, taxRate: settings.taxRate };

  const rawSubtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const couponCheck = input.couponCode ? await checkCoupon(input.couponCode, rawSubtotal) : null;
  if (couponCheck && !couponCheck.valid) return { ok: false, message: couponCheck.message ?? "That coupon can't be used." };

  const totals = calculateTotals(lines, couponCheck?.coupon ?? null, rules);
  const shippingCost = totals.shipping;
  const total = Math.round((totals.subtotal - totals.discount + shippingCost + totals.tax) * 100) / 100;

  const shipTo: Address = {
    fullName: name,
    phone,
    line1: address,
    city: `${area}, ${governorate}`,
    country: "Egypt",
  };

  const existing = await database.orders.list();
  let number = "";
  do number = `TU-${Math.floor(100000 + Math.random() * 900000)}`;
  while (existing.some((o) => o.number === number));

  const now = new Date().toISOString();
  const order: Order = {
    id: `order-${Date.now().toString(36)}`,
    number,
    customerId: customerId ?? "guest",
    customerName: shipTo.fullName,
    email,
    requestId,
    notes: notes || undefined,
    items: lines,
    subtotal: totals.subtotal,
    discount: totals.discount,
    shippingCost,
    tax: totals.tax,
    total,
    currency: "EGP",
    couponCode: couponCheck?.coupon?.code,
    // Cash on delivery: unpaid until the courier collects it.
    status: "pending",
    paymentStatus: "pending",
    fulfillmentStatus: "unfulfilled",
    supplierStatus: "not_sent",
    paymentMethod: "Cash on delivery",
    shippingAddress: shipTo,
    billingAddress: shipTo,
    shippingMethod: "Delivery across Egypt",
    timeline: [{ id: "evt-1", label: "Order placed", description: "Customer completed checkout.", actor: "customer", timestamp: now }],
    createdAt: now,
    updatedAt: now,
  };

  await database.orders.upsert(order);

  // Reserve stock.
  for (const [productId, variants] of stockChanges) {
    const product = products.find((p) => p.id === productId)!;
    const updatedVariants = product.variants.map((v) => ({ ...v, inventory: v.inventory - (variants.get(v.id) ?? 0) }));
    await database.products.upsert({
      ...product,
      variants: updatedVariants,
      totalInventory: updatedVariants.reduce((s, v) => s + v.inventory, 0),
      updatedAt: now,
    });
  }

  if (couponCheck?.coupon) {
    const coupon = await findCoupon(couponCheck.coupon.code);
    if (coupon) await database.coupons.upsert({ ...coupon, usedCount: coupon.usedCount + 1 });
  }

  return { ok: true, order };
}
