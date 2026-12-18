import type { Metadata } from "next";
import { Biz, H, LegalPage } from "@/components/LegalPage";
import { rupees } from "@/lib/format";
import { DELIVERY_FEE, FREE_DELIVERY_ABOVE } from "@/lib/orders";
import { BUSINESS } from "@/lib/site";

export const metadata: Metadata = {
  title: "Shipping & delivery policy",
  description: "Where MasalaKit delivers, delivery charges and how long orders take.",
  alternates: { canonical: "/shipping-policy" },
};

export default function ShippingPolicy() {
  return (
    <LegalPage title="Shipping & delivery policy">
      <H>Where we deliver</H>
      <p>
        <Biz v={BUSINESS.deliveryAreas} />. Enter your hostel, PG or home address at checkout; if we can&apos;t deliver
        there we will call you and cancel the order with a full refund.
      </p>
      <H>Charges</H>
      <p>
        Delivery is {rupees(DELIVERY_FEE)} per order and free on orders of {rupees(FREE_DELIVERY_ABOVE)} or more. Student box
        deliveries are always free. The total you see before paying is the final amount, including taxes.
      </p>
      <H>How long it takes</H>
      <p>{BUSINESS.deliveryTime} Student boxes arrive on the delivery day you chose (Monday, Wednesday, Friday or Saturday).</p>
      <H>Tracking</H>
      <p>
        Open <strong>Orders</strong> on the website or app to see each step: placed, confirmed, packed, shipped, out for
        delivery and delivered.
      </p>
      <H>If nobody is there</H>
      <p>
        Our delivery partner calls the phone number on the address. If they can&apos;t reach you, we try once more the next
        day. Masala kits are dry and sealed, so a day&apos;s delay does not affect them.
      </p>
    </LegalPage>
  );
}
