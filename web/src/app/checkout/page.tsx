import type { Metadata } from "next";
import { CheckoutView } from "@/components/CheckoutView";
import { getKits } from "@/lib/catalog";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const kits = await getKits();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">
        <T k="co.title" />
      </h1>
      <CheckoutView kits={kits} />
    </div>
  );
}
