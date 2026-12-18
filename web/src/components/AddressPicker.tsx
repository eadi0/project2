"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { T, type DictKey } from "@/lib/i18n";
import { validateAddress, type Address, type PaymentMethod } from "@/lib/orders";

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

export const radioCard = (active: boolean) =>
  `flex cursor-pointer gap-3 rounded-2xl border-2 p-4 transition ${
    active ? "border-mirchi bg-mirchi/5" : "border-cream-dark bg-white"
  }`;

/**
 * Saved addresses + new-address form, shared by checkout and the student box.
 * `resolve()` validates (focusing the first bad field), saves a new address if asked,
 * and returns the address to use, or null.
 */
export function useAddressPicker() {
  const { user } = useAuth();
  const [saved, setSaved] = useState<Address[] | null>(null);
  const [selected, setSelected] = useState<string>("new");
  const [form, setForm] = useState<Address>(() => emptyAddress(user?.phone ?? ""));
  const [saveForLater, setSaveForLater] = useState(true);
  const [invalid, setInvalid] = useState<(keyof Address)[]>([]);

  useEffect(() => {
    backend
      .listAddresses()
      .then((list) => {
        setSaved(list);
        if (list[0]?.id) setSelected(list[0].id);
      })
      .catch(() => setSaved([]));
  }, []);

  const set = (k: keyof Address) => (v: string) => {
    const clean = k === "phone" || k === "pincode" ? v.replace(/\D/g, "") : v;
    setForm((f) => ({ ...f, [k]: clean }));
    setInvalid((bad) => bad.filter((b) => b !== k));
  };

  async function resolve(): Promise<Address | null> {
    if (selected !== "new") return saved?.find((a) => a.id === selected) ?? null;
    const bad = validateAddress(form);
    if (bad.length) {
      setInvalid(bad);
      document.getElementById(`addr-${bad[0]}`)?.focus();
      return null;
    }
    if (!saveForLater) return form;
    const stored = await backend.saveAddress(form).catch(() => null);
    if (!stored?.id) return form;
    // select it, so a retry after an error doesn't save it twice
    setSaved((list) => [stored, ...(list ?? [])]);
    setSelected(stored.id);
    return stored;
  }

  const radio = radioCard;
  const section = (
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
  );

  return { section, resolve };
}

/** UPI (Razorpay) or cash on delivery. */
export function PaymentPicker(props: {
  value: PaymentMethod;
  onChange: (m: PaymentMethod) => void;
  codAllowed: boolean;
  codNote?: DictKey;
}) {
  const method = props.value;
  const codAllowed = props.codAllowed;
  const setPayment = props.onChange;
  const radio = radioCard;
  return (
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
              <T k={codAllowed ? (props.codNote ?? "co.cod.sub") : "co.cod.limit"} />
            </span>
          </span>
        </label>
      </div>
    </section>
  );
}
