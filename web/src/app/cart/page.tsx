import type { Metadata } from "next";
import { CartView } from "@/components/CartView";
import { getKits } from "@/lib/catalog";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Cart" };

export default async function CartPage() {
  const kits = await getKits();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">
        <T k="cart.title" />
      </h1>
      <CartView kits={kits} />
    </div>
  );
}
