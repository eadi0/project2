import type { Metadata } from "next";
import { OrdersView } from "@/components/OrdersView";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "My orders" };

export default function OrdersPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">
        <T k="ord.title" />
      </h1>
      <OrdersView />
    </div>
  );
}
