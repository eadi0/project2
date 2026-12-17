"use client";

import { rupees } from "@/lib/format";
import { L, T } from "@/lib/i18n";
import type { Kit, Plan } from "@/lib/types";
import { VegMark } from "./KitMeta";

/** Kits available for a plan's size (1 or 2 people). */
export function kitsForPlan(kits: Kit[], plan: Plan) {
  return kits.filter((k) => k.variants.some((v) => v.serves === plan.serves));
}

export function priceFor(kit: Kit, plan: Plan) {
  return kit.variants.find((v) => v.serves === plan.serves)?.price ?? 0;
}

/** Choose exactly plan.kitsPerWeek different kits. */
export function KitPicker(props: { kits: Kit[]; plan: Plan; picked: string[]; onChange: (slugs: string[]) => void }) {
  const { plan, picked } = props;
  const full = picked.length >= plan.kitsPerWeek;

  function toggle(slug: string) {
    if (picked.includes(slug)) props.onChange(picked.filter((s) => s !== slug));
    else if (!full) props.onChange([...picked, slug]);
  }

  return (
    <div>
      <p className="mb-3 text-sm font-semibold" aria-live="polite">
        <span className={full ? "text-leaf" : "text-mirchi"}>
          {picked.length}/{plan.kitsPerWeek}
        </span>{" "}
        <T k="bx.selected" />
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {kitsForPlan(props.kits, plan).map((k) => {
          const on = picked.includes(k.slug);
          return (
            <button
              key={k.slug}
              type="button"
              aria-pressed={on}
              disabled={!on && full}
              onClick={() => toggle(k.slug)}
              className={`relative flex flex-col items-start rounded-2xl border-2 p-3 text-left transition disabled:opacity-40 ${
                on ? "border-mirchi bg-mirchi/5" : "border-cream-dark bg-white hover:border-masala/30"
              }`}
            >
              <span
                className={`absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full text-sm font-bold ${
                  on ? "bg-mirchi text-white" : "border-2 border-cream-dark"
                }`}
                aria-hidden="true"
              >
                {on ? "✓" : ""}
              </span>
              <span
                className="mb-2 h-8 w-8 rounded-lg"
                style={{ background: k.color }}
                aria-hidden="true"
              />
              <span className="pr-6 text-sm font-bold leading-tight">
                <L v={k.name} />
              </span>
              <span className="mt-1 flex w-full items-center justify-between">
                <VegMark isVeg={k.isVeg} />
                <span className="text-sm font-semibold text-masala-soft">{rupees(priceFor(k, plan))}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
