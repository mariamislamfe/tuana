"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { CheckCircle2, ExternalLink, FileText, RefreshCw, Truck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/lib/store/toast-store";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import {
  acceptAndShipAction,
  bostaDistrictsAction,
  createBostaShipmentAction,
  refreshBostaStatusAction,
  rejectOrderAction,
  type ShipActionState,
} from "@/app/admin/(dashboard)/orders/actions";
import type { OrderDeposit, Shipment } from "@/lib/types";

interface City { id: string; name: string; nameAr: string }
interface District { id: string; name: string; nameAr: string; zone: string }

export interface BostaCardProps {
  connected: boolean;
  order: { id: string; number: string; total: number; cancelled: boolean; itemsCount: number; description: string; address: string; notes: string };
  shipment?: Shipment;
  deposit?: OrderDeposit;
  /** Area picked at checkout from Bosta's list, e.g. "Quweisna, Monufia". Empty for older orders. */
  shipsTo: string;
  cities: City[];
  initialCityId: string;
  initialDistricts: District[];
  initialDistrictId: string;
  customerArea: string;
}

const selectClass =
  "h-11 w-full rounded-sm border border-line-strong bg-paper-raised px-3 text-sm text-ink outline-none transition-colors focus:border-ink";

const TONE: Record<string, string> = {
  good: "bg-success/10 text-success",
  bad: "bg-danger/10 text-danger",
  warn: "bg-warning/10 text-warning",
  info: "bg-surface text-ink-2",
};
function tone(code: number) {
  if (code === 45) return TONE.good;
  if ([46, 48, 49, 100, 101].includes(code)) return TONE.bad;
  if ([47, 102, 103, 105].includes(code)) return TONE.warn;
  return TONE.info;
}

/** Hand the order to Bosta, then follow it: status, tracking number, airway bill. */
export function BostaShipmentCard(props: BostaCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Truck className="h-4 w-4" /> {props.shipment ? "Bosta shipping" : "Accept & ship"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {props.deposit && <DepositInfo orderId={props.order.id} deposit={props.deposit} total={props.order.total} />}
        {props.shipment ? (
          <Tracking orderId={props.order.id} shipment={props.shipment} />
        ) : !props.connected ? (
          <NotConnected />
        ) : props.order.cancelled ? (
          <p className="text-[13px] text-ink-3">This order is cancelled.</p>
        ) : (
          <>
            <AcceptPanel {...props} />
            <details className="group mt-4 border-t border-line pt-3" open={!props.shipsTo}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center text-[13px] font-medium text-ink-2 hover:text-ink">
                Edit shipping details
              </summary>
              <div className="mt-2">
                <ShipForm {...props} />
              </div>
            </details>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function NotConnected() {
  return (
    <p className="text-[13px] leading-relaxed text-ink-2">
      Bosta isn&apos;t connected. Add <code dir="ltr">BOSTA_API_KEY</code> in Vercel → Settings → Environment Variables, then redeploy.
    </p>
  );
}

function DepositInfo({ orderId, deposit, total }: { orderId: string; deposit: OrderDeposit; total: number }) {
  const confirmed = deposit.status === "confirmed";
  return (
    <div className={`mb-4 rounded-sm px-3.5 py-3 text-[13px] ${confirmed ? "bg-success/10" : "bg-warning/10"}`}>
      <p className={`font-semibold ${confirmed ? "text-success" : "text-warning"}`}>
        {confirmed ? "Deposit received" : "Check the deposit before accepting"}
      </p>
      <div className="mt-1.5 flex flex-col gap-1 text-ink-2">
        <span>
          {deposit.percent}% deposit: <strong dir="ltr" className="text-ink">{formatCurrency(deposit.amount)}</strong> by{" "}
          {deposit.method === "instapay" ? "InstaPay" : "wallet"}
        </span>
        {deposit.sender && (
          <span>
            From: <span dir="ltr" className="font-medium text-ink">{deposit.sender}</span>
          </span>
        )}
        {deposit.target && (
          <span>
            To: <span dir="ltr">{deposit.target}</span>
          </span>
        )}
        <span>
          Courier collects: <span dir="ltr">{formatCurrency(Math.max(0, total - deposit.amount))}</span>
        </span>
      </div>
      {deposit.proof ? (
        <a href={`/admin/orders/${orderId}/proof`} target="_blank" rel="noopener noreferrer" className="mt-3 block w-fit">
          {/* eslint-disable-next-line @next/next/no-img-element -- private, admin-only image */}
          <img src={`/admin/orders/${orderId}/proof`} alt="Transfer screenshot" className="max-h-56 rounded-xs border border-line object-contain" />
          <span className="mt-1 block text-[12px] font-medium text-ink-2 underline">Open the transfer screenshot</span>
        </a>
      ) : (
        <p className="mt-2 text-[12px] text-ink-3">No screenshot uploaded. Ask the customer on WhatsApp.</p>
      )}
    </div>
  );
}

function AcceptPanel({ order, deposit, shipsTo }: BostaCardProps) {
  const [pending, start] = useTransition();
  // A fast double click fires twice before the button re-renders as disabled.
  const busy = useRef(false);
  const run = (fn: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    start(async () => {
      try {
        await fn();
      } finally {
        busy.current = false;
      }
    });
  };
  const cod = Math.max(0, order.total - (deposit?.amount ?? 0));
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[12.5px] leading-relaxed text-ink-3">
        {shipsTo ? (
          <>
            Ships to <span className="font-medium text-ink-2">{shipsTo}</span>. Bosta collects <span dir="ltr">{formatCurrency(cod)}</span> on delivery.
          </>
        ) : (
          <>The customer&apos;s area wasn&apos;t picked from Bosta&apos;s list. We&apos;ll try to match it, or use the form below.</>
        )}
      </p>
      <Button
        className="w-full gap-2"
        disabled={pending}
        onClick={() => {
          const q = deposit ? `Deposit of ${formatCurrency(deposit.amount)} received? ` : "";
          if (busy.current || !confirm(`${q}Accept ${order.number} and send it to Bosta now? A courier will come to pick it up.`)) return;
          run(async () => {
            const r = await acceptAndShipAction(order.id);
            toast({ title: r.ok ? "Accepted and sent to Bosta" : "Couldn't send to Bosta", description: r.message, variant: r.ok ? "success" : "danger" });
          });
        }}
      >
        <CheckCircle2 className="h-4 w-4" /> {pending ? "Sending to Bosta…" : "Accept & ship"}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="min-h-11 gap-1.5 self-center text-danger"
        disabled={pending}
        onClick={() => {
          if (busy.current || !confirm(`Reject ${order.number}? It will be cancelled and its stock returned.`)) return;
          run(async () => {
            const r = await rejectOrderAction(order.id);
            toast({ title: r.ok ? "Order rejected" : "Couldn't reject", description: r.message, variant: r.ok ? "success" : "danger" });
          });
        }}
      >
        <XCircle className="h-3.5 w-3.5" /> Reject order
      </Button>
    </div>
  );
}

function Tracking({ orderId, shipment }: { orderId: string; shipment: Shipment }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-3 text-[13px]">
      <div className="flex items-center justify-between gap-3">
        <span className="text-ink-3">Tracking number</span>
        <span dir="ltr" className="font-semibold text-ink">{shipment.trackingNumber}</span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-ink-3">Status</span>
        <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${tone(shipment.stateCode)}`}>{shipment.stateLabel}</span>
      </div>
      {shipment.exceptionReason && shipment.stateCode === 47 && (
        <p className="rounded-sm bg-warning/10 px-3 py-2 text-[12.5px] text-warning">{shipment.exceptionReason}</p>
      )}
      <div className="flex items-center justify-between gap-3">
        <span className="text-ink-3">Cash to collect</span>
        <span className="text-ink">{formatCurrency(shipment.cod)}</span>
      </div>
      <p className="text-[12px] text-ink-3">Updated {formatDateTime(shipment.updatedAt)}</p>
      <div className="mt-1 flex flex-wrap gap-2">
        <Button asChild size="sm" variant="outline" className="min-h-11 gap-1.5">
          <a href={`/admin/orders/${orderId}/awb`} target="_blank" rel="noopener noreferrer">
            <FileText className="h-3.5 w-3.5" /> Print label
          </a>
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="min-h-11 gap-1.5"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await refreshBostaStatusAction(orderId);
              toast({ title: r.ok ? "Status updated" : "Couldn't update", description: r.message, variant: r.ok ? "success" : "danger" });
            })
          }
        >
          <RefreshCw className={`h-3.5 w-3.5 ${pending ? "animate-spin" : ""}`} /> Refresh
        </Button>
        <Button asChild size="sm" variant="ghost" className="min-h-11 gap-1.5">
          <a href="https://business.bosta.co/orders" target="_blank" rel="noopener noreferrer">
            Bosta dashboard <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </Button>
      </div>
    </div>
  );
}

function ShipForm({ order, deposit, cities, initialCityId, initialDistricts, initialDistrictId, customerArea }: BostaCardProps) {
  const [state, action, sending] = useActionState<ShipActionState, FormData>(createBostaShipmentAction, {});
  const [cityId, setCityId] = useState(initialCityId);
  const [districts, setDistricts] = useState(initialDistricts);
  const [districtId, setDistrictId] = useState(initialDistrictId);
  const [loading, startLoading] = useTransition();

  useEffect(() => {
    if (state.ok) toast({ title: "Sent to Bosta", description: state.message, variant: "success" });
  }, [state]);

  const city = cities.find((c) => c.id === cityId);

  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(`Send ${order.number} to Bosta? A courier will come to pick it up.`)) e.preventDefault();
      }}
      className="flex flex-col gap-3.5"
    >
      <p className="text-[12.5px] leading-relaxed text-ink-3">Bosta only accepts areas from its own list.</p>
      <input type="hidden" name="orderId" value={order.id} />
      <input type="hidden" name="cityName" value={city?.name ?? ""} />

      <div>
        <Label htmlFor="bosta-city">Governorate</Label>
        <select
          id="bosta-city"
          className={selectClass}
          value={cityId}
          onChange={(e) => {
            const id = e.target.value;
            setCityId(id);
            setDistrictId("");
            setDistricts([]);
            if (id) startLoading(async () => setDistricts(await bostaDistrictsAction(id)));
          }}
          required
        >
          <option value="">Choose…</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} — {c.nameAr}
            </option>
          ))}
        </select>
      </div>

      <div>
        <Label htmlFor="bosta-district">Area (Bosta district)</Label>
        <select
          id="bosta-district"
          name="districtId"
          className={selectClass}
          value={districtId}
          onChange={(e) => setDistrictId(e.target.value)}
          disabled={!cityId || loading}
          required
        >
          <option value="">{loading ? "Loading…" : "Choose…"}</option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} — {d.nameAr}
              {d.zone && d.zone !== d.name ? ` (${d.zone})` : ""}
            </option>
          ))}
        </select>
        {customerArea && <p className="mt-1.5 text-[12px] text-ink-3">Customer wrote: “{customerArea}”</p>}
      </div>

      <div>
        <Label htmlFor="bosta-line1">Street address</Label>
        <Input id="bosta-line1" name="firstLine" defaultValue={order.address} minLength={6} maxLength={200} required />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <Label htmlFor="bosta-building">Building</Label>
          <Input id="bosta-building" name="buildingNumber" maxLength={20} />
        </div>
        <div>
          <Label htmlFor="bosta-floor">Floor</Label>
          <Input id="bosta-floor" name="floor" maxLength={10} />
        </div>
        <div>
          <Label htmlFor="bosta-apt">Apt</Label>
          <Input id="bosta-apt" name="apartment" maxLength={10} />
        </div>
      </div>
      <div>
        <Label htmlFor="bosta-line2">Landmark (optional)</Label>
        <Input id="bosta-line2" name="secondLine" defaultValue={order.notes} maxLength={200} />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label htmlFor="bosta-cod">Cash to collect (EGP)</Label>
          <Input id="bosta-cod" name="cod" type="number" dir="ltr" min={0} max={30000} step="0.01" defaultValue={Math.max(0, order.total - (deposit?.amount ?? 0))} required />
        </div>
        <div>
          <Label htmlFor="bosta-items">Items</Label>
          <Input id="bosta-items" name="itemsCount" type="number" dir="ltr" min={1} max={500} defaultValue={order.itemsCount} required />
        </div>
      </div>
      <div>
        <Label htmlFor="bosta-size">Package size</Label>
        <select id="bosta-size" name="size" className={selectClass} defaultValue="SMALL">
          <option value="SMALL">Small</option>
          <option value="MEDIUM">Medium</option>
          <option value="LARGE">Large</option>
        </select>
      </div>
      <div>
        <Label htmlFor="bosta-desc">What&apos;s inside</Label>
        <Input id="bosta-desc" name="description" defaultValue={order.description} maxLength={300} />
      </div>
      <div>
        <Label htmlFor="bosta-notes">Note for the courier (optional)</Label>
        <Input id="bosta-notes" name="notes" maxLength={300} placeholder="e.g. Call before arriving" />
      </div>

      {state.ok === false && (
        <p role="alert" className="rounded-sm bg-danger/10 px-3 py-2 text-[13px] text-danger">
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={sending || !districtId} className="w-full gap-2">
        <Truck className="h-4 w-4" /> {sending ? "Sending to Bosta…" : "Send to Bosta"}
      </Button>
    </form>
  );
}
