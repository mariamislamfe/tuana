import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getOrder } from "@/lib/services/orders-service";
import { readProof } from "@/lib/server/payment-proofs";

/** The customer's transfer screenshot for one order. Admins only; never cached publicly. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser("admin"))) return NextResponse.json({ ok: false }, { status: 401 });
  const { id } = await params;
  const order = await getOrder(id);
  const image = order?.deposit?.proof ? await readProof(order.deposit.proof) : null;
  if (!image) return NextResponse.json({ ok: false, message: "No screenshot for this order." }, { status: 404 });
  return new NextResponse(new Uint8Array(image), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
