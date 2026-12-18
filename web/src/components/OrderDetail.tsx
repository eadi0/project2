"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { RequireAuth, useAuth } from "@/lib/auth";
import { backend, BackendError } from "@/lib/backend";
import { rupees } from "@/lib/format";
import { errorKey, L, ServesLabel, T, useFormatDate, useFormatDay, useT, type DictKey } from "@/lib/i18n";
import { boxPayBy, canCancel, canPayNow, TRACK_STEPS, type Order } from "@/lib/orders";
import { usePayment } from "@/lib/usePayment";
import { PaymentBadge, StatusBadge, useReorder } from "./OrderBits";

function Timeline({ order }: { order: Order }) {
  const formatDate = useFormatDate();
  const at = (s: string) => order.events.findLast((e) => e.status === s)?.createdAt;

  if (order.status === "cancelled") {
    return (
      <ol className="space-y-3">
        {order.events.map((e, i) => (
          <li key={i} className="flex gap-3">
            <span className={`mt-1 h-3 w-3 rounded-full ${e.status === "cancelled" ? "bg-mirchi" : "bg-masala/30"}`} />
            <span>
              <span className="font-bold">
                <T k={`st.${e.status}`} />
              </span>
              <span className="block text-xs text-masala-soft">{formatDate(e.createdAt)}</span>
              {e.note && <span className="block text-xs text-mirchi">{e.note}</span>}
            </span>
          </li>
        ))}
      </ol>
    );
  }

  const current = TRACK_STEPS.indexOf(order.status);
  return (
    <ol className="relative">
      {TRACK_STEPS.map((s, i) => {
        const done = i <= current;
        const when = at(s);
        return (
          <li key={s} className="relative flex gap-4 pb-5 last:pb-0" aria-current={i === current ? "step" : undefined}>
            {i < TRACK_STEPS.length - 1 && (
              <span className={`absolute left-[11px] top-6 h-full w-0.5 ${i < current ? "bg-leaf" : "bg-cream-dark"}`} />
            )}
            <span
              className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                done ? "bg-leaf text-white" : "border-2 border-cream-dark bg-white"
              } ${i === current ? "ring-4 ring-leaf/20" : ""}`}
            >
              {done ? "✓" : ""}
            </span>
            <span className={done ? "" : "text-masala-soft"}>
              <span className={i === current ? "font-extrabold" : "font-semibold"}>
                <T k={`st.${s}`} />
              </span>
              {when && <span className="block text-xs text-masala-soft">{formatDate(when)}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Detail({ id }: { id: string }) {
  const justPlaced = useSearchParams().get("placed") === "1";
  const { user } = useAuth();
  const t = useT();
  const formatDate = useFormatDate();
  const formatDay = useFormatDay();
  const reorder = useReorder();
  const { pay, sheet } = usePayment();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DictKey | null>(null);

  const load = useCallback(() => {
    backend.getOrder(id).then(setOrder, () => setError("err.NETWORK"));
  }, [id]);

  useEffect(() => {
    load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load]);

  async function payNow() {
    setBusy(true);
    setError(null);
    try {
      const req = await backend.retryPayment(id);
      const outcome = await pay(id, req, user!.phone);
      if (outcome === "verify_pending") setError("err.PAYMENT_VERIFY_FAILED");
    } catch (e) {
      setError(errorKey(e instanceof BackendError ? e.code : "UNKNOWN"));
    }
    setBusy(false);
    load();
  }

  async function cancel() {
    if (!window.confirm(t("ord.cancel.confirm"))) return;
    setBusy(true);
    try {
      await backend.cancelOrder(id);
    } catch (e) {
      setError(errorKey(e instanceof BackendError ? e.code : "UNKNOWN"));
    }
    setBusy(false);
    load();
  }

  if (order === undefined) return <div className="mt-6 h-64 animate-pulse rounded-2xl bg-cream-dark" />;
  if (order === null) {
    return (
      <p className="mt-8 text-center">
        <T k="ord.notfound" />{" "}
        <Link href="/orders" className="font-bold text-mirchi underline">
          <T k="ord.title" />
        </Link>
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {justPlaced && order.status !== "cancelled" && (
        <div className="rounded-3xl bg-leaf p-5 text-white">
          <p className="text-2xl font-extrabold">
            <T k="ord.placed" />
          </p>
          <p className="text-sm text-white/90">
            <T k="ord.placed.sub" />
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold">
            <T k="ord.no" /> #{order.orderNo}
          </h1>
          <p className="text-sm text-masala-soft">{formatDate(order.createdAt)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {order.subscriptionId && order.deliverOn && (
        <Link href="/student-box/manage" className="flex items-center justify-between rounded-2xl bg-haldi-soft px-4 py-3 text-sm">
          <span>
            📦 <span className="font-bold"><T k="ord.box" /></span> · <T k="ord.deliveron" /> {formatDay(order.deliverOn)}
          </span>
          <span className="font-bold text-mirchi">→</span>
        </Link>
      )}

      {canPayNow(order) && (
        <div className="rounded-2xl border-2 border-mirchi bg-white p-4">
          <p className="text-sm font-semibold text-mirchi">
            ⚠{" "}
            {order.subscriptionId ? (
              <>
                <T k="bxm.due" /> · <T k="bxm.payby" /> {formatDay(boxPayBy(order)!)}
              </>
            ) : (
              <T k="pay.pending" />
            )}
          </p>
          <button
            type="button"
            onClick={payNow}
            disabled={busy}
            className="mt-3 w-full rounded-full bg-mirchi py-3 font-bold text-white disabled:opacity-60"
          >
            <T k="pay.now" /> {rupees(order.total)}
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-mirchi/10 px-3 py-2 text-sm font-semibold text-mirchi">
          <T k={error} />
        </p>
      )}

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-extrabold">🚚 <T k="ord.track" /></h2>
          <button type="button" onClick={load} className="text-sm font-bold text-mirchi">
            ↻ <T k="ord.refresh" />
          </button>
        </div>
        <Timeline order={order} />
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-extrabold">
          <T k="ord.items" />
        </h2>
        <ul className="mt-2 divide-y divide-cream-dark text-sm">
          {order.items.map((i) => (
            <li key={`${i.slug}-${i.serves}`} className="flex justify-between gap-2 py-2">
              <span>
                <Link href={`/kits/${i.slug}`} className="font-semibold hover:underline">
                  <L v={i.name} />
                </Link>{" "}
                × {i.qty}
                <span className="block text-xs text-masala-soft">
                  <ServesLabel serves={i.serves} />
                </span>
              </span>
              <span>{rupees(i.unitPrice * i.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-2 space-y-1 border-t border-cream-dark pt-2 text-sm">
          <div className="flex justify-between">
            <dt><T k="cart.subtotal" /></dt>
            <dd>{rupees(order.subtotal)}</dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-leaf">
              <dt><T k="bx.discount" /></dt>
              <dd>−{rupees(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt><T k="cart.delivery" /></dt>
            <dd>{order.deliveryFee === 0 ? <T k="cart.free" /> : rupees(order.deliveryFee)}</dd>
          </div>
          <div className="flex justify-between text-base font-extrabold">
            <dt><T k="cart.total" /></dt>
            <dd>{rupees(order.total)}</dd>
          </div>
        </dl>
        <div className="mt-2 text-right">
          <PaymentBadge order={order} />
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 text-sm shadow-sm">
        <h2 className="font-extrabold">
          📍 <T k="ord.deliverto" />
        </h2>
        <p className="mt-1">
          {order.address.name && (
            <>
              <span className="font-semibold">{order.address.name}</span>, +91 {order.address.phone}
              <br />
              {order.address.line1}
              {order.address.line2 ? `, ${order.address.line2}` : ""},{" "}
            </>
          )}
          {order.address.city} {order.address.pincode}
        </p>
      </section>

      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => reorder(order)}
          className="rounded-full bg-mirchi py-3 font-bold text-white"
        >
          ↻ <T k="ord.reorder" />
        </button>
        {canCancel(order) && (
          <button
            type="button"
            onClick={cancel}
            disabled={busy}
            className="rounded-full border-2 border-masala/30 py-3 font-bold text-masala-soft disabled:opacity-60"
          >
            <T k="ord.cancel" />
          </button>
        )}
      </div>
      {sheet}
    </div>
  );
}

export function OrderDetail({ id }: { id: string }) {
  return (
    <RequireAuth>
      <Detail id={id} />
    </RequireAuth>
  );
}
