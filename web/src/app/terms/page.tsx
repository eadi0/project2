import type { Metadata } from "next";
import Link from "next/link";
import { Biz, H, LegalPage } from "@/components/LegalPage";
import { rupees } from "@/lib/format";
import { COD_LIMIT } from "@/lib/orders";
import { BUSINESS } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The terms for buying MasalaKit masala kits and the student box.",
  alternates: { canonical: "/terms" },
};

export default function Terms() {
  return (
    <LegalPage title="Terms of use">
      <p>
        This website and the MasalaKit app are run by <Biz v={BUSINESS.legalName} />, <Biz v={BUSINESS.address} /> (&quot;we&quot;).
        By placing an order you agree to these terms.
      </p>

      <H>Your account</H>
      <p>
        You log in with your mobile number and a one-time code. Keep your phone safe; anyone with it can see your orders.
        If you are under 18, use MasalaKit with a parent&apos;s or guardian&apos;s permission.
      </p>

      <H>Products</H>
      <p>
        Each kit is a dry spice mix for one meal. Every kit page lists what&apos;s in the packet and what fresh things to buy.
        If you have a food allergy, read the list and the label on the packet before cooking. Cooking times are a guide;
        stoves and cookers differ. Photos and the drawn packets are illustrations.
      </p>

      <H>Prices and payment</H>
      <p>
        Prices are in Indian rupees and include taxes. The price is fixed when you place the order. We accept UPI, cards
        and netbanking through Razorpay, and cash on delivery for orders up to {rupees(COD_LIMIT)}. UPI orders not paid
        within 30 minutes are cancelled automatically.
      </p>

      <H>Student box</H>
      <p>
        The student box is a weekly order you control: it is never charged automatically. Each week&apos;s order is created
        2 days before delivery and you pay it like a normal order. You can skip, pause or cancel at any time.
      </p>

      <H>Cancellations and refunds</H>
      <p>
        See our <Link href="/refund-policy" className="text-mirchi underline">cancellation & refund policy</Link> and{" "}
        <Link href="/shipping-policy" className="text-mirchi underline">shipping policy</Link>.
      </p>

      <H>Fair use</H>
      <p>
        Please don&apos;t misuse the site: no fake orders, scraping or attempts to break in. We may cancel orders or close
        accounts that do. We are not responsible for losses we could not reasonably foresee, and our liability for any
        order is limited to what you paid for it.
      </p>

      <H>Law and disputes</H>
      <p>
        These terms follow Indian law. Talk to us first (see <Link href="/contact" className="text-mirchi underline">contact us</Link>);
        if we can&apos;t settle it, the courts of <Biz v={BUSINESS.jurisdictionCity} /> decide.
      </p>
    </LegalPage>
  );
}
