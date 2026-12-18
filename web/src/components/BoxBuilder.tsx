"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { backend, BackendError } from "@/lib/backend";
import { rupees } from "@/lib/format";
import { errorKey, L, ServesLabel, T, useFormatDay, type DictKey } from "@/lib/i18n";
import { boxTotal, DELIVERY_DAYS, nextDeliveryDate, type PaymentMethod } from "@/lib/orders";
import type { Kit, Plan } from "@/lib/types";
import { usePayment } from "@/lib/usePayment";
import { track } from "@/lib/analytics";
import { PaymentPicker, useAddressPicker } from "./AddressPicker";
import { KitPicker, priceFor } from "./KitPicker";

type Draft = { plan: string; picked: string[]; day: number };
const DRAFT_KEY = "mk-box-draft";

function Step({ title, children }: { title: DictKey; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm">
      <h2 className="mb-3 text-lg font-extrabold">
        <T k={title} />
      </h2>
      {children}
    </section>
  );
}

/** Address, payment and the submit button: only rendered for signed-in users. */
function StartBox({ draft, plan, total }: { draft: Draft; plan: Plan; total: number }) {
  const router = useRouter();
  const { user } = useAuth();
  const { section: addressSection, resolve } = useAddressPicker();
  const { pay, sheet } = usePayment();
  const [payment, setPayment] = useState<PaymentMethod>(backend.upiEnabled ? "upi" : "cod");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ key: DictKey; detail?: string } | null>(null);
  const ready = draft.picked.length === plan.kitsPerWeek;

  async function start() {
    setError(null);
    const address = await resolve();
    if (!address) return setError({ key: "co.fix" });
    setBusy(true);
    try {
      const res = await backend.createSubscription({
        plan,
        kits: draft.picked,
        deliveryDay: draft.day,
        address,
        payment,
      });
      sessionStorage.removeItem(DRAFT_KEY);
      track("Box started", { plan: plan.slug, payment }, total);
      if (res.payment) await pay(res.orderId, res.payment, user!.phone);
      router.push(`/orders/${res.orderId}?placed=1`);
    } catch (e) {
      setError({ key: errorKey(e instanceof BackendError ? e.code : "UNKNOWN"), detail: e instanceof BackendError ? e.detail : undefined });
      setBusy(false);
    }
  }

  return (
    <>
      {addressSection}
      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="text-lg font-extrabold">
          💳 <T k="co.payment" />
        </h2>
        <PaymentPicker value={payment} onChange={setPayment} codAllowed codNote="bx.cod.sub" />
        {payment === "upi" && (
          <p className="mt-3 rounded-xl bg-haldi-soft px-3 py-2 text-sm">
            <T k="bx.upi.note" />
          </p>
        )}
      </section>
      {error && (
        <p role="alert" className="rounded-xl bg-mirchi/10 px-3 py-2 text-sm font-semibold text-mirchi">
          <T k={error.key} /> {error.detail}
        </p>
      )}
      <button
        type="button"
        onClick={start}
        disabled={busy || !ready}
        className="w-full rounded-full bg-mirchi py-4 text-lg font-bold text-white shadow-md hover:bg-mirchi-dark disabled:opacity-50"
      >
        {busy ? <T k="co.placing" /> : ready ? <><T k="bx.start" /> · {rupees(total)}</> : <T k="bx.pickmore" />}
      </button>
      {sheet}
    </>
  );
}

export function BoxBuilder({ kits, plans }: { kits: Kit[]; plans: Plan[] }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const formatDay = useFormatDay();
  const [draft, setDraft] = useState<Draft>({
    plan: plans.find((p) => p.slug === "student")?.slug ?? plans[0].slug,
    picked: [],
    day: DELIVERY_DAYS[0],
  });
  const [hasBox, setHasBox] = useState(false);
  // "today" comes from the visitor's browser, not from the build that prerendered this page
  const [today, setToday] = useState<Date | null>(null);

  // come back from login with the same choices
  useEffect(() => {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore after hydration
    if (raw) setDraft(JSON.parse(raw));
    setToday(new Date());
  }, []);

  useEffect(() => {
    if (user) backend.getSubscription().then((s) => setHasBox(!!s), () => {});
  }, [user]);

  const plan = plans.find((p) => p.slug === draft.plan) ?? plans[0];
  const picked = draft.picked.filter((slug) => kits.some((k) => k.slug === slug));
  const subtotal = picked.reduce((n, slug) => n + priceFor(kits.find((k) => k.slug === slug)!, plan), 0);
  const total = boxTotal(subtotal, plan.discountPct);
  const first = today ? nextDeliveryDate(draft.day, today) : null;

  function choosePlan(p: Plan) {
    setDraft((d) => ({ ...d, plan: p.slug, picked: d.picked.slice(0, p.kitsPerWeek) }));
  }

  function goLogin() {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    router.push("/login?next=/student-box");
  }

  if (hasBox) {
    return (
      <div className="rounded-3xl bg-white p-6 text-center shadow-sm">
        <p className="text-lg font-bold">
          <T k="bx.have" />
        </p>
        <Link href="/student-box/manage" className="mt-4 inline-block rounded-full bg-mirchi px-6 py-3 font-bold text-white">
          <T k="bx.manage" /> →
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Step title="bx.step1">
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup">
          {plans.map((p) => {
            const on = p.slug === plan.slug;
            return (
              <button
                key={p.slug}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => choosePlan(p)}
                className={`rounded-2xl border-2 p-4 text-left transition ${
                  on ? "border-mirchi bg-mirchi/5" : "border-cream-dark bg-white hover:border-masala/30"
                }`}
              >
                <span className="block font-extrabold">
                  <L v={p.name} />
                </span>
                <span className="block text-sm">
                  {p.kitsPerWeek} <T k="bx.kitsweek" />
                </span>
                <span className="block text-sm text-masala-soft">
                  <ServesLabel serves={p.serves} />
                </span>
                <span className="mt-2 inline-block rounded-md bg-leaf px-2 py-0.5 text-sm font-bold text-white">
                  {p.discountPct}% <T k="bx.save" />
                </span>
              </button>
            );
          })}
        </div>
      </Step>

      <Step title="bx.step2">
        <KitPicker kits={kits} plan={plan} picked={picked} onChange={(p) => setDraft((d) => ({ ...d, picked: p }))} />
      </Step>

      <Step title="bx.step3">
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {DELIVERY_DAYS.map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={draft.day === d}
              onClick={() => setDraft((x) => ({ ...x, day: d }))}
              className={`rounded-full border px-4 py-2 text-sm font-semibold ${
                draft.day === d ? "border-masala bg-masala text-cream" : "border-masala/20 bg-white"
              }`}
            >
              <T k={`day.${d}` as DictKey} />
            </button>
          ))}
        </div>
        <p className="mt-3 min-h-5 text-sm">
          {first && (
            <>
              📦 <T k="bx.first" />: <span className="font-bold">{formatDay(first)}</span>
            </>
          )}
        </p>
      </Step>

      <section className="rounded-3xl bg-masala p-5 text-cream" aria-live="polite">
        <p className="text-sm font-bold uppercase tracking-wider text-haldi">
          <L v={plan.name} /> · <T k="bx.weekly" />
        </p>
        <dl className="mt-2 space-y-1 text-sm">
          <div className="flex justify-between">
            <dt><T k="bx.kitsprice" /> ({picked.length}/{plan.kitsPerWeek})</dt>
            <dd>{rupees(subtotal)}</dd>
          </div>
          <div className="flex justify-between text-haldi">
            <dt><T k="bx.discount" /> ({plan.discountPct}%)</dt>
            <dd>−{rupees(subtotal - total)}</dd>
          </div>
          <div className="flex justify-between">
            <dt><T k="cart.delivery" /></dt>
            <dd className="font-bold"><T k="cart.free" /></dd>
          </div>
          <div className="flex justify-between border-t border-cream/20 pt-2 text-2xl font-extrabold">
            <dt><T k="bx.weekly" /></dt>
            <dd>{rupees(total)}</dd>
          </div>
        </dl>
      </section>

      <div className="space-y-5">
        <h2 className="px-1 text-lg font-extrabold">
          <T k="bx.step4" />
        </h2>
        {loading ? null : user ? (
          <StartBox draft={{ ...draft, picked }} plan={plan} total={total} />
        ) : (
          <button
            type="button"
            onClick={goLogin}
            className="w-full rounded-full bg-mirchi py-4 text-lg font-bold text-white shadow-md"
          >
            📱 <T k="bx.login" />
          </button>
        )}
      </div>
    </div>
  );
}
