"use client";

import Link from "next/link";
import { DELIVERY_FEE, FREE_DELIVERY_ABOVE, useCart } from "@/lib/cart";
import { rupees } from "@/lib/format";
import { L, ServesLabel, T } from "@/lib/i18n";
import type { Kit } from "@/lib/types";
import { Packet } from "./Packet";

export function CartView({ kits }: { kits: Kit[] }) {
  const { lines, ready, setQty, remove } = useCart();

  const rows = lines
    .map((l) => {
      const kit = kits.find((k) => k.slug === l.slug);
      const variant = kit?.variants.find((v) => v.serves === l.serves);
      return kit && variant ? { ...l, kit, price: variant.price } : null;
    })
    .filter((r) => r !== null);

  if (!ready) return <div className="mt-6 h-40 animate-pulse rounded-2xl bg-cream-dark" />;

  if (rows.length === 0) {
    return (
      <div className="mt-10 text-center">
        <p className="text-5xl" aria-hidden="true">
          🛒
        </p>
        <p className="mt-3 text-lg">
          <T k="cart.empty" />
        </p>
        <Link href="/kits" className="mt-4 inline-block rounded-full bg-mirchi px-6 py-3 font-bold text-white">
          <T k="hero.cta" /> →
        </Link>
      </div>
    );
  }

  const subtotal = rows.reduce((s, r) => s + r.price * r.qty, 0);
  const delivery = subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  const left = FREE_DELIVERY_ABOVE - subtotal;

  return (
    <div className="mt-6 grid gap-6 md:grid-cols-[2fr_1fr]">
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={`${r.slug}-${r.serves}`} className="flex gap-3 rounded-2xl bg-white p-3 shadow-sm">
            <div className="w-20 shrink-0 scale-[0.6] origin-top-left -mb-14">
              <Packet kit={r.kit} />
            </div>
            <div className="flex flex-1 flex-col">
              <Link href={`/kits/${r.slug}`} className="font-bold hover:underline">
                <L v={r.kit.name} />
              </Link>
              <span className="text-sm text-masala-soft">
                <ServesLabel serves={r.serves} /> · {rupees(r.price)}
              </span>
              <div className="mt-auto flex items-center justify-between pt-2">
                <div className="flex items-center rounded-full border border-cream-dark">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQty(r.slug, r.serves, r.qty - 1)}
                    className="h-8 w-8 text-lg font-bold"
                  >
                    −
                  </button>
                  <span className="w-6 text-center font-bold" aria-live="polite">
                    {r.qty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQty(r.slug, r.serves, r.qty + 1)}
                    className="h-8 w-8 text-lg font-bold"
                  >
                    +
                  </button>
                </div>
                <span className="font-extrabold">{rupees(r.price * r.qty)}</span>
              </div>
              <button
                type="button"
                onClick={() => remove(r.slug, r.serves)}
                className="mt-1 self-start text-xs text-mirchi hover:underline"
              >
                <T k="cart.remove" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      <aside className="h-fit rounded-2xl bg-white p-5 shadow-sm md:sticky md:top-20">
        {left > 0 && (
          <p className="mb-3 rounded-lg bg-haldi-soft px-3 py-2 text-sm">
            🚚 {rupees(left)} <T k="cart.freeleft" />
          </p>
        )}
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt>
              <T k="cart.subtotal" />
            </dt>
            <dd>{rupees(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>
              <T k="cart.delivery" />
            </dt>
            <dd className={delivery === 0 ? "font-bold text-leaf" : ""}>
              {delivery === 0 ? <T k="cart.free" /> : rupees(delivery)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-cream-dark pt-2 text-lg font-extrabold">
            <dt>
              <T k="cart.total" />
            </dt>
            <dd>{rupees(subtotal + delivery)}</dd>
          </div>
        </dl>
        <Link
          href="/checkout"
          className="mt-4 block rounded-full bg-mirchi py-3 text-center font-bold text-white hover:bg-mirchi-dark"
        >
          <T k="cart.checkout" /> →
        </Link>
      </aside>
    </div>
  );
}
