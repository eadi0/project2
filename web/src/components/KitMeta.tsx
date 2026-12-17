import { T } from "@/lib/i18n";
import type { Kit } from "@/lib/types";

export function VegMark({ isVeg }: { isVeg: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold">
      <span
        className={`inline-flex h-4 w-4 items-center justify-center border-2 ${isVeg ? "border-leaf" : "border-mirchi"}`}
      >
        <span className={`h-2 w-2 rounded-full ${isVeg ? "bg-leaf" : "bg-mirchi"}`} />
      </span>
      <span className={isVeg ? "text-leaf" : "text-mirchi"}>
        <T k={isVeg ? "kit.veg" : "kit.nonveg"} />
      </span>
    </span>
  );
}

export function SpiceLevel({ level }: { level: Kit["spice"] }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs" title={`Spice ${level}/3`}>
      <span className="sr-only">
        <T k="kit.spice" /> {level}/3
      </span>
      {[1, 2, 3].map((i) => (
        <span key={i} aria-hidden="true" className={i <= level ? "" : "opacity-25 grayscale"}>
          🌶️
        </span>
      ))}
    </span>
  );
}

export function CookTime({ minutes }: { minutes: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-masala-soft">
      <span aria-hidden="true">⏱</span>
      {minutes} <T k="kit.mins" />
    </span>
  );
}
