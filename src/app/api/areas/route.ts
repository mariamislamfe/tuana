import { NextResponse } from "next/server";
import { GOVERNORATES } from "@/lib/services/checkout-service";
import { bostaAreasFor } from "@/lib/shipping/bosta";

/**
 * Areas the courier delivers to in one governorate, for the checkout dropdown.
 * Public data; the CDN keeps it for a day so heavy traffic never reaches Bosta.
 */
export async function GET(request: Request) {
  const governorate = new URL(request.url).searchParams.get("governorate") ?? "";
  if (!GOVERNORATES.some((g) => g === governorate)) return NextResponse.json({ areas: [] }, { status: 400 });
  try {
    const { areas } = await bostaAreasFor(governorate);
    return NextResponse.json(
      { areas: areas.map((a) => ({ id: a.id, name: a.name, nameAr: a.nameAr })) },
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } }
    );
  } catch {
    // The checkout falls back to a free-text area.
    return NextResponse.json({ areas: [] }, { headers: { "Cache-Control": "public, s-maxage=60" } });
  }
}
