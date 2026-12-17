"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { useCart } from "@/lib/cart";
import { T } from "@/lib/i18n";
import type { Order, OrderStatus } from "@/lib/orders";

const STATUS_STYLE: Record<OrderStatus, string> = {
  placed: "bg-haldi-soft text-masala",
  confirmed: "bg-haldi-soft text-masala",
  packed: "bg-haldi text-masala",
  shipped: "bg-haldi text-masala",
  out_for_delivery: "bg-mirchi text-white",
  delivered: "bg-leaf text-white",
  cancelled: "bg-masala/10 text-masala-soft",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_STYLE[status]}`}>
      <T k={`st.${status}`} />
    </span>
  );
}

export function PaymentBadge({ order }: { order: Order }) {
  if (order.paymentMethod === "cod" && order.paymentStatus !== "paid") {
    return (
      <span className="text-xs font-semibold text-masala-soft">
        💵 <T k="ps.cod" />
      </span>
    );
  }
  const tone = order.paymentStatus === "paid" ? "text-leaf" : "text-mirchi";
  return (
    <span className={`text-xs font-semibold ${tone}`}>
      {order.paymentStatus === "paid" ? "✓" : "⚠"} <T k={`ps.${order.paymentStatus}`} />
    </span>
  );
}

/** Puts an old order's kits back in the cart and opens it. */
export function useReorder() {
  const { add } = useCart();
  const router = useRouter();
  return useCallback(
    (order: Order) => {
      order.items.forEach((i) => add(i.slug, i.serves, i.qty));
      router.push("/cart");
    },
    [add, router],
  );
}
