import type { Metadata } from "next";
import Link from "next/link";
import { Biz, H, LegalPage } from "@/components/LegalPage";
import { BUSINESS } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What personal data MasalaKit collects, why, and how to get it deleted.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  return (
    <LegalPage title="Privacy policy">
      <p>
        <Biz v={BUSINESS.legalName} /> collects only what it needs to deliver your masala kits. We never sell your data and
        we don&apos;t show ads.
      </p>

      <H>What we collect</H>
      <ul className="list-disc space-y-2 pl-5">
        <li><strong>Mobile number</strong>: to log you in with a one-time code and to call about deliveries.</li>
        <li><strong>Name and delivery addresses</strong> you save at checkout.</li>
        <li><strong>Orders and student box choices</strong>: what you bought, when, and payment status.</li>
        <li>
          <strong>Payments</strong> are handled by Razorpay. We receive a payment reference, never your card, UPI PIN or bank
          details.
        </li>
        <li>
          <strong>Visit counts</strong>: if analytics is on, we use a cookie-free tool that counts pages and purchases without
          identifying you.
        </li>
      </ul>

      <H>On your device</H>
      <p>
        The website and app keep your cart, language and login on your device (browser storage). Clearing site data
        removes them.
      </p>

      <H>Who processes it</H>
      <p>
        Supabase (database and login), Razorpay (payments), an SMS provider (login codes), our hosting provider and our
        delivery partners (name, phone and address for your order only). They may use it only to provide that service.
      </p>

      <H>How long we keep it</H>
      <p>
        Order records are kept for 8 years because tax law requires it, without your name, phone or street once you
        delete your account. You can delete your account yourself on the{" "}
        <Link href="/account/delete" className="text-mirchi underline">delete account page</Link> (or in the app: Account →
        Delete account). That removes your login, saved addresses and student box straight away.
      </p>

      <H>Your rights</H>
      <p>
        Under India&apos;s Digital Personal Data Protection Act, 2023 you can ask to see, correct or delete your data, or
        withdraw consent. Write to us from the <Link href="/contact" className="text-mirchi underline">contact page</Link>;
        our grievance officer, <Biz v={BUSINESS.grievanceOfficer} />, replies within 30 days.
      </p>
    </LegalPage>
  );
}
