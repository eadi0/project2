import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { OrderDetail } from "@/components/OrderDetail";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Order details" };

/** Order data is per-user, so it loads in the browser; the shell stays static. */
async function Detail({ params }: { params: PageProps<"/orders/[id]">["params"] }) {
  const { id } = await params;
  return <OrderDetail id={id} />;
}

export default function OrderPage(props: PageProps<"/orders/[id]">) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <Link href="/orders" className="text-sm text-masala-soft hover:underline">
        ← <T k="ord.title" />
      </Link>
      <div className="mt-3">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-cream-dark" />}>
          <Detail params={props.params} />
        </Suspense>
      </div>
    </div>
  );
}
