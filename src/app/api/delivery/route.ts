import { NextResponse } from "next/server";
import { GOVERNORATES } from "@/lib/services/checkout-service";
import { bostaAreasFor, bostaShippingFee } from "@/lib/shipping/bosta";

/**
 * Areas the courier delivers to in one governorate, and Bosta's shipping price
 * there, for the checkout. The CDN keeps it for a day so heavy traffic never
 * reaches Bosta. The server recomputes the price itself when the order is placed.
 */
export async function GET(request: Request) {
  const governorate = new URL(request.url).searchParams.get("governorate") ?? "";
  if (!GOVERNORATES.some((g) => g === governorate)) return NextResponse.json({ areas: [] }, { status: 400 });
  const [areas, shipping] = await Promise.all([
    bostaAreasFor(governorate).then((r) => r.areas).catch(() => null),
    bostaShippingFee(governorate),
  ]);
  // Anything missing (the checkout then falls back to a free-text area / the store's rate): retry soon.
  const complete = areas !== null && shipping !== null;
  return NextResponse.json(
    { areas: (areas ?? []).map((a) => ({ id: a.id, name: a.name, nameAr: a.nameAr })), shipping },
    // max-age=0: browsers always ask again (the CDN answers), so a price change never sticks in someone's browser.
    { headers: { "Cache-Control": complete ? "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800" : "public, max-age=0, s-maxage=60" } }
  );
}
