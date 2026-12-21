"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { notifyNewOrder } from "@/lib/server/order-notifications";

import { clientIp, rateLimit } from "@/lib/server/rate-limit";
import { getCurrentUser } from "@/lib/auth/current-user";
import { placeOrder, type PlaceOrderInput } from "@/lib/services/checkout-service";
import { getSiteContent } from "@/lib/content/site-content";
import { MAX_PROOF_BYTES, saveProof } from "@/lib/server/payment-proofs";

/** Transfer screenshot, uploaded as soon as the customer picks it (before placing the order). */
export async function uploadPaymentProofAction(formData: FormData): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const limited = rateLimit(`proof:${await clientIp()}`, 30, 10 * 60 * 1000);
  if (!limited.ok) return { ok: false, message: `Too many uploads. Try again in ${limited.retryInMin} minutes.` };
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a screenshot to upload." };
  if (file.size > MAX_PROOF_BYTES) return { ok: false, message: "The screenshot is larger than 10MB." };
  return saveProof(Buffer.from(await file.arrayBuffer()));
}

export interface PlacedOrder {
  number: string;
  email: string;
  phone: string;
  name: string;
  items: { title: string; variantTitle: string; quantity: number; price: number; image: string }[];
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  deposit?: { amount: number; percent: number; method: "wallet" | "instapay"; target: string };
  /** Store WhatsApp, for sending the transfer screenshot. */
  whatsapp?: string;
}

export type PlaceOrderActionResult = { ok: true; order: PlacedOrder } | { ok: false; message: string; shipping?: number };

export async function placeOrderAction(input: PlaceOrderInput): Promise<PlaceOrderActionResult> {
  // Generous: many customers on mobile data share one IP (carrier NAT).
  const limited = rateLimit(`order:${await clientIp()}`, 30, 10 * 60 * 1000);
  if (!limited.ok) return { ok: false, message: `Too many orders from this connection. Try again in ${limited.retryInMin} minutes.` };

  const user = await getCurrentUser("customer");

  const result = await placeOrder(input, user?.id ?? null);
  if (!result.ok) return result;

  revalidatePath("/admin", "layout");
  // Tell the admins' phones, after the customer already has their answer.
  if (!result.replayed) after(() => notifyNewOrder(result.order).catch((e) => console.error("[push] order notification", e)));
  // Product pages are static: refresh the ones whose stock changed, and every page when something sells out.
  if (result.stock?.soldOut) revalidatePath("/", "layout");
  else for (const slug of result.stock?.slugs ?? []) revalidatePath(`/product/${slug}`);
  const o = result.order;
  const whatsapp = o.deposit ? (await getSiteContent().catch(() => null))?.brand.whatsapp : undefined;
  return {
    ok: true,
    order: {
      number: o.number,
      email: o.email,
      phone: o.shippingAddress.phone,
      name: o.customerName,
      items: o.items.map((i) => ({ title: i.title, variantTitle: i.variantTitle, quantity: i.quantity, price: i.price, image: i.image })),
      subtotal: o.subtotal,
      discount: o.discount,
      shipping: o.shippingCost,
      tax: o.tax,
      total: o.total,
      deposit: o.deposit ? { amount: o.deposit.amount, percent: o.deposit.percent, method: o.deposit.method, target: o.deposit.target } : undefined,
      whatsapp: whatsapp || undefined,
    },
  };
}
