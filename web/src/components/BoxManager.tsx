"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "@/lib/auth";
import { backend, BackendError } from "@/lib/backend";
import { rupees } from "@/lib/format";
import { errorKey, L, ServesLabel, T, useFormatDay, useT, type DictKey } from "@/lib/i18n";
import { boxPayBy, boxTotal, type Subscription } from "@/lib/orders";
import type { Kit, Plan } from "@/lib/types";
import { KitPicker, priceFor } from "./KitPicker";
import { StatusBadge } from "./OrderBits";

function Manager({ kits, plans }: { kits: Kit[]; plans: Plan[] }) {
  const t = useT();
  const formatDay = useFormatDay();
  const [sub, setSub] = useState<Subscription | null | undefined>(undefined);
  const [editing, setEditing] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<DictKey | null>(null);
  const [error, setError] = useState<DictKey | null>(null);

  const load = useCallback(() => {
    backend.getSubscription().then(setSub, () => setError("err.NETWORK"));
  }, []);

  useEffect(() => {
    load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load]);

  async function run(action: () => Promise<void>, confirmKey?: DictKey) {
    if (confirmKey && !window.confirm(t(confirmKey))) return;
    setBusy(true);
    setError(null);
    setFlash(null);
    try {
      await action();
      setFlash("bxm.done");
      setEditing(null);
    } catch (e) {
      setError(errorKey(e instanceof BackendError ? e.code : "UNKNOWN"));
    }
    setBusy(false);
    load();
  }

  if (sub === undefined) return <div className="mt-6 h-64 animate-pulse rounded-2xl bg-cream-dark" />;
  if (sub === null) {
    return (
      <div className="mt-6 rounded-3xl bg-white p-6 text-center shadow-sm">
        <p className="text-5xl" aria-hidden="true">📦</p>
        <p className="mt-3 text-lg">
          <T k="bxm.none" />
        </p>
        <Link href="/student-box" className="mt-4 inline-block rounded-full bg-mirchi px-6 py-3 font-bold text-white">
          <T k="box.cta" /> →
        </Link>
      </div>
    );
  }

  const plan = plans.find((p) => p.slug === sub.planSlug);
  const boxKits = sub.kitSlugs.map((s) => kits.find((k) => k.slug === s)).filter((k): k is Kit => !!k);
  const subtotal = plan ? boxKits.reduce((n, k) => n + priceFor(k, plan), 0) : 0;
  const weekly = plan ? boxTotal(subtotal, plan.discountPct) : 0;
  const due = sub.orders.filter(
    (o) => sub.paymentMethod === "upi" && o.status === "placed" && o.paymentStatus !== "paid",
  );

  return (
    <div className="mt-6 space-y-4">
      {/* Summary */}
      <section className="rounded-3xl bg-masala p-5 text-cream">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xl font-extrabold">
              {plan ? <L v={plan.name} /> : sub.planSlug}
            </p>
            {plan && (
              <p className="text-sm text-cream/80">
                {plan.kitsPerWeek} <T k="bx.kitsweek" /> · <ServesLabel serves={plan.serves} />
              </p>
            )}
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              sub.status === "active" ? "bg-leaf text-white" : "bg-haldi text-masala"
            }`}
          >
            <T k={`bxm.status.${sub.status}`} />
          </span>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-cream/70"><T k="bxm.next" /></dt>
            <dd className="text-lg font-bold">{sub.status === "active" ? formatDay(sub.nextDeliveryOn) : "—"}</dd>
          </div>
          <div>
            <dt className="text-cream/70"><T k="bx.weekly" /></dt>
            <dd className="text-lg font-bold">{rupees(weekly)}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-cream/70"><T k="bxm.every" /></dt>
            <dd className="font-semibold">
              <T k={`day.${sub.deliveryDay}` as DictKey} /> · {sub.paymentMethod === "upi" ? "UPI" : <T k="co.cod" />}
            </dd>
          </div>
        </dl>
        {sub.status === "paused" && (
          <p className="mt-3 rounded-xl bg-cream/10 px-3 py-2 text-sm">
            <T k="bxm.paused.note" />
          </p>
        )}
      </section>

      {due.map((o) => (
        <Link
          key={o.id}
          href={`/orders/${o.id}`}
          className="block rounded-2xl border-2 border-mirchi bg-white p-4"
        >
          <p className="font-bold text-mirchi">⚠ <T k="bxm.due" /></p>
          <p className="text-sm">
            {formatDay(o.deliverOn!)} · <T k="bxm.payby" /> {formatDay(boxPayBy(o)!)}
          </p>
          <span className="mt-2 inline-block rounded-full bg-mirchi px-4 py-2 text-sm font-bold text-white">
            <T k="pay.now" /> {rupees(o.total)} →
          </span>
        </Link>
      ))}

      {(flash || error) && (
        <p
          role={error ? "alert" : "status"}
          className={`rounded-xl px-3 py-2 text-sm font-semibold ${error ? "bg-mirchi/10 text-mirchi" : "bg-leaf/10 text-leaf"}`}
        >
          <T k={(error ?? flash)!} />
        </p>
      )}

      {/* Kits */}
      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-extrabold"><T k="bxm.kits" /></h2>
          {!editing && (
            <button type="button" onClick={() => setEditing(sub.kitSlugs)} className="text-sm font-bold text-mirchi">
              ✎ <T k="bxm.change" />
            </button>
          )}
        </div>
        {editing && plan ? (
          <>
            <KitPicker kits={kits} plan={plan} picked={editing} onChange={setEditing} />
            <p className="mt-3 text-sm text-masala-soft"><T k="bxm.applies" /></p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-full border-2 border-masala/30 py-2 font-bold">
                <T k="bxm.keep" />
              </button>
              <button
                type="button"
                disabled={busy || editing.length !== plan.kitsPerWeek}
                onClick={() => run(() => backend.updateBoxKits(editing))}
                className="rounded-full bg-mirchi py-2 font-bold text-white disabled:opacity-50"
              >
                <T k="bxm.savekits" />
              </button>
            </div>
          </>
        ) : (
          <ul className="divide-y divide-cream-dark text-sm">
            {boxKits.map((k) => (
              <li key={k.slug} className="flex items-center gap-3 py-2">
                <span className="h-6 w-6 rounded-md" style={{ background: k.color }} aria-hidden="true" />
                <Link href={`/kits/${k.slug}`} className="flex-1 font-semibold hover:underline">
                  <L v={k.name} />
                </Link>
                {plan && <span className="text-masala-soft">{rupees(priceFor(k, plan))}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Actions */}
      <section className="grid gap-2 sm:grid-cols-3">
        {sub.status === "active" && (
          <button type="button" disabled={busy} onClick={() => run(() => backend.skipNextBox())} className="rounded-full border-2 border-masala py-3 font-bold disabled:opacity-50">
            ⏭ <T k="bxm.skip" />
          </button>
        )}
        {sub.status === "active" ? (
          <button type="button" disabled={busy} onClick={() => run(() => backend.pauseBox())} className="rounded-full border-2 border-masala py-3 font-bold disabled:opacity-50">
            ⏸ <T k="bxm.pause" />
          </button>
        ) : (
          <button type="button" disabled={busy} onClick={() => run(() => backend.resumeBox())} className="rounded-full bg-leaf py-3 font-bold text-white disabled:opacity-50">
            ▶ <T k="bxm.resume" />
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => backend.cancelBox(), "bxm.cancel.confirm")}
          className="rounded-full border-2 border-masala/20 py-3 font-bold text-masala-soft disabled:opacity-50"
        >
          <T k="bxm.cancel" />
        </button>
      </section>

      {backend.simulateNextWeek && sub.status === "active" && (
        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => backend.simulateNextWeek!())}
          className="w-full rounded-full border-2 border-dashed border-haldi bg-haldi-soft py-3 text-sm font-bold"
        >
          🧪 <T k="bxm.demo.next" />
        </button>
      )}

      {/* History */}
      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="mb-2 text-lg font-extrabold"><T k="bxm.history" /></h2>
        <ul className="divide-y divide-cream-dark">
          {sub.orders.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/${o.id}`} className="flex items-center justify-between gap-2 py-3 text-sm hover:bg-cream/50">
                <span>
                  <span className="font-bold">#{o.orderNo}</span> · {o.deliverOn ? formatDay(o.deliverOn) : ""}
                </span>
                <span className="flex items-center gap-2">
                  <StatusBadge status={o.status} />
                  <span className="font-semibold">{rupees(o.total)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function BoxManager(props: { kits: Kit[]; plans: Plan[] }) {
  return (
    <RequireAuth>
      <Manager {...props} />
    </RequireAuth>
  );
}
