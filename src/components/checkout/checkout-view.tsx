"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import NextImage from "next/image";
import Link from "next/link";
import { Banknote, CheckCircle2, Copy, ImageUp, MessageCircle, Smartphone, Zap } from "lucide-react";
import { useCartStore } from "@/lib/store/cart-store";
import { useMounted } from "@/lib/hooks/use-mounted";
import { calculateTotals, type PricingRules } from "@/lib/services/pricing";
import { placeOrderAction, uploadPaymentProofAction } from "@/app/(storefront)/checkout/actions";
import { toast } from "@/lib/store/toast-store";
import { trackInitiateCheckout, trackPurchase } from "@/lib/tracking";
import { cn, formatCurrency } from "@/lib/utils";
import { depositFor } from "@/lib/data/store-settings";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";

/** Same list the server checks (checkout-service GOVERNORATES). */
const GOVERNORATES = [
  "Cairo", "Giza", "Alexandria", "Qalyubia", "Monufia", "Gharbia", "Dakahlia", "Sharqia", "Kafr El Sheikh", "Beheira",
  "Damietta", "Port Said", "Ismailia", "Suez", "Faiyum", "Beni Suef", "Minya", "Asyut", "Sohag", "Qena", "Luxor",
  "Aswan", "Red Sea", "New Valley", "Matrouh", "North Sinai", "South Sinai",
];

/** Phone screenshots can be several MB: shrink them in the browser before sending. */
async function shrinkScreenshot(file: File): Promise<Blob> {
  if (file.size < 700_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

function newRequestId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export interface DepositConfig {
  percent: number;
  walletNumber: string;
  instapay: string;
}

interface Area { id: string; name: string; nameAr: string }

const selectClass =
  "h-11 w-full rounded-sm border border-line-strong bg-paper-raised px-3 text-[14px] text-ink outline-none focus-visible:border-ink disabled:opacity-60";

export function CheckoutView({ rules, brandName, deposit: depositConfig }: { rules: PricingRules; brandName: string; deposit: DepositConfig }) {
  const router = useRouter();
  const { items, coupon, clear } = useCartStore();
  const mounted = useMounted();

  const [placing, setPlacing] = useState(false);
  // One id per checkout attempt: a double click or a retry sends the same id, and the server returns the same order.
  const requestId = useRef<string | null>(null);
  if (requestId.current == null) requestId.current = newRequestId();

  // Shipping depends on the governorate (Bosta's price there); unknown until one is chosen.
  const [shipFee, setShipFee] = useState<number | null>(null);
  const [governorateChosen, setGovernorateChosen] = useState(false);
  const totals = calculateTotals(items, coupon, { ...rules, flatShippingRate: governorateChosen ? (shipFee ?? rules.flatShippingRate) : 0 });
  const shipping = totals.shipping;
  const shippingPending = !governorateChosen && totals.subtotal - totals.discount < rules.freeShippingThreshold;
  const total = totals.total;

  // Deposit (wallet / InstaPay) now, the rest in cash to the courier.
  const [method, setMethod] = useState<"wallet" | "instapay" | null>(null);
  const depositAmount = depositFor(total, depositConfig.percent);
  const hasDeposit = depositAmount > 0;
  const target = method === "instapay" ? depositConfig.instapay || depositConfig.walletNumber : depositConfig.walletNumber || depositConfig.instapay;

  // The courier's own areas for the chosen governorate; free text if the list can't load.
  const [areas, setAreas] = useState<Area[] | null>(null);
  const [areasLoading, setAreasLoading] = useState(false);
  const [districtId, setDistrictId] = useState("");
  const areaName = areas?.find((a) => a.id === districtId)?.name ?? "";

  async function loadAreas(governorate: string) {
    setDistrictId("");
    setAreas(null);
    setGovernorateChosen(false);
    setShipFee(null);
    if (!governorate) return;
    setAreasLoading(true);
    try {
      const res = await fetch(`/api/delivery?governorate=${encodeURIComponent(governorate)}`);
      const json = (await res.json()) as { areas?: Area[]; shipping?: number | null };
      setAreas(json.areas?.length ? json.areas : null);
      setShipFee(typeof json.shipping === "number" ? json.shipping : null);
    } catch {
      setAreas(null);
    } finally {
      setGovernorateChosen(true);
      setAreasLoading(false);
    }
  }

  // Transfer screenshot: uploaded as soon as it's picked, then sent with the order as an id.
  const [proof, setProof] = useState<{ id: string; preview: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [proofError, setProofError] = useState("");

  async function pickProof(file: File | undefined) {
    if (!file) return;
    setProofError("");
    if (!file.type.startsWith("image/")) {
      setProofError("Upload a screenshot (an image).");
      return;
    }
    setUploading(true);
    try {
      const data = new FormData();
      data.set("file", new File([await shrinkScreenshot(file)], "transfer.jpg", { type: "image/jpeg" }));
      const r = await uploadPaymentProofAction(data);
      if (r.ok) {
        if (proof) URL.revokeObjectURL(proof.preview);
        setProof({ id: r.id, preview: URL.createObjectURL(file) });
      } else setProofError(r.message);
    } catch {
      setProofError("Couldn't upload the screenshot. Check your connection and try again.");
    } finally {
      setUploading(false);
    }
  }

  async function copyTarget() {
    try {
      await navigator.clipboard.writeText(target);
      toast({ title: "Number copied", variant: "success" });
    } catch {
      /* the number is on screen anyway */
    }
  }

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
    if (hasDeposit && !method) {
      toast({ title: "Choose how you'll send the deposit", description: "Wallet (Vodafone Cash…) or InstaPay.", variant: "danger" });
      return;
    }
    if (hasDeposit && target && !proof) {
      toast({ title: "Upload your transfer screenshot", description: uploading ? "It's still uploading, one moment." : "Send the deposit, then add a screenshot of the transfer.", variant: "danger" });
      document.getElementById("proof")?.focus();
      return;
    }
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
        districtId: String(form.get("districtId") ?? ""),
        paymentMethod: hasDeposit && method ? method : undefined,
        sender: String(form.get("sender") ?? ""),
        proofId: proof?.id,
        expectedTotal: total,
      });
    } catch {
      result = { ok: false, message: "Check your connection and try again." };
    }

    if (!result.ok) {
      if (typeof result.shipping === "number") setShipFee(result.shipping);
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
          <Banknote className="h-3.5 w-3.5" /> {hasDeposit ? `${depositConfig.percent}% deposit, rest on delivery` : "Cash on delivery"}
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
                  onChange={(e) => loadAreas(e.target.value)}
                  className={selectClass}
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
                {areas ? (
                  <>
                    <select id="area" name="districtId" required value={districtId} onChange={(e) => setDistrictId(e.target.value)} className={selectClass}>
                      <option value="" disabled>
                        Choose your area...
                      </option>
                      {areas.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.nameAr ? `${a.name} — ${a.nameAr}` : a.name}
                        </option>
                      ))}
                    </select>
                    <input type="hidden" name="area" value={areaName} />
                  </>
                ) : (
                  <Input
                    id="area"
                    name="area"
                    required
                    maxLength={80}
                    autoComplete="address-level2"
                    disabled={areasLoading}
                    placeholder={areasLoading ? "Loading areas..." : undefined}
                  />
                )}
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
            <h2 className="mb-1 text-[15px] font-semibold text-ink">Payment</h2>
            {hasDeposit ? (
              <>
                <p className="mb-4 text-[13px] leading-relaxed text-ink-3">
                  Send a {depositConfig.percent}% deposit (<span dir="ltr">{formatCurrency(depositAmount)}</span>) to confirm your order. You pay the
                  rest (<span dir="ltr">{formatCurrency(total - depositAmount)}</span>) in cash when it arrives.
                </p>
                <div role="radiogroup" aria-label="Deposit method" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(
                    [
                      { id: "wallet", title: "Mobile wallet", sub: "Vodafone Cash, Etisalat Cash, Orange Cash…", Icon: Smartphone },
                      { id: "instapay", title: "InstaPay", sub: "From any bank app", Icon: Zap },
                    ] as const
                  ).map(({ id, title, sub, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={method === id}
                      onClick={() => setMethod(id)}
                      className={cn(
                        "flex min-h-14 items-start gap-3 rounded-sm border px-4 py-3.5 text-start transition-colors",
                        method === id ? "border-ink bg-surface" : "border-line-strong hover:border-ink"
                      )}
                    >
                      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-ink" />
                      <span>
                        <span className="block text-[13.5px] font-medium text-ink">{title}</span>
                        <span className="block text-[12.5px] text-ink-3">{sub}</span>
                      </span>
                    </button>
                  ))}
                </div>

                {method && (
                  <div className="mt-4 rounded-sm border border-line bg-paper-raised p-4">
                    {target ? (
                      <>
                        <p className="text-[13px] text-ink-2">
                          Send <strong dir="ltr" className="text-ink">{formatCurrency(depositAmount)}</strong> by {method === "instapay" ? "InstaPay" : "wallet"} to:
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <span dir="ltr" className="select-all text-[20px] font-semibold tracking-wide text-ink">
                            {target}
                          </span>
                          <button
                            type="button"
                            onClick={copyTarget}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line-strong px-3.5 text-[12.5px] font-medium text-ink hover:border-ink"
                          >
                            <Copy className="h-3.5 w-3.5" /> Copy
                          </button>
                        </div>
                        <div className="mt-4">
                          <Label htmlFor="proof">Screenshot of the transfer</Label>
                          <label
                            className={cn(
                              "flex min-h-14 cursor-pointer items-center gap-3 rounded-sm border border-dashed px-4 py-3 text-[13px] transition-colors focus-within:border-ink",
                              proof ? "border-success bg-success/5" : proofError ? "border-danger" : "border-line-strong hover:border-ink"
                            )}
                          >
                            {proof ? (
                              // eslint-disable-next-line @next/next/no-img-element -- local preview of the customer's own file
                              <img src={proof.preview} alt="Your transfer screenshot" className="h-12 w-12 shrink-0 rounded-xs object-cover" />
                            ) : (
                              <ImageUp className="h-5 w-5 shrink-0 text-ink-2" />
                            )}
                            <span className="min-w-0 flex-1">
                              {uploading ? (
                                <span className="text-ink-2">Uploading…</span>
                              ) : proof ? (
                                <span className="flex items-center gap-1.5 font-medium text-success">
                                  <CheckCircle2 className="h-4 w-4" /> Screenshot added. Tap to change it.
                                </span>
                              ) : (
                                <span className="text-ink-2">Tap to add the screenshot from your wallet or bank app</span>
                              )}
                            </span>
                            <input
                              id="proof"
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              disabled={uploading}
                              onChange={(e) => {
                                pickProof(e.target.files?.[0]);
                                e.target.value = "";
                              }}
                            />
                          </label>
                          {proofError && <p role="alert" className="mt-1.5 text-[12.5px] text-danger">{proofError}</p>}
                        </div>
                        <div className="mt-4">
                          <Label htmlFor="sender">
                            {method === "instapay" ? "Your InstaPay number or address" : "The wallet number you sent from"} (optional)
                          </Label>
                          <Input
                            id="sender"
                            name="sender"
                            dir="ltr"
                            inputMode={method === "wallet" ? "tel" : "text"}
                            maxLength={60}
                            placeholder={method === "instapay" ? "01012345678 or name@instapay" : "01012345678"}
                          />
                          <p className="mt-1 text-[12px] text-ink-3">So we can match your transfer. We confirm it, then ship your order.</p>
                        </div>
                      </>
                    ) : (
                      <p className="text-[13px] leading-relaxed text-ink-2">
                        Place your order and we&apos;ll WhatsApp you the number to send the <span dir="ltr">{formatCurrency(depositAmount)}</span> deposit to.
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="mt-3 flex items-start gap-3 rounded-sm border border-ink px-4 py-3.5">
                <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-ink" />
                <span>
                  <span className="block text-[13.5px] font-medium text-ink">Cash on delivery</span>
                  <span className="block text-[12.5px] text-ink-3">Pay when your order arrives. Delivery across Egypt.</span>
                </span>
              </div>
            )}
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
              <span className="text-ink">
                {shippingPending ? (areasLoading ? "…" : "Choose your governorate") : shipping === 0 ? "Free" : formatCurrency(shipping)}
              </span>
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
          {hasDeposit && (
            <div className="mt-3 flex flex-col gap-1.5 rounded-sm bg-surface px-3.5 py-3 text-[13px]">
              <div className="flex justify-between text-ink">
                <span>Deposit now ({depositConfig.percent}%)</span>
                <span dir="ltr" className="font-semibold">{formatCurrency(depositAmount)}</span>
              </div>
              <div className="flex justify-between text-ink-2">
                <span>Cash on delivery</span>
                <span dir="ltr">{formatCurrency(total - depositAmount)}</span>
              </div>
            </div>
          )}

          <Button type="submit" size="lg" className="mt-5 w-full" disabled={placing || uploading}>
            {placing ? "Placing your order..." : `Place order · ${formatCurrency(total)}`}
          </Button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[12px] text-ink-3">
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />{" "}
            {hasDeposit ? "We ship as soon as we receive your deposit." : "We'll contact you to confirm before shipping."}
          </p>
        </div>
      </form>
    </div>
  );
}
