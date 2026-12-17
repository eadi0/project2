"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RequireAuth, useAuth } from "@/lib/auth";
import { backend, BackendError } from "@/lib/backend";
import { priceCart, useCart } from "@/lib/cart";
import { rupees } from "@/lib/format";
import { errorKey, L, ServesLabel, T, useLang, type DictKey } from "@/lib/i18n";
import { COD_LIMIT, validateAddress, type Address, type PaymentMethod } from "@/lib/orders";
import type { Kit } from "@/lib/types";
import { usePayment } from "@/lib/usePayment";

const LABELS: Address["label"][] = ["Hostel", "PG", "Home"];

function emptyAddress(phone: string): Address {
  return { label: "Hostel", name: "", phone, line1: "", line2: "", city: "", pincode: "" };
}

function Field(props: {
  id: keyof Address;
  label: DictKey;
  value: string;
  onChange: (v: string) => void;
  invalid: boolean;
  inputMode?: "numeric" | "text";
  maxLength?: number;
  autoComplete?: string;
  className?: string;
}) {
  return (
    <div className={props.className}>
      <label htmlFor={`addr-${props.id}`} className="text-sm font-semibold">
        <T k={props.label} />
      </label>
      <input
        id={`addr-${props.id}`}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        inputMode={props.inputMode}
        maxLength={props.maxLength}
        autoComplete={props.autoComplete}
        aria-invalid={props.invalid}
        className={`mt-1 w-full rounded-xl border-2 px-3 py-2.5 outline-none focus:border-mirchi ${
          props.invalid ? "border-mirchi bg-mirchi/5" : "border-cream-dark"
        }`}
      />
    </div>
  );
}

function Checkout({ kits }: { kits: Kit[] }) {
  const router = useRouter();
  const { user } = useAuth();
  const { lang } = useLang();
  const { lines, ready, clear } = useCart();
  const { pay, sheet } = usePayment();

  const [saved, setSaved] = useState<Address[] | null>(null);
  const [selected, setSelected] = useState<string>("new");
  const [form, setForm] = useState<Address>(() => emptyAddress(user?.phone ?? ""));
  const [saveForLater, setSaveForLater] = useState(true);
  const [invalid, setInvalid] = useState<(keyof Address)[]>([]);
  const [payment, setPayment] = useState<PaymentMethod>(backend.upiEnabled ? "upi" : "cod");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ key: DictKey; detail?: string } | null>(null);

  useEffect(() => {
    backend
      .listAddresses()
      .then((list) => {
        setSaved(list);
        if (list[0]?.id) setSelected(list[0].id);
      })
      .catch(() => setSaved([]));
  }, []);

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

  const set = (k: keyof Address) => (v: string) => {
    const clean = k === "phone" || k === "pincode" ? v.replace(/\D/g, "") : v;
    setForm((f) => ({ ...f, [k]: clean }));
    setInvalid((bad) => bad.filter((b) => b !== k));
  };

  async function placeOrder() {
    setError(null);
    let address = selected === "new" ? form : saved?.find((a) => a.id === selected);
    if (!address) return;
    if (selected === "new") {
      const bad = validateAddress(form);
      if (bad.length) {
        setInvalid(bad);
        setError({ key: "co.fix" });
        document.getElementById(`addr-${bad[0]}`)?.focus();
        return;
      }
      if (saveForLater) {
        const stored = await backend.saveAddress(form).catch(() => null);
        if (stored?.id) {
          // select it, so a retry after an error doesn't save it twice
          setSaved((list) => [stored, ...(list ?? [])]);
          setSelected(stored.id);
          address = stored;
        }
      }
    }

    setBusy(true);
    try {
      const res = await backend.placeOrder({
        items: rows.map(({ slug, serves, qty }) => ({ slug, serves, qty })),
        address,
        payment: method,
      });
      // the order exists from here on, even if paying fails: it can be paid from the order page
      setFrozen(priced);
      clear();
      if (res.payment) await pay(res.orderId, res.payment, user!.phone);
      router.push(`/orders/${res.orderId}?placed=1`);
    } catch (e) {
      const code = e instanceof BackendError ? e.code : "UNKNOWN";
      setError({ key: errorKey(code), detail: e instanceof BackendError ? e.detail : undefined });
      setBusy(false);
    }
  }

  const radio = (active: boolean) =>
    `flex cursor-pointer gap-3 rounded-2xl border-2 p-4 transition ${
      active ? "border-mirchi bg-mirchi/5" : "border-cream-dark bg-white"
    }`;

  return (
    <div className="mt-6 grid gap-6 md:grid-cols-[3fr_2fr]">
      <div className="space-y-6">
        {/* Address */}
        <section className="rounded-3xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-extrabold">
            📍 <T k="co.address" />
          </h2>
          <div className="mt-3 space-y-2" role="radiogroup">
            {saved?.map((a) => (
              <label key={a.id} className={radio(selected === a.id)}>
                <input
                  type="radio"
                  name="address"
                  checked={selected === a.id}
                  onChange={() => setSelected(a.id!)}
                  className="mt-1 accent-mirchi"
                />
                <span className="text-sm">
                  <span className="font-bold">
                    {a.name} · <T k={`co.label.${a.label}`} />
                  </span>
                  <br />
                  {a.line1}
                  {a.line2 ? `, ${a.line2}` : ""}, {a.city} {a.pincode}
                  <br />
                  +91 {a.phone}
                </span>
              </label>
            ))}
            {saved && saved.length > 0 && (
              <label className={radio(selected === "new")}>
                <input
                  type="radio"
                  name="address"
                  checked={selected === "new"}
                  onChange={() => setSelected("new")}
                  className="accent-mirchi"
                />
                <span className="font-bold text-mirchi">
                  <T k="co.newaddr" />
                </span>
              </label>
            )}
          </div>

          {selected === "new" && (
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="col-span-2 flex gap-2" role="group">
                {LABELS.map((l) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={form.label === l}
                    onClick={() => setForm((f) => ({ ...f, label: l }))}
                    className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
                      form.label === l ? "border-masala bg-masala text-cream" : "border-masala/20"
                    }`}
                  >
                    <T k={`co.label.${l}`} />
                  </button>
                ))}
              </div>
              <Field id="name" label="co.name" value={form.name} onChange={set("name")} invalid={invalid.includes("name")} autoComplete="name" className="col-span-2" />
              <Field id="phone" label="co.phone" value={form.phone} onChange={set("phone")} invalid={invalid.includes("phone")} inputMode="numeric" maxLength={10} autoComplete="tel-national" className="col-span-2" />
              <Field id="line1" label="co.line1" value={form.line1} onChange={set("line1")} invalid={invalid.includes("line1")} autoComplete="address-line1" className="col-span-2" />
              <Field id="line2" label="co.line2" value={form.line2 ?? ""} onChange={set("line2")} invalid={false} autoComplete="address-line2" className="col-span-2" />
              <Field id="city" label="co.city" value={form.city} onChange={set("city")} invalid={invalid.includes("city")} autoComplete="address-level2" />
              <Field id="pincode" label="co.pincode" value={form.pincode} onChange={set("pincode")} invalid={invalid.includes("pincode")} inputMode="numeric" maxLength={6} autoComplete="postal-code" />
              <label className="col-span-2 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={saveForLater} onChange={(e) => setSaveForLater(e.target.checked)} className="accent-mirchi" />
                <T k="co.save" />
              </label>
            </div>
          )}
        </section>

        {/* Payment */}
        <section className="rounded-3xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-extrabold">
            💳 <T k="co.payment" />
          </h2>
          <div className="mt-3 space-y-2" role="radiogroup">
            <label className={`${radio(method === "upi")} ${backend.upiEnabled ? "" : "pointer-events-none opacity-50"}`}>
              <input
                type="radio"
                name="payment"
                checked={method === "upi"}
                disabled={!backend.upiEnabled}
                onChange={() => setPayment("upi")}
                className="mt-1 accent-mirchi"
              />
              <span>
                <span className="block font-bold">
                  <T k="co.upi" />
                </span>
                <span className="block text-sm text-masala-soft">
                  <T k={backend.upiEnabled ? "co.upi.sub" : "co.upi.off"} />
                </span>
              </span>
            </label>
            <label className={`${radio(method === "cod")} ${codAllowed ? "" : "pointer-events-none opacity-50"}`}>
              <input
                type="radio"
                name="payment"
                checked={method === "cod"}
                disabled={!codAllowed}
                onChange={() => setPayment("cod")}
                className="mt-1 accent-mirchi"
              />
              <span>
                <span className="block font-bold">
                  <T k="co.cod" />
                </span>
                <span className="block text-sm text-masala-soft">
                  <T k={codAllowed ? "co.cod.sub" : "co.cod.limit"} />
                </span>
              </span>
            </label>
          </div>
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
