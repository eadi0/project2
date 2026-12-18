import type { Metadata } from "next";
import { Biz, H, LegalPage } from "@/components/LegalPage";
import { BUSINESS, isTodo, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Talk to MasalaKit on WhatsApp, phone or email about orders, refunds and the student box.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const wa = whatsappLink("Hi MasalaKit, I need help with my order");
  return (
    <LegalPage title="Contact us">
      <p>We reply fastest on WhatsApp, 10 am – 8 pm, every day. Keep your order number handy (Orders → your order).</p>
      <ul className="space-y-3">
        <li>
          💬 <strong>WhatsApp:</strong>{" "}
          {wa ? (
            <a href={wa} className="font-semibold text-mirchi underline" target="_blank" rel="noopener noreferrer">
              Chat with us
            </a>
          ) : (
            <Biz v={BUSINESS.whatsapp} />
          )}
        </li>
        <li>
          📞 <strong>Phone:</strong>{" "}
          {isTodo(BUSINESS.phone) ? <Biz v={BUSINESS.phone} /> : <a href={`tel:+91${BUSINESS.phone}`} className="underline">+91 {BUSINESS.phone}</a>}
        </li>
        <li>
          ✉️ <strong>Email:</strong>{" "}
          {isTodo(BUSINESS.email) ? <Biz v={BUSINESS.email} /> : <a href={`mailto:${BUSINESS.email}`} className="underline">{BUSINESS.email}</a>}
        </li>
      </ul>

      <H>Business details</H>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        <dt className="font-semibold">Name</dt>
        <dd><Biz v={BUSINESS.legalName} /></dd>
        <dt className="font-semibold">Address</dt>
        <dd><Biz v={BUSINESS.address} /></dd>
        <dt className="font-semibold">FSSAI licence</dt>
        <dd><Biz v={BUSINESS.fssai} /></dd>
        {BUSINESS.gstin && (
          <>
            <dt className="font-semibold">GSTIN</dt>
            <dd>{BUSINESS.gstin}</dd>
          </>
        )}
      </dl>

      <H>Grievance officer</H>
      <p>
        If we haven&apos;t solved your problem, write to our grievance officer, <Biz v={BUSINESS.grievanceOfficer} />, at the
        email above. We acknowledge complaints within 48 hours and resolve them within one month.
      </p>
    </LegalPage>
  );
}
