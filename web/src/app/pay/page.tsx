import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPayment } from "@/components/AppPayment";

export const metadata: Metadata = { title: "Payment", robots: { index: false, follow: false } };

/** Opened by the mobile app in a browser sheet to pay a Razorpay order by UPI. */
export default function PayPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-cream-dark" />}>
        <AppPayment />
      </Suspense>
    </div>
  );
}
