export type Lang = "en" | "hi";
export type Bi = { en: string; hi: string };

export type CookMethod = "gas" | "induction" | "cooker";
export const COOK_METHODS: CookMethod[] = ["gas", "induction", "cooker"];

export type Serves = 1 | 2 | 4;

export type Variant = {
  serves: Serves;
  /** price in paise */
  price: number;
  /** MRP in paise */
  mrp: number;
};

export type FreshItem = Bi & { qty: number; unit: "g" | "pc" | "tbsp" | "cup" };

export type Kit = {
  slug: string;
  name: Bi;
  tagline: Bi;
  description: Bi;
  category: "curry" | "biryani" | "dal";
  isVeg: boolean;
  /** 1 = mild, 3 = hot */
  spice: 1 | 2 | 3;
  cookMinutes: number;
  /** packet colour for the CSS packet illustration */
  color: string;
  bestseller: boolean;
  videoUrl: string | null;
  /** product photo (https); the drawn packet is shown when there is none */
  imageUrl?: string | null;
  inside: Bi[];
  /** fresh ingredients for ONE person; multiplied by serves in the UI */
  youNeed: FreshItem[];
  recipe: Record<CookMethod, Bi[]>;
  variants: Variant[];
};

export type Plan = {
  slug: string;
  name: Bi;
  kitsPerWeek: number;
  serves: Serves;
  discountPct: number;
};
