"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { adminBackend, ORDER_FLOW, type OrderFilter } from "@/lib/admin";
import { rupees } from "@/lib/format";
import { L, ServesLabel, useFormatDate, useFormatDay } from "@/lib/i18n";
import type { Order, OrderStatus } from "@/lib/orders";
import { PaymentBadge, StatusBadge } from "../OrderBits";
import { adminError, btn, Card, ErrorNote, inputCls, Skeleton, useAction } from "./ui";

const FILTERS: { key: OrderFilter; label: string }[] = [
  { key: "todo", label: "To do" },
  { key: "placed", label: "New" },
  { key: "confirmed", label: "To pack" },
  { key: "packed", label: "Packed" },
  { key: "on_the_way", label: "On the way" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
  { key: "all", label: "All" },
];

const NEXT_LABEL: Partial<Record<OrderStatus, string>> = {
  confirmed: "Confirm order",
  packed: "Mark packed",
  shipped: "Mark shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Mark delivered",
};
const STATUS_NAME: Record<OrderStatus, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

function OrderCard({ order, onChange }: { order: Order; onChange: () => void }) {
  const formatDate = useFormatDate();
  const formatDay = useFormatDay();
  const { busy, error, run } = useAction();
  const [note, setNote] = useState("");
  const [jump, setJump] = useState<OrderStatus | "">("");

  const closed = order.status === "delivered" || order.status === "cancelled";
  const unpaidUpi = order.paymentMethod === "upi" && order.paymentStatus !== "paid";
  const later = ORDER_FLOW.slice(ORDER_FLOW.indexOf(order.status) + 1);
  const next = later[0];

  async function move(status: OrderStatus) {
    if (status === "cancelled") {
      const msg =
        order.paymentStatus === "paid"
          ? `Cancel #${order.orderNo}? It's paid: refund ${rupees(order.total)} in the Razorpay dashboard afterwards.`
          : `Cancel #${order.orderNo}? Its packets go back into stock.`;
      if (!window.confirm(msg)) return;
    }
    if (await run(() => adminBackend.setOrderStatus(order.id, status, note))) {
      setNote("");
      setJump("");
      onChange();
    }
  }

  const a = order.address;
  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-lg font-extrabold">
            #{order.orderNo} <span className="text-base font-bold">{rupees(order.total)}</span>
          </p>
          <p className="text-xs text-masala-soft">{formatDate(order.createdAt)}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <StatusBadge status={order.status} />
          <PaymentBadge order={order} />
        </div>
      </div>

      {order.subscriptionId && order.deliverOn && (
        <p className="rounded-xl bg-haldi-soft px-3 py-1.5 text-sm font-semibold">
          🎒 Student box · deliver on {formatDay(order.deliverOn)}
        </p>
      )}

      {a.name ? (
        <div className="text-sm">
          <p className="font-bold">
            {a.name} ·{" "}
            <a href={`tel:+91${a.phone}`} className="text-mirchi underline">
              {a.phone}
            </a>
          </p>
          <p className="text-masala-soft">
            {a.label ? `${a.label}: ` : ""}
            {a.line1}
            {a.line2 ? `, ${a.line2}` : ""}, {a.city} {a.pincode}
          </p>
        </div>
      ) : (
        <p className="text-sm text-masala-soft">
          Deleted account · {a.city} {a.pincode}
        </p>
      )}

      <ul className="rounded-xl bg-cream px-3 py-2 text-sm">
        {order.items.map((i) => (
          <li key={`${i.slug}-${i.serves}`} className="flex justify-between py-0.5">
            <span>
              <span className="font-semibold"><L v={i.name} /></span> · <ServesLabel serves={i.serves} />
            </span>
            <span className="font-bold">× {i.qty}</span>
          </li>
        ))}
      </ul>

      {order.events.some((e) => e.note) && (
        <ul className="text-xs text-masala-soft">
          {order.events
            .filter((e) => e.note)
            .map((e, i) => (
              <li key={i}>
                📝 {STATUS_NAME[e.status]}: {e.note}
              </li>
            ))}
        </ul>
      )}

      <ErrorNote text={error} />

      {!closed && unpaidUpi && (
        <p className="text-sm font-semibold text-mirchi">Waiting for UPI payment. It&apos;s cancelled automatically if not paid.</p>
      )}

      {!closed && (
        <div className="space-y-2">
          {!unpaidUpi && (
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Note for this step (optional), e.g. rider name"
              maxLength={200}
              className={inputCls + " text-sm"}
              aria-label={`Note for order ${order.orderNo}`}
            />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {!unpaidUpi && next && (
              <button type="button" disabled={busy} onClick={() => move(next)} className={btn.primary}>
                {NEXT_LABEL[next]} →
              </button>
            )}
            {!unpaidUpi && later.length > 1 && (
              <span className="flex items-center gap-1">
                <select
                  value={jump}
                  onChange={(e) => setJump(e.target.value as OrderStatus)}
                  className="rounded-full border-2 border-masala/20 bg-white px-3 py-1.5 text-sm"
                  aria-label={`Jump order ${order.orderNo} to`}
                >
                  <option value="">Jump to…</option>
                  {later.slice(1).map((s) => (
                    <option key={s} value={s}>
                      {STATUS_NAME[s]}
                    </option>
                  ))}
                </select>
                {jump && (
                  <button type="button" disabled={busy} onClick={() => move(jump)} className={btn.dark}>
                    Save
                  </button>
                )}
              </span>
            )}
            <button type="button" disabled={busy} onClick={() => move("cancelled")} className={btn.ghost + " ml-auto"}>
              Cancel order
            </button>
          </div>
        </div>
      )}

      {order.status === "cancelled" && order.paymentStatus === "paid" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-mirchi/10 px-3 py-2">
          <p className="text-sm font-semibold text-mirchi">Refund {rupees(order.total)} in Razorpay, then mark it here.</p>
          <button
            type="button"
            disabled={busy}
            onClick={async () => (await run(() => adminBackend.markRefunded(order.id))) && onChange()}
            className={btn.dark}
          >
            Mark refunded
          </button>
        </div>
      )}
    </Card>
  );
}

export function AdminOrders() {
  const params = useSearchParams();
  const router = useRouter();
  const initial = params.get("filter");
  const filter: OrderFilter = FILTERS.some((f) => f.key === initial) ? (initial as OrderFilter) : "todo";
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    adminBackend.listOrders(filter, query).then(
      (o) => {
        setOrders(o);
        setError(null);
      },
      (e) => setError(adminError(e)),
    );
  }, [filter, query]);

  useEffect(() => {
    load();
    const id = setInterval(load, 30_000); // new orders show up without a refresh
    return () => clearInterval(id);
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Order filter">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            role="tab"
            aria-selected={filter === f.key}
            onClick={() => {
              setOrders(null);
              router.replace(`/admin/orders?filter=${f.key}`);
            }}
            className={`shrink-0 rounded-full border-2 px-3 py-1.5 text-sm font-bold ${
              filter === f.key ? "border-mirchi bg-mirchi text-white" : "border-cream-dark bg-white"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(search.trim());
        }}
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          inputMode="numeric"
          placeholder="Order no. or 10-digit phone"
          className={inputCls}
          aria-label="Search orders"
        />
        <button type="submit" className={btn.dark}>
          Search
        </button>
        {query && (
          <button
            type="button"
            className={btn.ghost}
            onClick={() => {
              setSearch("");
              setQuery("");
            }}
          >
            Clear
          </button>
        )}
      </form>

      <ErrorNote text={error} />
      {!orders ? (
        <Skeleton />
      ) : orders.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-masala-soft">No orders here.</p>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {orders.map((o) => (
            <OrderCard key={o.id} order={o} onChange={load} />
          ))}
        </div>
      )}
    </div>
  );
}
