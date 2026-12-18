import Link from "next/link";
import { L, T } from "@/lib/i18n";
import { rupees } from "@/lib/format";
import type { Kit } from "@/lib/types";
import { KitVisual } from "./Packet";
import { CookTime, SpiceLevel, VegMark } from "./KitMeta";

export function KitCard({ kit }: { kit: Kit }) {
  const from = Math.min(...kit.variants.map((v) => v.price));
  return (
    <Link
      href={`/kits/${kit.slug}`}
      className="group flex flex-col rounded-2xl border border-cream-dark bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-mirchi"
    >
      <div className="relative rounded-xl bg-haldi-soft/60 py-4">
        <KitVisual kit={kit} />
        {kit.bestseller && (
          <span className="absolute left-2 top-2 rounded-full bg-mirchi px-2 py-0.5 text-[10px] font-bold uppercase text-white">
            ★ Bestseller
          </span>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <VegMark isVeg={kit.isVeg} />
        <SpiceLevel level={kit.spice} />
      </div>
      <h3 className="mt-1 text-base font-bold leading-snug">
        <L v={kit.name} />
      </h3>
      <p className="line-clamp-2 text-sm text-masala-soft">
        <L v={kit.tagline} />
      </p>
      <div className="mt-auto flex items-end justify-between pt-3">
        <div>
          <span className="text-xs text-masala-soft">
            <T k="kit.from" />{" "}
          </span>
          <span className="text-lg font-extrabold text-mirchi">{rupees(from)}</span>
        </div>
        <CookTime minutes={kit.cookMinutes} />
      </div>
    </Link>
  );
}
