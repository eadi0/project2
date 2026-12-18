import type { Metadata } from "next";
import Link from "next/link";
import { Biz, H, LegalPage } from "@/components/LegalPage";
import { BUSINESS } from "@/lib/site";

export const metadata: Metadata = {
  title: "Cancellation & refund policy",
  description: "How to cancel a MasalaKit order, get a refund or a replacement for a damaged or wrong kit.",
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicy() {
  return (
    <LegalPage title="Cancellation & refund policy">
      <H>Cancelling an order</H>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          Unpaid and cash-on-delivery orders: tap <strong>Cancel order</strong> on the order page until it is packed.
        </li>
        <li>
          Paid (UPI/card) orders: contact us before the order is packed and we cancel it and refund the full amount.
        </li>
        <li>Once an order is packed or shipped it can&apos;t be cancelled.</li>
      </ul>

      <H>Damaged, leaking, wrong or missing kits</H>
      <p>
        Tell us within <strong>48 hours of delivery</strong> on <Link href="/contact" className="text-mirchi underline">WhatsApp or email</Link>{" "}
        with your order number and a photo. We send a replacement with your next delivery or refund that kit, as you
        prefer. You don&apos;t need to send anything back.
      </p>

      <H>Returns</H>
      <p>
        Masala kits are food, so we can&apos;t take back opened packets or kits you have changed your mind about. Unopened
        kits with a problem are covered above.
      </p>

      <H>How refunds are paid</H>
      <ul className="list-disc space-y-2 pl-5">
        <li>UPI / card / netbanking: back to the same account within 5–7 working days of our approval.</li>
        <li>Cash on delivery: to your UPI ID or bank account, within 5–7 working days.</li>
      </ul>

      <H>Student box</H>
      <ul className="list-disc space-y-2 pl-5">
        <li>Skip a week, pause, change kits or cancel any time from My student box. There is no lock-in and no cancellation fee.</li>
        <li>Each week&apos;s box becomes an order 2 days before delivery. Changes made after that apply from the next week.</li>
        <li>An unpaid UPI box is cancelled on its delivery day; nothing is charged.</li>
      </ul>

      <p className="text-sm text-masala-soft">
        Sold by <Biz v={BUSINESS.legalName} />.
      </p>
    </LegalPage>
  );
}
