"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import NextImage from "next/image";
import Link from "next/link";
import { Banknote, MessageCircle } from "lucide-react";
import { useCartStore } from "@/lib/store/cart-store";
import { useMounted } from "@/lib/hooks/use-mounted";
import { calculateTotals, type PricingRules } from "@/lib/services/pricing";
import { placeOrderAction } from "@/app/(storefront)/checkout/actions";
import { toast } from "@/lib/store/toast-store";
import { trackInitiateCheckout, trackPurchase } from "@/lib/tracking";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";

/** Same list the server checks (checkout-service GOVERNORATES). */
const GOVERNORATES = [
  "Cairo", "Giza", "Alexandria", "Qalyubia", "Monufia", "Gharbia", "Dakahlia", "Sharqia", "Kafr El Sheikh", "Beheira",
  "Damietta", "Port Said", "Ismailia", "Suez", "Faiyum", "Beni Suef", "Minya", "Asyut", "Sohag", "Qena", "Luxor",
  "Aswan", "Red Sea", "New Valley", "Matrouh", "North Sinai", "South Sinai",
];

function newRequestId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function CheckoutView({ rules, brandName }: { rules: PricingRules; brandName: string }) {
  const router = useRouter();
  const { items, coupon, clear } = useCartStore();
  const mounted = useMounted();

  const [placing, setPlacing] = useState(false);
  // One id per checkout attempt: a double click or a retry sends the same id, and the server returns the same order.
  const requestId = useRef<string | null>(null);
  if (requestId.current == null) requestId.current = newRequestId();

  const totals = calculateTotals(items, coupon, rules);
  const shipping = totals.shipping;
  const total = totals.total;

  // InitiateCheckout once per visit to the checkout page, with what's in the bag.
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (!mounted || checkoutTracked.current || items.length === 0) return;
    checkoutTracked.current = true;
    trackInitiateCheckout(
      items.map((i) => ({ id: i.productId, title: i.title, price: i.price, quantity: i.quantity })),
      total
    );
  }, [mounted, items, total]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    if (!formEl.checkValidity()) {
      formEl.reportValidity();
      return;
    }
    if (placing) return;
    const form = new FormData(formEl);
    setPlacing(true);

    let result: Awaited<ReturnType<typeof placeOrderAction>>;
    try {
      result = await placeOrderAction({
        items: items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
        couponCode: coupon?.code ?? null,
        requestId: requestId.current ?? newRequestId(),
        name: String(form.get("name") ?? ""),
        phone: String(form.get("phone") ?? ""),
        email: String(form.get("email") ?? ""),
        governorate: String(form.get("governorate") ?? ""),
        area: String(form.get("area") ?? ""),
        address: String(form.get("address") ?? ""),
        notes: String(form.get("notes") ?? ""),
      });
    } catch {
      result = { ok: false, message: "Check your connection and try again." };
    }

    if (!result.ok) {
      setPlacing(false);
      toast({ title: "We couldn't place your order", description: result.message, variant: "danger" });
      return;
    }

    // Server-computed totals; fires once per order number.
    trackPurchase(
      result.order.number,
      items.map((i) => ({ id: i.productId, title: i.title, price: i.price, quantity: i.quantity })),
      result.order.total
    );
    sessionStorage.setItem("tuana-last-order", JSON.stringify(result.order));
    clear();
    router.push("/checkout/confirmation");
  }

  if (!mounted) return <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-10" />;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-20 sm:px-6 lg:px-10">
        <EmptyState
          title="Nothing to check out"
          description="Your bag is empty — add a few things first."
          action={
            <Button asChild className="mt-2">
              <Link href="/shop">Shop the Collection</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="mb-8 flex items-center justify-between">
        <Link href="/" className="font-display text-xl text-ink">{brandName}</Link>
        <p className="flex items-center gap-1.5 text-[12.5px] text-ink-3">
          <Banknote className="h-3.5 w-3.5" /> Cash on delivery
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_400px]">
        <div className="flex flex-col gap-10">
          <section>
            <h2 className="mb-4 text-[15px] font-semibold text-ink">Your details</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" />
              </div>
              <div>
                <Label htmlFor="phone">Mobile number</Label>
                <Input id="phone" name="phone" type="tel" dir="ltr" required inputMode="tel" autoComplete="tel" placeholder="01012345678" pattern="\+?[0-9 \-]{10,20}" maxLength={20} />
                <p className="mt-1 text-[12px] text-ink-3">We&apos;ll call or WhatsApp you to confirm the order.</p>
              </div>
              <div>
                <Label htmlFor="email">Email (optional)</Label>
                <Input id="email" name="email" type="email" dir="ltr" autoComplete="email" maxLength={200} />
              </div>
            </div>
          </section>

          <section>
            <h2 className="mb-4 text-[15px] font-semibold text-ink">Delivery address</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="governorate">Governorate</Label>
                <select
                  id="governorate"
                  name="governorate"
                  required
                  defaultValue=""
                  className="h-11 w-full rounded-sm border border-line-strong bg-paper-raised px-3 text-[14px] text-ink outline-none focus-visible:border-ink"
                >
                  <option value="" disabled>
                    Choose...
                  </option>
                  {GOVERNORATES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="area">City / area</Label>
                <Input id="area" name="area" required maxLength={80} autoComplete="address-level2" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="address">Address</Label>
                <Input id="address" name="address" required minLength={5} maxLength={300} autoComplete="street-address" placeholder="Street, building, floor, apartment" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="notes">Notes for delivery (optional)</Label>
                <Textarea id="notes" name="notes" maxLength={500} className="min-h-20" placeholder="A landmark, or the best time to call" />
              </div>
            </div>
          </section>

          <section>
            <h2 className="mb-4 text-[15px] font-semibold text-ink">Payment</h2>
            <div className="flex items-start gap-3 rounded-sm border border-ink px-4 py-3.5">
              <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-ink" />
              <span>
                <span className="block text-[13.5px] font-medium text-ink">Cash on delivery</span>
                <span className="block text-[12.5px] text-ink-3">Pay when your order arrives. Delivery across Egypt.</span>
              </span>
            </div>
          </section>
        </div>

        <div className="h-fit rounded-md border border-line bg-paper-raised p-6">
          <h2 className="mb-4 text-[15px] font-semibold text-ink">Order Summary</h2>
          <ul className="flex flex-col gap-4">
            {items.map((item) => (
              <li key={item.variantId} className="flex gap-3">
                <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xs bg-surface">
                  <NextImage src={item.image} alt={item.title} fill sizes="56px" className="object-cover" />
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[10px] text-paper">
                    {item.quantity}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-[13px] text-ink">{item.title}</p>
                  {item.variantTitle && <p className="text-[12px] text-ink-3">{item.variantTitle}</p>}
                </div>
                <p dir="ltr" className="text-[13px] text-ink">{formatCurrency(item.price * item.quantity)}</p>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-col gap-2.5 border-t border-line pt-5 text-[13.5px]">
            <div className="flex justify-between text-ink-2">
              <span>Subtotal</span>
              <span className="text-ink">{formatCurrency(totals.subtotal)}</span>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between text-ink-2">
                <span>Discount {coupon && `(${coupon.code})`}</span>
                <span className="text-success">-{formatCurrency(totals.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-ink-2">
              <span>Shipping</span>
              <span className="text-ink">{shipping === 0 ? "Free" : formatCurrency(shipping)}</span>
            </div>
            {totals.tax > 0 && (
              <div className="flex justify-between text-ink-2">
                <span>Tax</span>
                <span className="text-ink">{formatCurrency(totals.tax)}</span>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
            <span className="text-[15px] font-medium text-ink">Total</span>
            <span className="text-xl font-medium text-ink">{formatCurrency(total)}</span>
          </div>

          <Button type="submit" size="lg" className="mt-5 w-full" disabled={placing}>
            {placing ? "Placing your order..." : `Place order · ${formatCurrency(total)}`}
          </Button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[12px] text-ink-3">
            <MessageCircle className="h-3.5 w-3.5 shrink-0" /> We&apos;ll contact you to confirm before shipping.
          </p>
        </div>
      </form>
    </div>
  );
}
