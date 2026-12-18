"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { RequireAuth, useAuth } from "@/lib/auth";
import { backend, BackendError } from "@/lib/backend";
import { priceCart, useCart } from "@/lib/cart";
import { rupees } from "@/lib/format";
import { errorKey, L, ServesLabel, T, useLang, type DictKey } from "@/lib/i18n";
import { COD_LIMIT, type PaymentMethod } from "@/lib/orders";
import type { Kit } from "@/lib/types";
import { usePayment } from "@/lib/usePayment";
import { track } from "@/lib/analytics";
import { PaymentPicker, useAddressPicker } from "./AddressPicker";

function Checkout({ kits }: { kits: Kit[] }) {
  const router = useRouter();
  const { user } = useAuth();
  const { lang } = useLang();
  const { lines, ready, clear } = useCart();
  const { pay, sheet } = usePayment();

  const { section: addressSection, resolve: resolveAddress } = useAddressPicker();
  const [payment, setPayment] = useState<PaymentMethod>(backend.upiEnabled ? "upi" : "cod");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ key: DictKey; detail?: string } | null>(null);

  // frozen once the order is placed: the cart is emptied while the payment sheet is still open
  const [frozen, setFrozen] = useState<ReturnType<typeof priceCart> | null>(null);
  const priced = frozen ?? priceCart(lines, kits);
  const { rows, subtotal, delivery, total } = priced;
  const codAllowed = total <= COD_LIMIT;
  const method: PaymentMethod = payment === "cod" && !codAllowed ? "upi" : payment;

  if (!ready) return null;
  if (rows.length === 0) {
    return (
      <p className="mt-8 text-center">
        <T k="cart.empty" />{" "}
        <Link href="/kits" className="font-bold text-mirchi underline">
          <T k="best.all" />
        </Link>
      </p>
    );
  }

  async function placeOrder() {
    setError(null);
    const address = await resolveAddress();
    if (!address) return setError({ key: "co.fix" });

    setBusy(true);
    try {
      const res = await backend.placeOrder({
        items: rows.map(({ slug, serves, qty }) => ({ slug, serves, qty })),
        address,
        payment: method,
      });
      // the order exists from here on, even if paying fails: it can be paid from the order page
      setFrozen(priced);
      track("Purchase", { payment: method, kits: rows.length }, total);
      clear();
      if (res.payment) await pay(res.orderId, res.payment, user!.phone);
      router.push(`/orders/${res.orderId}?placed=1`);
    } catch (e) {
      const code = e instanceof BackendError ? e.code : "UNKNOWN";
      setError({ key: errorKey(code), detail: e instanceof BackendError ? e.detail : undefined });
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 grid gap-6 md:grid-cols-[3fr_2fr]">
      <div className="space-y-6">
        {addressSection}
        <section className="rounded-3xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-extrabold">
            💳 <T k="co.payment" />
          </h2>
          <PaymentPicker value={method} onChange={setPayment} codAllowed={codAllowed} />
        </section>
      </div>

      {/* Summary */}
      <aside className="h-fit rounded-3xl bg-white p-5 shadow-sm md:sticky md:top-20">
        <h2 className="text-lg font-extrabold">
          <T k="co.summary" />
        </h2>
        <ul className="mt-3 space-y-2 text-sm">
          {rows.map((r) => (
            <li key={`${r.slug}-${r.serves}`} className="flex justify-between gap-2">
              <span>
                <L v={r.kit.name} /> × {r.qty}
                <span className="block text-xs text-masala-soft">
                  <ServesLabel serves={r.serves} />
                </span>
              </span>
              <span className="font-semibold">{rupees(r.price * r.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-cream-dark pt-3 text-sm">
          <div className="flex justify-between">
            <dt>
              <T k="cart.subtotal" />
            </dt>
            <dd>{rupees(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>
              <T k="cart.delivery" />
            </dt>
            <dd className={delivery === 0 ? "font-bold text-leaf" : ""}>
              {delivery === 0 ? <T k="cart.free" /> : rupees(delivery)}
            </dd>
          </div>
          <div className="flex justify-between pt-1 text-lg font-extrabold">
            <dt>
              <T k="cart.total" />
            </dt>
            <dd>{rupees(total)}</dd>
          </div>
        </dl>

        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-mirchi/10 px-3 py-2 text-sm font-semibold text-mirchi">
            <T k={error.key} /> {error.detail}
          </p>
        )}

        <button
          type="button"
          onClick={placeOrder}
          disabled={busy}
          className="mt-4 w-full rounded-full bg-mirchi py-4 text-lg font-bold text-white shadow-md hover:bg-mirchi-dark disabled:opacity-60"
        >
          {busy ? (
            <T k="co.placing" />
          ) : method === "upi" ? (
            <>
              <T k="co.pay" /> {rupees(total)}
            </>
          ) : (
            <T k="co.place" />
          )}
        </button>
        {backend.mode === "demo" && (
          <p className="mt-2 text-center text-xs text-masala-soft">
            🧪 {lang === "hi" ? "डेमो मोड" : "Demo mode"}
          </p>
        )}
      </aside>
      {sheet}
    </div>
  );
}

export function CheckoutView({ kits }: { kits: Kit[] }) {
  return (
    <RequireAuth>
      <Checkout kits={kits} />
    </RequireAuth>
  );
}
