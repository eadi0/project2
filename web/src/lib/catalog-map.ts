import type { CookMethod, Kit, Plan, Serves } from "./types";

/**
 * Supabase rows → catalog types. Shared by the website (catalog.ts, cached on the
 * server) and the mobile app (read in the app).
 */
export const KIT_COLUMNS =
  "slug,name_en,name_hi,tagline_en,tagline_hi,description_en,description_hi,category,is_veg,spice_level,cook_minutes,color,is_bestseller,video_url,image_url,inside,you_need,product_variants(serves,price,mrp),recipe_steps(method,position,text_en,text_hi)";

export const PLAN_COLUMNS = "slug,name_en,name_hi,kits_per_week,serves,discount_pct";

type KitRow = {
  slug: string;
  name_en: string;
  name_hi: string;
  tagline_en: string;
  tagline_hi: string;
  description_en: string;
  description_hi: string;
  category: Kit["category"];
  is_veg: boolean;
  spice_level: Kit["spice"];
  cook_minutes: number;
  color: string;
  is_bestseller: boolean;
  video_url: string | null;
  image_url: string | null;
  inside: Kit["inside"];
  you_need: Kit["youNeed"];
  product_variants: { serves: number; price: number; mrp: number }[];
  recipe_steps: { method: string; position: number; text_en: string; text_hi: string }[];
};

type PlanRow = { slug: string; name_en: string; name_hi: string; kits_per_week: number; serves: number; discount_pct: number };

export function toKit(p: KitRow): Kit {
  const recipe: Record<CookMethod, { en: string; hi: string }[]> = { gas: [], induction: [], cooker: [] };
  [...p.recipe_steps]
    .sort((a, b) => a.position - b.position)
    .forEach((s) => recipe[s.method as CookMethod].push({ en: s.text_en, hi: s.text_hi }));
  return {
    slug: p.slug,
    name: { en: p.name_en, hi: p.name_hi },
    tagline: { en: p.tagline_en, hi: p.tagline_hi },
    description: { en: p.description_en, hi: p.description_hi },
    category: p.category,
    isVeg: p.is_veg,
    spice: p.spice_level,
    cookMinutes: p.cook_minutes,
    color: p.color,
    bestseller: p.is_bestseller,
    videoUrl: p.video_url,
    imageUrl: p.image_url,
    inside: p.inside,
    youNeed: p.you_need,
    recipe,
    variants: [...p.product_variants]
      .sort((a, b) => a.serves - b.serves)
      .map((v) => ({ serves: v.serves as Serves, price: v.price, mrp: v.mrp })),
  };
}

export function toPlan(p: PlanRow): Plan {
  return {
    slug: p.slug,
    name: { en: p.name_en, hi: p.name_hi },
    kitsPerWeek: p.kits_per_week,
    serves: p.serves as Serves,
    discountPct: p.discount_pct,
  };
}

export const toKits = (rows: unknown) => (rows as KitRow[]).map(toKit);
export const toPlans = (rows: unknown) => (rows as PlanRow[]).map(toPlan);
