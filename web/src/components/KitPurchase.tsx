"use client";

import { useState } from "react";
import { useCart } from "@/lib/cart";
import { discountPct, freshQty, rupees } from "@/lib/format";
import { ServesLabel, T, useLang } from "@/lib/i18n";
import type { Kit, Serves } from "@/lib/types";
import { track } from "@/lib/analytics";

/** Size picker + price + add to cart + scaled "you need" list (they share the size). */
export function KitPurchase({ kit }: { kit: Kit }) {
  const { lang } = useLang();
  const { add } = useCart();
  const [serves, setServes] = useState<Serves>(kit.variants[0].serves);
  const [added, setAdded] = useState(false);
  const variant = kit.variants.find((v) => v.serves === serves) ?? kit.variants[0];
  const off = discountPct(variant.price, variant.mrp);

  function onAdd() {
    add(kit.slug, serves);
    track("Add to cart", { kit: kit.slug, serves });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-bold">
          <T k="kit.serves" />
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {kit.variants.map((v) => (
            <label
              key={v.serves}
              className={`cursor-pointer rounded-xl border-2 px-2 py-3 text-center transition has-focus-visible:outline-2 has-focus-visible:outline-mirchi ${
                v.serves === serves ? "border-mirchi bg-mirchi/5" : "border-cream-dark bg-white hover:border-masala/30"
              }`}
            >
              <input
                type="radio"
                name="serves"
                value={v.serves}
                checked={v.serves === serves}
                onChange={() => setServes(v.serves)}
                className="sr-only"
              />
              <span className="block text-lg font-extrabold">{"👤".repeat(Math.min(v.serves, 4))}</span>
              <span className="block text-sm font-semibold">
                {v.serves} <T k={v.serves === 1 ? "kit.person" : "kit.people"} />
              </span>
              <span className="block text-sm text-mirchi">{rupees(v.price)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex items-center gap-3">
        <span className="text-3xl font-extrabold text-mirchi">{rupees(variant.price)}</span>
        {off > 0 && (
          <>
            <span className="text-masala-soft line-through">{rupees(variant.mrp)}</span>
            <span className="rounded-md bg-leaf px-2 py-0.5 text-sm font-bold text-white">
              {off}% <T k="kit.off" />
            </span>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={onAdd}
        className={`w-full rounded-full py-4 text-lg font-bold text-white shadow-md transition ${
          added ? "bg-leaf" : "bg-mirchi hover:bg-mirchi-dark"
        }`}
      >
        <T k={added ? "kit.added" : "kit.add"} />
      </button>

      <div className="rounded-2xl border border-cream-dark bg-white p-4">
        <h2 className="font-bold">
          🛍️ <T k="kit.youneed" />{" "}
          <span className="font-normal text-masala-soft">
            (<ServesLabel serves={serves} />)
          </span>
        </h2>
        <ul className="mt-2 divide-y divide-cream-dark">
          {kit.youNeed.map((item) => (
            <li key={item.en} className="flex justify-between py-2 text-sm">
              <span>{item[lang]}</span>
              <span className="font-bold">{freshQty(item, serves, lang)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
