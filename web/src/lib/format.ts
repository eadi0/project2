import type { FreshItem, Lang } from "./types";

export function rupees(paise: number): string {
  return "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

export function discountPct(price: number, mrp: number): number {
  return mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
}

const UNITS: Record<FreshItem["unit"], { en: string; hi: string }> = {
  g: { en: "g", hi: "ग्राम" },
  pc: { en: "", hi: "" },
  tbsp: { en: "tbsp", hi: "चम्मच" },
  cup: { en: "cup", hi: "कप" },
};

const FRACTIONS: [number, string][] = [
  [0.25, "¼"],
  [0.33, "⅓"],
  [0.5, "½"],
  [0.66, "⅔"],
  [0.75, "¾"],
];

function prettyNumber(n: number): string {
  const whole = Math.floor(n);
  const frac = n - whole;
  if (frac < 0.05) return String(whole);
  const match = FRACTIONS.find(([v]) => Math.abs(v - frac) < 0.05);
  if (match) return (whole ? String(whole) : "") + match[1];
  return n.toFixed(1);
}

/** "200 g", "2", "1½ cup" — scaled for the number of people */
export function freshQty(item: FreshItem, serves: number, lang: Lang): string {
  const total = item.qty * serves;
  const unit = UNITS[item.unit][lang];
  return unit ? `${prettyNumber(total)} ${unit}` : prettyNumber(total);
}
