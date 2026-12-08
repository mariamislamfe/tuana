import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getOrder, saveOrder } from "@/lib/services/orders-service";
import { applyBostaState, verifyWebhookAuth } from "@/lib/shipping/bosta";

/**
 * Bosta calls this on every status change of a delivery we created
 * (POST, JSON: trackingNumber, state, businessReference, exceptionReason…).
 * The Authorization header must carry the secret we gave Bosta with the order.
 */
export async function POST(request: Request) {
  if (!verifyWebhookAuth(request.headers.get("authorization"))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    trackingNumber?: string | number;
    state?: number | string;
    businessReference?: string;
    exceptionReason?: string;
    numberOfAttempts?: number;
    cod?: number;
  } | null;
  const stateCode = Number(body?.state);
  if (!body || !Number.isFinite(stateCode) || !body.businessReference) {
    return NextResponse.json({ ok: false, message: "Missing businessReference or state" }, { status: 400 });
  }

  const order = await getOrder(String(body.businessReference).slice(0, 40));
  // Not ours (or deleted): answer 200 so Bosta doesn't keep retrying.
  if (!order?.shipment || order.shipment.trackingNumber !== String(body.trackingNumber)) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  applyBostaState(order, {
    stateCode,
    exceptionReason: body.exceptionReason ? String(body.exceptionReason).slice(0, 200) : undefined,
    attempts: typeof body.numberOfAttempts === "number" ? body.numberOfAttempts : undefined,
  });
  await saveOrder(order);
  revalidatePath(`/admin/orders/${order.id}`);
  revalidatePath("/admin/orders");
  return NextResponse.json({ ok: true });
}
