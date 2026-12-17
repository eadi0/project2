import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Checkout" };

export default function Page() {
  return <ComingSoon title="cart.checkout" icon="💳" />;
}
