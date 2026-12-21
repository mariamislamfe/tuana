import "server-only";
import type { Order } from "@/lib/types";
import { sendPush } from "./push";

const egp = (n: number) => `EGP ${Math.round(n).toLocaleString("en-US")}`;

/** "New order TU-123456 · EGP 1,133" / "Mariam · Monufia · 3 items · deposit EGP 284 (screenshot ✓)". */
export async function notifyNewOrder(order: Order) {
  const items = order.items.reduce((n, i) => n + i.quantity, 0);
  const governorate = order.shippingAddress.city.split(",").pop()?.trim() ?? "";
  const deposit = order.deposit
    ? `deposit ${egp(order.deposit.amount)} by ${order.deposit.method === "instapay" ? "InstaPay" : "wallet"}${order.deposit.proof ? " (screenshot ✓)" : ""}`
    : "cash on delivery";
  return sendPush({
    title: `New order ${order.number} · ${egp(order.total)}`,
    body: [order.customerName.split(" ")[0], governorate, `${items} item${items === 1 ? "" : "s"}`, deposit].filter(Boolean).join(" · "),
    url: `/admin/orders/${order.id}`,
    tag: `order-${order.id}`,
  });
}
