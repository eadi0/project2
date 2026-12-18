"use client";

import { useCallback, useState } from "react";
import { backend } from "./backend";
import { rupees } from "./format";
import { T } from "./i18n";
import type { PaymentRequest, RazorpaySuccess } from "./orders";

export type PayOutcome = "paid" | "dismissed" | "failed" | "verify_pending";

type RazorpayCtor = new (options: Record<string, unknown>) => { open(): void };
declare global {
  interface Window {
    Razorpay?: RazorpayCtor;
  }
}

export function loadRazorpay(): Promise<RazorpayCtor> {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error("Razorpay missing")));
    s.onerror = () => reject(new Error("Razorpay script failed to load"));
    document.body.appendChild(s);
  });
}

/**
 * Runs a payment for an order and resolves with what happened.
 * Live: Razorpay Checkout (UPI intent, cards, netbanking). Demo: a fake sheet.
 * Render `sheet` somewhere in the page for demo mode.
 */
export function usePayment() {
  const [demo, setDemo] = useState<{ amount: number; resolve: (ok: boolean) => void } | null>(null);

  const pay = useCallback(async (orderId: string, req: PaymentRequest, phone: string): Promise<PayOutcome> => {
    if (req.kind === "demo") {
      const ok = await new Promise<boolean>((resolve) => setDemo({ amount: req.amount, resolve }));
      setDemo(null);
      if (!ok) {
        await backend.failPayment(orderId);
        return "failed";
      }
      await backend.confirmPayment(orderId, { demo: true });
      return "paid";
    }

    const Razorpay = await loadRazorpay();
    const result = await new Promise<RazorpaySuccess | null>((resolve) => {
      new Razorpay({
        key: req.keyId,
        order_id: req.razorpayOrderId,
        amount: req.amount,
        currency: "INR",
        name: "MasalaKit",
        description: "Masala kits",
        prefill: { contact: `+91${phone}` },
        theme: { color: "#b8321f" },
        handler: (r: RazorpaySuccess) => resolve(r),
        modal: { ondismiss: () => resolve(null), confirm_close: true },
      }).open();
    });
    if (!result) return "dismissed";
    try {
      await backend.confirmPayment(orderId, result);
      return "paid";
    } catch {
      return "verify_pending"; // the webhook will still confirm it
    }
  }, []);

  const sheet = demo && (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 md:items-center" role="dialog" aria-modal="true" aria-labelledby="demo-pay-title">
      <div className="w-full max-w-sm rounded-t-3xl bg-white p-6 md:rounded-3xl">
        <p className="text-sm font-bold uppercase tracking-wider text-mirchi">Razorpay · demo</p>
        <h2 id="demo-pay-title" className="mt-1 text-2xl font-extrabold">
          <T k="pay.demo.title" />
        </h2>
        <p className="mt-1 text-sm text-masala-soft">
          <T k="pay.demo.sub" />
        </p>
        <p className="mt-4 text-center text-4xl font-extrabold">{rupees(demo.amount)}</p>
        <button
          type="button"
          onClick={() => demo.resolve(true)}
          className="mt-5 w-full rounded-full bg-leaf py-3 font-bold text-white"
        >
          <T k="pay.demo.ok" />
        </button>
        <button
          type="button"
          onClick={() => demo.resolve(false)}
          className="mt-2 w-full rounded-full border border-mirchi py-3 font-bold text-mirchi"
        >
          <T k="pay.demo.fail" />
        </button>
      </div>
    </div>
  );

  return { pay, sheet };
}
