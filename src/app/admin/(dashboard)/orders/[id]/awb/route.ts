import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getOrder } from "@/lib/services/orders-service";
import { BostaError, bostaAwbPdf } from "@/lib/shipping/bosta";

/** The Bosta airway bill (shipping label) for one order, as a PDF. Admins only. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser("admin"))) return NextResponse.json({ ok: false }, { status: 401 });
  const { id } = await params;
  const order = await getOrder(id);
  if (!order?.shipment) return NextResponse.json({ ok: false, message: "Not sent to Bosta yet." }, { status: 404 });
  try {
    const pdf = await bostaAwbPdf(order.shipment.trackingNumber);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="bosta-${order.number}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    return NextResponse.json({ ok: false, message: e instanceof BostaError ? e.message : "Couldn't get the airway bill." }, { status: 502 });
  }
}
