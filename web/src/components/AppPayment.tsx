"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { rupees } from "@/lib/format";
import { T } from "@/lib/i18n";
import { loadRazorpay } from "@/lib/usePayment";
import type { RazorpaySuccess } from "@/lib/orders";

// only our own app can be sent back to (no open redirect); exp:// is Expo Go while developing
const RETURN_OK = /^(masalakit|exp|exps):\/\/[\w\-./:@%]*$/;

type Stage = "opening" | "open" | "verifying" | "done" | "error";

/**
 * The app creates the Razorpay order (/api/orders or /api/payments/retry) and opens
 * /pay?o=<razorpay order id>&return=masalakit://pay. We run Razorpay Checkout,
 * verify the signature, then send the result back to the app.
 */
export function AppPayment() {
  const params = useSearchParams();
  const order = params.get("o") ?? "";
  const back = params.get("return") ?? "";
  const amount = Number(params.get("a")) || 0;
  const contact = (params.get("c") ?? "").replace(/\D/g, "").slice(-10);
  const valid = /^order_[A-Za-z0-9]{6,40}$/.test(order) && RETURN_OK.test(back);
  const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const [stage, setStage] = useState<Stage>("opening");
  const started = useRef(false);

  const finish = useCallback(
    (status: "paid" | "dismissed" | "failed" | "pending") => {
      setStage("done");
      // an app link (masalakit://), not a Next.js page
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = `${back}${back.includes("?") ? "&" : "?"}status=${status}`;
    },
    [back],
  );

  const open = useCallback(async () => {
    if (!valid || !key) return;
    try {
      const Razorpay = await loadRazorpay();
      setStage("open");
      new Razorpay({
        key,
        order_id: order,
        currency: "INR",
        name: "MasalaKit",
        description: "Masala kits",
        ...(contact.length === 10 ? { prefill: { contact: `+91${contact}` } } : {}),
        theme: { color: "#b8321f" },
        handler: async (r: RazorpaySuccess) => {
          setStage("verifying");
          const res = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(r),
          }).catch(() => null);
          // if verify fails the webhook still marks it paid; the app re-checks the order
          finish(res?.ok ? "paid" : "pending");
        },
        modal: { ondismiss: () => finish("dismissed") },
      }).open();
    } catch {
      setStage("error");
    }
  }, [valid, key, order, contact, finish]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    open();
  }, [open]);

  if (!valid || !key) {
    return (
      <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
        <p className="text-4xl" aria-hidden="true">⚠️</p>
        <p className="mt-2 font-bold">
          <T k="err.UNKNOWN" />
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
      <p className="text-4xl" aria-hidden="true">🔒</p>
      <h1 className="mt-2 text-xl font-extrabold">MasalaKit · UPI</h1>
      {amount > 0 && <p className="mt-1 text-3xl font-extrabold">{rupees(amount)}</p>}
      <p className="mt-2 text-sm text-masala-soft" role="status">
        {stage === "verifying" || stage === "done" ? <T k="pay.verifying" /> : <T k="pay.secure" />}
      </p>
      {stage === "error" && (
        <p className="mt-3 text-sm font-semibold text-mirchi">
          <T k="err.NETWORK" />
        </p>
      )}
      {(stage === "open" || stage === "error") && (
        <div className="mt-5 flex flex-col gap-2">
          <button type="button" onClick={open} className="rounded-full bg-mirchi px-6 py-3 font-bold text-white">
            <T k="pay.now" />
          </button>
          <button type="button" onClick={() => finish("dismissed")} className="text-sm font-bold text-masala-soft">
            ← <T k="pay.backtoapp" />
          </button>
        </div>
      )}
    </div>
  );
}
