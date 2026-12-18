"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RequireAuth, useAuth } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { rupees } from "@/lib/format";
import { T, useFormatDate, useLang } from "@/lib/i18n";
import type { Order } from "@/lib/orders";
import { PaymentBadge, StatusBadge, useReorder } from "./OrderBits";

function Orders() {
  const { user } = useAuth();
  const { lang } = useLang();
  const formatDate = useFormatDate();
  const reorder = useReorder();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    backend.listOrders().then(setOrders, () => setFailed(true));
  }, []);

  return (
    <>
      <div className="mt-1 flex items-center justify-between text-sm text-masala-soft">
        <span>+91 {user?.phone}</span>
        <button type="button" onClick={() => backend.signOut()} className="font-bold text-mirchi underline">
          <T k="auth.logout" />
        </button>
      </div>

      {failed && (
        <p role="alert" className="mt-6 text-mirchi">
          <T k="err.NETWORK" />
        </p>
      )}
      {!orders && !failed && <div className="mt-6 h-40 animate-pulse rounded-2xl bg-cream-dark" />}
      {orders?.length === 0 && (
        <div className="mt-10 text-center">
          <p className="text-5xl" aria-hidden="true">
            🧾
          </p>
          <p className="mt-3 text-lg">
            <T k="ord.empty" />
          </p>
          <Link href="/kits" className="mt-4 inline-block rounded-full bg-mirchi px-6 py-3 font-bold text-white">
            <T k="hero.cta" /> →
          </Link>
        </div>
      )}

      <ul className="mt-6 space-y-3">
        {orders?.map((o) => (
          <li key={o.id} className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-extrabold">
                  <T k="ord.no" /> #{o.orderNo}
                </p>
                <p className="text-xs text-masala-soft">{formatDate(o.createdAt)}</p>
              </div>
              <StatusBadge status={o.status} />
            </div>
            <p className="mt-2 line-clamp-2 text-sm">
              {o.items.map((i) => `${i.name[lang]} ×${i.qty}`).join(", ")}
            </p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-lg font-extrabold">{rupees(o.total)}</span>
              <PaymentBadge order={o} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link
                href={`/orders/${o.id}`}
                className="rounded-full border-2 border-masala py-2 text-center text-sm font-bold"
              >
                <T k="ord.track" />
              </Link>
              <button
                type="button"
                onClick={() => reorder(o)}
                className="rounded-full bg-mirchi py-2 text-sm font-bold text-white"
              >
                ↻ <T k="ord.reorder" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {orders && (
        <p className="mt-10 text-center text-sm">
          <Link href="/account/delete" className="text-masala-soft underline">
            <T k="del.title" />
          </Link>
        </p>
      )}
    </>
  );
}

export function OrdersView() {
  return (
    <RequireAuth>
      <Orders />
    </RequireAuth>
  );
}
