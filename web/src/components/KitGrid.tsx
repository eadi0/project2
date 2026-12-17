"use client";

import { useState } from "react";
import { T } from "@/lib/i18n";
import type { Kit } from "@/lib/types";
import { KitCard } from "./KitCard";

type Filter = "all" | "veg" | "nonveg";

export function KitGrid({ kits }: { kits: Kit[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const shown = kits.filter((k) => filter === "all" || (filter === "veg") === k.isVeg);

  return (
    <>
      <div role="group" aria-label="Filter" className="mt-5 flex gap-2">
        {(["all", "veg", "nonveg"] as const).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
              filter === f ? "border-masala bg-masala text-cream" : "border-masala/20 bg-white hover:bg-cream-dark"
            }`}
          >
            <T k={`filter.${f}`} />
          </button>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
        {shown.map((k) => (
          <KitCard key={k.slug} kit={k} />
        ))}
      </div>
    </>
  );
}
